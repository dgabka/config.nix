#!/usr/bin/env python3
"""Audit film audio; --prepare adds EAC3 and replaces each file after validation.
All original tracks are retained. Originals remain the default audio.
Review audio-compat-report.json first. Select the added track in Jellyfin.
"""
import argparse
from concurrent.futures import ThreadPoolExecutor
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import time

BAD = {'dts', 'truehd', 'flac', 'opus'}
GOOD = {'aac', 'ac3', 'eac3', 'mp3', 'mp2'}
ROOT = Path('/mnt/Seagate/Media')
OUT = Path('/mnt/Seagate/jellyfin-audio-compat')


def probe(path):
    return json.loads(subprocess.check_output([
        'ffprobe', '-v', 'error', '-show_streams', '-show_format', '-show_chapters',
        '-of', 'json', str(path)], timeout=120))


def commentary(s):
    title = s.get('tags', {}).get('title', '').lower()
    flags = s.get('disposition', {})
    return any(flags.get(flag) for flag in ('comment', 'visual_impaired', 'descriptions')) or any(
        word in title for word in ('commentary', 'commentaire', 'kommentar', 'audio description', 'descriptive'))


def language(s):
    lang = s.get('tags', {}).get('language', 'und')
    return {'eng': 'en', 'jpn': 'ja', 'pol': 'pl', 'fre': 'fr', 'fra': 'fr', 'ger': 'de', 'deu': 'de'}.get(lang, lang)


def candidates(streams):
    audio = [s for s in streams if s['codec_type'] == 'audio' and not commentary(s)]
    chosen = []
    for lang in sorted({language(s) for s in audio}):
        group = [s for s in audio if language(s) == lang]
        if any(s['codec_name'] in GOOD for s in group):
            continue
        bad = [s for s in group if s['codec_name'] in BAD]
        if bad:
            chosen.append(max(bad, key=lambda s: (s.get('disposition', {}).get('default', 0), s.get('channels', 0))))
    return chosen


def ambiguous_languages(audio):
    audio = [s for s in audio if not commentary(s)]
    ambiguous = []
    for lang in sorted({language(s) for s in audio}):
        group = [s for s in audio if language(s) == lang]
        compatible = [s for s in group if s.get('codec_name') in GOOD]
        # shortcut: unlabelled alternate audio can be commentary; listen when metadata is unclear.
        if (compatible and not any(s.get('tags', {}).get('title', '').strip()
                                   or s.get('disposition', {}).get('default') for s in compatible)
                and any(s.get('codec_name') in BAD and s.get('disposition', {}).get('default')
                        for s in group)):
            ambiguous.append(lang)
    return ambiguous


def inspect(path, *, settled_before=None):
    try:
        stat = path.stat()
        if settled_before is not None and max(stat.st_mtime, stat.st_ctime) > settled_before:
            return {'path': str(path), 'deferred': True}
        info = probe(path)
        after = path.stat()
        if (stat.st_size, stat.st_mtime_ns, stat.st_ctime_ns) != (after.st_size, after.st_mtime_ns, after.st_ctime_ns):
            return {'path': str(path), 'error': 'File changed during audit'}
        audio = [s for s in info['streams'] if s['codec_type'] == 'audio']
        return {'path': str(path), 'size': stat.st_size, 'mtime_ns': stat.st_mtime_ns,
                'ctime_ns': stat.st_ctime_ns, 'audio': audio, 'manual_review_languages': ambiguous_languages(audio),
                'add_from_streams': [s['index'] for s in candidates(info['streams'])]}
    except Exception as exc:
        return {'path': str(path), 'error': str(exc)}


def source_unchanged(source, item):
    stat = source.stat()
    return (not source.is_symlink() and stat.st_size == item['size'] and stat.st_mtime_ns == item['mtime_ns']
            and stat.st_ctime_ns == item.get('ctime_ns', stat.st_ctime_ns))


def prepare(item):
    if not __debug__:
        raise RuntimeError('Do not run with python -O: validation assertions are required')
    source = Path(item['path'])
    before = probe(source)
    selected = candidates(before['streams'])
    if not selected:
        print(f'SKIP already compatible: {source}', flush=True)
        return
    assert source_unchanged(source, item), 'Source changed; re-audit before continuing'
    assert [s['index'] for s in selected] == item['add_from_streams']
    if source.suffix.lower() != '.mkv':
        raise RuntimeError(f'Manual review required for non-MKV: {source}')
    target = OUT / source.relative_to(ROOT)
    target.parent.mkdir(parents=True, exist_ok=True)
    partial = target.with_suffix('.partial.mkv')
    if target.exists() or partial.exists():
        raise FileExistsError(f'Output already exists: {target} or {partial}')
    # shortcut: conservative 10% audio/headroom estimate; increase for unusually low-bitrate video.
    if shutil.disk_usage(target.parent).free < source.stat().st_size * 1.1 + 2**30:
        raise RuntimeError('Insufficient space for another full remux; originals will not be deleted')
    args = ['ffmpeg', '-nostdin', '-n', '-v', 'warning', '-i', str(source), '-map', '0']
    for s in selected:
        args += ['-map', f'0:{s["index"]}']
    args += ['-map_metadata', '0', '-map_chapters', '0', '-c', 'copy']
    count = len(item['audio'])
    for offset, s in enumerate(selected):
        n = count + offset
        channels = min(s['channels'], 6)
        layout = 'mono' if channels == 1 else 'stereo' if channels == 2 else '5.1'
        args += [f'-c:a:{n}', 'eac3', f'-ac:a:{n}', str(channels),
                 f'-b:a:{n}', '384k' if channels <= 2 else '640k',
                 f'-metadata:s:a:{n}', f'title=EAC3 {layout} compatibility',
                 f'-metadata:s:a:{n}', f'language={s.get("tags", {}).get("language", "und")}',
                 f'-disposition:a:{n}', '0']
    if any(s['codec_type'] == 'attachment' for s in before['streams']):
        # FFmpeg cannot mux attachment packets while another stream is being encoded.
        with tempfile.TemporaryDirectory(dir=target.parent) as temp:
            encoded = Path(temp) / 'audio.mkv'
            audio_args = ['ffmpeg', '-nostdin', '-n', '-v', 'warning', '-i', str(source)]
            for s in selected:
                audio_args += ['-map', f'0:{s["index"]}']
            for offset, s in enumerate(selected):
                channels = min(s['channels'], 6)
                audio_args += [f'-c:a:{offset}', 'eac3', f'-ac:a:{offset}', str(channels),
                               f'-b:a:{offset}', '384k' if channels <= 2 else '640k']
            subprocess.run(audio_args + [str(encoded)], check=True)
            remux = ['ffmpeg', '-nostdin', '-n', '-v', 'warning', '-i', str(source),
                     '-i', str(encoded), '-map', '0', '-map', '1:a',
                     '-map_metadata', '0', '-map_chapters', '0', '-c', 'copy']
            for offset, s in enumerate(selected):
                n = count + offset
                remux += [f'-metadata:s:a:{n}', 'title=EAC3 compatibility',
                          f'-metadata:s:a:{n}', f'language={s.get("tags", {}).get("language", "und")}',
                          f'-disposition:a:{n}', '0']
            subprocess.run(remux + [str(partial)], check=True)
    else:
        subprocess.run(args + [str(partial)], check=True)
    validate_and_replace(item, before, selected, partial)


def validate_and_replace(item, before, selected, partial):
    if not __debug__:
        raise RuntimeError('Do not run with python -O: validation assertions are required')
    source = Path(item['path'])
    count = len(item['audio'])
    after = probe(partial)
    assert len(after['streams']) == len(before['streams']) + len(selected)
    assert abs(float(after['format']['duration']) - float(before['format']['duration'])) < 1
    old_tracks = [s for s in before['streams'] if s['codec_type'] != 'attachment']
    new_tracks = [s for s in after['streams'] if s['codec_type'] != 'attachment']
    old_attachments = [s for s in before['streams'] if s['codec_type'] == 'attachment']
    new_attachments = [s for s in after['streams'] if s['codec_type'] == 'attachment']
    assert len(old_attachments) == len(new_attachments)
    for old, new in zip(old_attachments, new_attachments):
        for key in ('extradata_size', 'tags'):
            assert old.get(key) == new.get(key), (key, source)
    for old, new in zip(old_tracks, new_tracks):
        for key in ('codec_type', 'codec_name', 'channels'):
            assert old.get(key) == new.get(key), (key, source)
        if old['codec_type'] == 'video':
            # PGS dimensions depend on probe coverage; compare dimensions only for video.
            for key in ('width', 'height', 'pix_fmt', 'color_space', 'color_transfer', 'color_primaries', 'side_data_list'):
                assert old.get(key) == new.get(key), (key, source)
    new_audio = [s for s in after['streams'] if s['codec_type'] == 'audio'][count:]
    assert len(new_audio) == len(selected)
    for offset, (s, added) in enumerate(zip(selected, new_audio)):
        assert added['codec_name'] == 'eac3' and added['channels'] == min(s['channels'], 6)
        subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', str(partial),
                        '-map', f'0:a:{count + offset}', '-t', '10', '-f', 'null', '-'], check=True)
    assert source_unchanged(source, item), 'Source changed during conversion'
    assert source.stat().st_dev == partial.stat().st_dev, 'Staging must be on the same filesystem'
    shutil.copymode(source, partial)
    with partial.open('rb') as handle:
        os.fsync(handle.fileno())
    os.replace(partial, source)
    print(f'REPLACED and verified (original tracks retained): {source}', flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--prepare', action='store_true', help='Add tracks using an existing report')
    mode.add_argument('--auto', action='store_true', help='Audit settled files, then add tracks to unambiguous MKVs')
    mode.add_argument('--auto-audit', action='store_true', help='Preview the automatic run without changing movies')
    parser.add_argument('--report', type=Path, default=Path(__file__).with_name('audio-compat-report.json'))
    args = parser.parse_args()
    if args.prepare:
        report = json.loads(args.report.read_text())
        for item in report:
            if item.get('add_from_streams'):
                prepare(item)
        return
    scheduled = args.auto or args.auto_audit
    if scheduled and not ROOT.parent.is_mount():
        parser.exit(1, f'Media mount is unavailable: {ROOT.parent}\n')
    if scheduled and not (ROOT / 'Movies').is_dir():
        parser.exit(1, f'Movie directory is unavailable: {ROOT / "Movies"}\n')
    settled_before = time.time() - 3600 if scheduled else None
    paths = sorted(p for folder in ('Movies', 'Documentaries', 'Concert')
                   for p in (ROOT / folder).rglob('*')
                   if not p.is_symlink() and p.is_file() and p.suffix.lower() in {'.mkv', '.mp4', '.m4v', '.avi', '.ts', '.m2ts', '.mov', '.webm'})
    with ThreadPoolExecutor(max_workers=4) as pool:
        report = list(pool.map(lambda path: inspect(path, settled_before=settled_before), paths))
    args.report.write_text(json.dumps(report, indent=2) + '\n')
    affected = [r for r in report if r.get('add_from_streams')]
    print(f'Scanned {len(report)} files; {len(affected)} need compatibility tracks; {sum("error" in r for r in report)} errors')
    for r in affected:
        print(f'{Path(r["path"]).parent.name}: streams {r["add_from_streams"]}')
    print(f'Report: {args.report}')
    if scheduled:
        print(f'Deferred {sum(bool(r.get("deferred")) for r in report)} recent files')
        return process_automatic(report, dry_run=args.auto_audit)
    return 0


def process_automatic(report, *, dry_run):
    failures = 0
    for item in report:
        path = Path(item['path'])
        if item.get('error'):
            print(f'AUDIT ERROR: {path}: {item["error"]}')
            failures += 1
        elif item.get('manual_review_languages'):
            print(f'MANUAL REVIEW: {path}: unlabelled compatible audio ({", ".join(item["manual_review_languages"])})')
        elif item.get('add_from_streams'):
            if path.suffix.lower() != '.mkv':
                print(f'MANUAL REVIEW: {path}: non-MKV')
            elif dry_run:
                print(f'WOULD CONVERT: {path}')
            elif not ROOT.parent.is_mount():
                print(f'ERROR: Media mount is unavailable: {ROOT.parent}')
                return 1
            else:
                try:
                    prepare(item)
                except Exception as exc:
                    print(f'CONVERSION ERROR: {path}: {exc or type(exc).__name__}')
                    failures += 1
    return int(bool(failures))


if __name__ == '__main__':
    raise SystemExit(main())
