# Declared, built and active checks

## Declared: evaluate the winning option

In `~/dotfiles/config.nix`, or in the private work checkout for `out=work`:

```sh
nix eval .#darwinConfigurations --apply builtins.attrNames
out=personal
hm=".#darwinConfigurations.$out.config.home-manager.users.dgabka"
nix eval --impure --raw "$hm.home.file.\".pi/agent/settings.json\".text"
nix eval --impure --raw "$hm.home.file.\".pi/agent/agents/toolsmith.md\".source"
nix eval --impure "$hm.home.file" --apply builtins.attrNames
```

Use a Home Manager key relative to home, including its leading dot. Inspect `.text` for generated content and `.source` for linked files/directories. If the private work checkout also has untracked inputs, use e.g. `hm="path:$PWD#darwinConfigurations.work.config.home-manager.users.dgabka"` (a `path:` ref copies the whole checkout, ignored files included, into the store). Run the same query first against the lock and then with `--override-input base "path:$HOME/dotfiles/config.nix" --no-write-lock-file`. To browse attrs interactively, run `nix repl --impure` and enter `:lf .`.

## Built: inspect a candidate, don't switch

From the same checkout with the chosen `out` (use a `path:` ref or local override as above if needed):

```sh
darwin-rebuild build --impure --flake ".#$out"
# Equivalent Nix build (choose one):
nix build --impure ".#darwinConfigurations.$out.system"
nix store diff-closures /run/current-system ./result
nix-store --query --requisites ./result | grep -- '-home-manager-files$'
```

The build commands above create `./result`; to avoid changing that link use `nix build --no-link --print-out-paths` and use the printed path instead. Add `--dry-run` to `nix build` for an eval/build plan only. For a smaller actual build, target `"$hm.home-files"` instead of the full system; `nix eval --raw "$hm.home-files.drvPath"` proves evaluation only. In the resulting `*-home-manager-files` directory, inspect the same relative path as the live link, e.g. compare `.pi/agent/settings.json` there with `readlink -f ~/.pi/agent/settings.json`. For a skill, compare the `SKILL.md` under `.agents/skills/<name>/`, not just package versions.

## Active: check what this process sees

| Question | Check |
| --- | --- |
| Which shell command wins? | `type -a pi`; `echo "$PATH" \| tr : '\n'`; `zsh -ixc exit 2>&1 \| grep zshenv` (replace the pattern to narrow startup traces; don't share secrets from traces) |
| What did Home Manager actually link? | `ls -l ~/.pi/agent/settings.json` then `readlink -f ~/.pi/agent/settings.json`; check existence separately, since canonicalizing can print a missing leaf |
| What are Pi's packages? | `pi list` shows installed extension packages, not every loaded skill. Check the skill link and verbose startup in the actual launcher/profile. |
| Which MCP servers connect? | `pi mcp list`; for Firstmate use `firstmate mcp list` to include launcher PATH and cwd, or `PI_CODING_AGENT_DIR="$HOME/.pi/firstmate" pi mcp list` to test just the profile. These connect to all enabled servers (stdio launchers may install packages; HTTP may refresh auth). For file-only evidence resolve `mcp.json` and inspect just server names and non-secret settings. In-session `/mcp` also sees extension-registered servers. Connected with `codemode` exposure doesn't imply a directly listed model tool. |
| Which macOS setting or service is live? | `launchctl print "gui/$UID/com.apple.Finder"` (replace label; system daemons use the system domain); `defaults read -g AppleInterfaceStyle` (or read the application domain); `pmset -g custom` |
| Which tmux/Neovim settings took effect? | `tmux show -g` against the relevant tmux server; `nvim --headless '+checkhealth' +qa` from the target environment (use interactive `:checkhealth` for the report). |

To separate startup from the deployed profile, run from a neutral directory:

```sh
scratch=$(mktemp -d)
(cd /tmp && pi --agent-dir "$scratch" --verbose --offline --no-session --no-mcp --no-extensions --no-approve)
```

This doesn't copy provider auth, so a no-models warning is expected. To test a particular skill, add `--skill` with its candidate path and inspect the startup list without sending a prompt. Quit with Ctrl-D. An empty agent directory doesn't exclude shared `~/.agents/skills`; check the listed source paths, not only the skill name.

## hyperion

From the Mac use `ssh hyperion` and confirm `hostname` before using the Linux checkout. Read runtime state with `systemctl status <unit>` and `journalctl -u <unit>`. From the config checkout there, use `nixos-rebuild build --impure --flake .#hyperion` and `nix store diff-closures /run/current-system ./result`. If DNS or SSH blocks the check, report Active as unverified, not inactive.
