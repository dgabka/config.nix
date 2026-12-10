const roles = ["clean-reviewer", "toolsmith", "appsec-engineer", "frontend-engineer"] as const;
export type Role = (typeof roles)[number];
export function isRole(value: string | undefined): value is Role {
  return roles.some((role) => role === value);
}

type Decision = { action: "allow" | "confirm" | "block"; reason: string; hint?: string };
const allow: Decision = { action: "allow", reason: "" };
const confirm = (reason: string): Decision => ({ action: "confirm", reason });
const block = (reason: string): Decision => ({ action: "block", reason });
const dynamic = "\0";
class UnclearCommand extends Error {}

// shortcut: inspect simple Bash commands, not arbitrary scripts; tool names hidden in variables or escapes pass.
// Use OS isolation if this needs to be a sandbox.
function commands(source: string): string[][] {
  if (source.includes(dynamic)) throw new UnclearCommand();
  const result: string[][] = [];
  let i = 0;

  function scan(end = "", depth = 0) {
    if (depth > 32) throw new UnclearCommand();
    let words: string[] = [];
    let word: string | undefined;
    let redirect = false;
    let needsCommand = false;
    let quote = "";
    const append = (value: string) => { word = (word ?? "") + value; };
    const flush = () => {
      if (word === undefined) return;
      if (!redirect) words.push(word);
      word = undefined;
      redirect = false;
      needsCommand = false;
    };
    const finish = () => {
      flush();
      if (redirect) throw new UnclearCommand();
      if (words.length) result.push(words);
      words = [];
    };

    while (i < source.length) {
      const c = source[i++];
      const next = source[i];
      if (c === quote) { quote = ""; continue; }
      if (quote === "'") { append(c); continue; }
      if (!quote && c === end) {
        finish();
        if (needsCommand) throw new UnclearCommand();
        return;
      }
      if (c === "\\") {
        if (next === "\n") { i++; continue; }
        if (!quote || '$`"\\'.includes(next ?? "")) {
          if (next === undefined) throw new UnclearCommand();
          append(next);
          i++;
        } else append(c);
        continue;
      }
      if (c === "`" || (c === "$" && next === "(")) {
        if (c === "`" && end === "`") throw new UnclearCommand();
        if (c === "$") i++;
        scan(c === "`" ? "`" : ")", depth + 1);
        append(dynamic);
        continue;
      }
      if (c === "$") {
        const expansion = source.slice(i).match(/^(?:\{[a-zA-Z_][\w]*\}|[a-zA-Z_][\w]*|[0-9@*#?$!_-])/);
        if (expansion) { i += expansion[0].length; append(dynamic); continue; }
        if (next === "{" || (!quote && (next === "'" || next === '"'))) throw new UnclearCommand();
      }
      if (quote) { append(c); continue; }
      if (c === "'" || c === '"') { quote = c; append(""); continue; }
      if (c === "#" && word === undefined) {
        while (i < source.length && source[i] !== "\n") i++;
        continue;
      }
      if (c === " " || c === "\t") { flush(); continue; }
      if (";|&\n".includes(c) && !(c === "&" && next === ">")) {
        flush();
        if (c !== "\n" && (needsCommand || !words.length)) throw new UnclearCommand();
        finish();
        if (c === "\n") continue;
        needsCommand = c === "|" || (c === "&" && next === "&");
        if ((c === next && c !== ";") || (c === "|" && next === "&")) i++;
        continue;
      }
      if (c === "<" || c === ">" || c === "&") {
        if (word && /^\d+$/.test(word) && c !== "&" && !redirect) word = undefined;
        flush();
        if (redirect) throw new UnclearCommand();
        if (c === "<" && next === "<" && source[i + 1] !== "<") throw new UnclearCommand();
        const operator = source.slice(i - 1).match(/^(?:<<<|&>>|&>|>>|>&|<&|<>|>\||[<>])/);
        i += (operator?.[0].length ?? 1) - 1;
        redirect = true;
        continue;
      }
      if (c === "(" || c === ")") throw new UnclearCommand();
      append("*?[{}~".includes(c) ? dynamic : c);
    }
    if (end || quote) throw new UnclearCommand();
    finish();
    if (needsCommand) throw new UnclearCommand();
  }

  scan();
  return result;
}

const basename = (path: string) => path.split("/").at(-1) ?? "";
const assignment = /^[a-zA-Z_][\w]*=/;
const opaque = /^(?:!|if|then|else|elif|fi|for|while|until|case|select|function|time|coproc|bash|sh|zsh|dash|ksh|fish|eval|source|\.|xargs)$/;

function fixed(word: string | undefined) {
  if (word?.includes(dynamic)) throw new UnclearCommand();
  return word ?? "";
}

// Strip leading flags using their arity so a flag value isn't mistaken for a subcommand.
function afterFlags(args: string[], valued: string, switches: string, stop?: RegExp): string[] {
  const values = valued.split(" ");
  const toggles = switches.split(" ");
  let i = 0;
  for (; i < args.length; i++) {
    const word = args[i];
    if (word === "--") {
      fixed(args[i + 1]);
      return args.slice(i + 1);
    }
    if (!word.startsWith("-") || word === "-" || stop?.test(word)) break;
    const flag = word.split("=")[0];
    if (values.includes(flag)) {
      if (flag === word) i++;
    } else if (values.includes(`${flag}:2`)) {
      i += flag === word ? 2 : 1;
    } else if (!values.some((value) => value.length === 2 && word.startsWith(value)) &&
      !toggles.includes(word) && !(/^-[a-zA-Z]+$/.test(word) && [...word.slice(1)].every((c) => toggles.includes(`-${c}`)))) {
      throw new UnclearCommand();
    }
    if (i >= args.length) throw new UnclearCommand();
  }
  fixed(args[i]);
  return args.slice(i);
}

const gitFlags = "-C -c --git-dir --work-tree --namespace --config-env --exec-path";
const gitSwitches = "-p -P --paginate --no-pager --bare --no-replace-objects --no-lazy-fetch --no-optional-locks --no-advice -h --help -v --version";
const nixFlags = "--option:2 --override-input:2 --store --log-format --extra-experimental-features --experimental-features --inputs-from --max-jobs --cores -j -I";
const nixSwitches = "--accept-flake-config --offline --refresh --impure --quiet -v --verbose --debug --print-build-logs -L --no-write-lock-file";
const glabFlags = "-R --repo --hostname";
const glabSwitches = "-h --help -v --version";
const cxFlags = "--base-uri --base-auth-uri --tenant --agent --apikey --client-id --client-secret --config-file-path --log-file --log-file-console --optional-flags --proxy --proxy-auth-type --proxy-kerberos-ccache --proxy-kerberos-spn --proxy-ntlm-domain --retry --retry-delay --timeout";
const cxSwitches = "--debug --ignore-proxy --insecure -h --help";

function peel(words: string[]) {
  let sudo = false;
  while (words.length) {
    const [head, ...args] = words;
    if (assignment.test(head)) { words = args; continue; }
    const name = basename(fixed(head));
    if (opaque.test(name)) throw new UnclearCommand();
    if (name === "sudo") {
      sudo = true;
      words = afterFlags(args, "-u -g -h -p -C -D -R -T --user --group --host --prompt --close-from --chdir --chroot --command-timeout", "-A -B -b -E -H -k -N -n -P -S -V -v -l --non-interactive --preserve-env --reset-timestamp");
    } else if (name === "env") {
      words = afterFlags(args, "-u -C --unset --chdir", "-i -v --ignore-environment --debug");
    } else if (name === "command" || name === "exec") {
      if (name === "command" && /^-[vV]$/.test(args[0] ?? "")) return { name: "", args: [], sudo };
      words = afterFlags(args, name === "exec" ? "-a" : "", name === "exec" ? "-c -l" : "-p");
    } else if (name === "nix") {
      const [verb, ...rest] = afterFlags(args, nixFlags, nixSwitches);
      if (verb === "shell" || verb === "develop") {
        const i = rest.findIndex((arg) => arg === "-c" || arg === "--command");
        if (i < 0) {
          if (verb === "develop") return { name, args: [verb, ...rest], sudo };
          throw new UnclearCommand();
        }
        if (!rest[i + 1]) throw new UnclearCommand();
        words = rest.slice(i + 1);
      } else if (verb === "run") {
        const i = rest.indexOf("--");
        const installables = afterFlags(i < 0 ? rest : rest.slice(0, i), nixFlags, nixSwitches);
        const bin = installables[0]?.match(/#([\w.-]+)$/)?.[1];
        if (!bin || installables.length !== 1) throw new UnclearCommand();
        words = [bin, ...(i < 0 ? [] : rest.slice(i + 1))];
      } else return { name, args: verb === undefined ? [] : [verb, ...rest], sudo };
    } else if (name === "timeout") {
      // The first operand is the duration; the command follows it.
      words = afterFlags(args, "-s -k --signal --kill-after", "--foreground --preserve-status -v --verbose").slice(1);
    } else if (name === "nohup") {
      words = args;
    } else if (name === "nice") {
      words = afterFlags(args, "-n --adjustment", "");
    } else if (name === "caffeinate") {
      words = afterFlags(args, "-t -w", "-d -i -m -s -u");
    } else if (name === "direnv" && args[0] === "exec") {
      words = args.slice(2);
    } else if (/^(?:ssh|nix-shell|su|doas|script)$/.test(name)) {
      // These run a command string elsewhere; let the raw-text check decide.
      throw new UnclearCommand();
    } else return { name, args, sudo };
  }
  return { name: "", args: [], sudo };
}

function glabApi(args: string[]) {
  let write = false;
  let endpoint = "";
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--") { endpoint ||= args[i + 1] ?? ""; break; }
    if (arg.startsWith("--")) {
      const [flag] = arg.split("=");
      if (["--field", "--raw-field", "--input", "--form"].includes(flag)) write = true;
      else if (flag === "--method") write ||= (arg.includes("=") ? arg.slice(flag.length + 1) : args[i + 1]) !== "GET";
      else if (["--paginate", "--include", "--silent", "--help"].includes(flag)) continue;
      else if (!["--hostname", "--header", "--output", "--placeholder"].includes(flag)) throw new UnclearCommand();
      if (!arg.includes("=")) i++;
    } else if (arg.startsWith("-")) {
      for (let j = 1; j < arg.length; j++) {
        const flag = arg[j];
        if ("ih".includes(flag)) continue;
        if (!"fFXH".includes(flag)) throw new UnclearCommand();
        const attached = arg.slice(j + 1).replace(/^=/, "");
        const value = attached || args[++i];
        if (flag !== "H" && (flag !== "X" || value !== "GET")) write = true;
        break;
      }
    } else {
      if (arg.startsWith(dynamic)) throw new UnclearCommand();
      endpoint ||= arg;
    }
  }
  return { write, endpoint };
}

// Shared verb lists keep the parsed rules and the raw-text fallback in step.
const mergeVerbs = "merge|accept|approve";
const reviewerMrVerbs = "create|new|update|note|comment|close|reopen|rebase|delete|del|revoke|checkout|for|subscribe|unsubscribe|todo";
const ciWriteVerbs = "run|create|retry|cancel|trigger|delete|run-trig";
const reviewerGitVerbs = "add|commit|push|pull|bisect|reset|checkout|switch|rebase|merge|cherry-pick|revert|stash|tag|am|apply|clean|restore|rm|mv";
const activationVerbs: Record<string, string> = {
  "darwin-rebuild": "switch|activate|boot|rollback|--rollback|--switch-generation|-G",
  "nixos-rebuild": "switch|boot|test",
  "home-manager": "switch",
};
const launchctlVerbs = "bootout|bootstrap|kickstart|load|unload|enable|disable|start|stop|remove";
const systemctlVerbs = "start|stop|restart|reload|enable|disable|kill|mask|unmask|isolate|reboot|poweroff|halt|try-restart|reload-or-restart|try-reload-or-restart|daemon-reload|preset";
const justVerbs = "switch|s|update|u";
const exact = (verbs: string) => new RegExp(`^(?:${verbs})$`);

// Read-only forms of otherwise blocked reviewer Git verbs.
function readOnlyGit(verb: string, tail: string[]): boolean {
  const has = (pattern: RegExp) => tail.some((arg) => pattern.test(fixed(arg)));
  if (verb === "tag") {
    return !has(/^(?:-[a-zA-Z]*[dDasfmFue]|--(?:delete|annotate|sign|force|message|file|local-user|edit)(?:=|$))/) &&
      (tail.length === 0 || has(/^(?:-l|--list|--(?:contains|no-contains|points-at|merged|no-merged)(?:=|$))/));
  }
  if (verb === "stash") return /^(?:list|show)$/.test(fixed(tail[0]));
  if (verb === "apply") return has(/^--(?:check|stat|numstat|summary)$/) && !has(/^--apply$/);
  if (verb === "clean") return has(/^(?:-[a-zA-Z]*n[a-zA-Z]*|--dry-run)$/);
  return false;
}

function decideSegment(role: Role, words: string[]): Decision {
  const { name, args, sudo } = peel(words);
  const reviewer = role === "clean-reviewer";
  if (name === "glab") {
    const [group, ...rest] = afterFlags(args, glabFlags, glabSwitches);
    if (group === "mr" || group === "ci" || group === "pipe" || group === "pipeline") {
      const [verb, ...tail] = afterFlags(rest, glabFlags, glabSwitches);
      if (group === "mr") {
        if (exact(mergeVerbs).test(verb)) return block("Merging or approving a merge request is not allowed.");
        if (reviewer && exact(reviewerMrVerbs).test(verb) && !(verb === "note" && fixed(tail[0]) === "list")) {
          return block("The reviewer cannot change merge requests.");
        }
      } else if (exact(ciWriteVerbs).test(verb)) return confirm("Change GitLab CI?");
    } else if (group === "api") {
      const { write, endpoint } = glabApi(rest);
      if (rest.some((arg) => /mergeRequestAccept|mergeRequestSetAutoMerge/.test(arg))) {
        return block("Merging or approving a merge request is not allowed.");
      }
      if (reviewer && write) return block("The reviewer cannot write to the GitLab API.");
      if (write && /(?:^|\/)merge_requests\/[^/]+\/(?:merge|approve)(?:[?#/]|$)/.test(endpoint)) {
        return block("Merging or approving a merge request is not allowed.");
      }
      if (/(?:^|\/)jobs\/[^/]+\/(?:play|retry|cancel)(?:[?#/]|$)/.test(endpoint) ||
        (write && /(?:^|\/)pipelines?(?:\/[^/?#]+(?:\/(?:retry|cancel))?)?(?:[?#]|$)/.test(endpoint))) return confirm("Change GitLab CI?");
      if (role === "appsec-engineer" && write) return confirm("Write to the GitLab API?");
    }
  }
  if (name === "gl-pipeline" && afterFlags(args, "--hostname", "-h --help")[0] === "play") return confirm("Play a GitLab CI job?");
  if (reviewer && name === "git") {
    const [verb, ...tail] = afterFlags(args, gitFlags, gitSwitches);
    if ((exact(reviewerGitVerbs).test(verb) && !readOnlyGit(verb, tail)) ||
      (verb === "branch" && tail.some((arg) => /^(-[a-zA-Z]*[dDmM][a-zA-Z]*|--delete|--move)$/.test(fixed(arg))))) {
      return block("The reviewer cannot change Git state.");
    }
  }
  if (role === "appsec-engineer" && (name === "cx" || name === "cx-work")) {
    const [group, ...rest] = afterFlags(args, cxFlags, cxSwitches);
    if ((group === "scan" || group === "triage") &&
      `${group} ${afterFlags(rest, cxFlags, cxSwitches)[0]}`.match(/^(scan create|triage update)$/)) return confirm("Write to Checkmarx?");
  }
  if (role === "toolsmith") {
    const first = () => fixed(args[0]);
    const dryRun = args.some((arg) => /^(?:--dry-run|-n)$/.test(arg));
    if (sudo) return confirm("Run sudo?");
    if (/^activate(?:-user)?$/.test(name)) return confirm("Activate system configuration?");
    const activation = activationVerbs[name] ? exact(activationVerbs[name]) : undefined;
    if (activation) {
      let rest = args;
      while (rest.length) {
        const [verb, ...tail] = afterFlags(rest,
          `${nixFlags} --flake --profile-name -p --update-input --arg:2 --argstr:2 --substituters -b`,
          `${nixSwitches} --help --show-trace --keep-going --keep-failed --fallback --dry-run -k -K -Q --no-flake --no-update-lock-file --recreate-lock-file --no-registries --commit-lock-file --list-generations`,
          activation);
        if (activation.test(verb)) return confirm("Activate system configuration?");
        rest = tail;
      }
    }
    if (name === "just") {
      const [recipe] = afterFlags(args, "-f -d --justfile --working-directory --set:2 --shell --shell-arg --dotenv-filename --dotenv-path", "-n --dry-run -q --quiet -v --verbose --yes --unstable");
      if (!dryRun && exact(justVerbs).test(recipe)) return confirm("Run a switch or update recipe?");
    }
    if ((name === "launchctl" && exact(launchctlVerbs).test(first())) ||
      (name === "systemctl" && exact(systemctlVerbs).test(afterFlags(args, "-H -M --host --machine --type --state --root", "--user --system --global --no-block --now --no-pager --quiet -q")[0]))) return confirm("Change service state?");
    if (name === "nix-collect-garbage" && !dryRun) return confirm("Delete Nix store data?");
    if (name === "nix-store" && args.some((arg) => /^--(?:gc|delete)$/.test(arg)) &&
      !args.some((arg) => /^--print-(?:dead|live|roots)$/.test(arg))) return confirm("Delete Nix store data?");
    if (name === "nix" && /^(flake|store)$/.test(first())) {
      const [verb, ...options] = afterFlags(args.slice(1), nixFlags, nixSwitches);
      if (first() === "store" && /^(gc|delete)$/.test(verb) && !options.includes("--dry-run")) return confirm("Delete Nix store data?");
      if (first() === "flake" && (verb === "update" ||
        (verb === "lock" && options.some((arg) => /^--update-input(?:=|$)/.test(fixed(arg)))))) return confirm("Update Nix flake inputs?");
    }
  }
  return allow;
}

export function decide(role: Role, command: string): Decision {
  // Most commands never mention a guarded tool; let them through without parsing.
  if (!watched[role].test(command)) return allow;
  try {
    let decision = allow;
    for (const words of commands(command)) {
      const next = decideSegment(role, words);
      if (next.action === "block") return next;
      if (next.action === "confirm") decision = next;
    }
    return decision;
  } catch (error) {
    if (!(error instanceof UnclearCommand)) throw error;
    // Heredocs, loops, subshells, `bash -c` and remote shells aren't parsed; match the guarded verbs in the raw text.
    const decision = roughDecide(role, command);
    return decision.action === "allow" ? decision : { ...decision, hint: roughHint };
  }
}

const roughHint = "(Matched in a command the guard couldn't parse. If it is read-only, rerun it as simple commands without loops, subshells or heredocs.)";

const watched: Record<Role, RegExp> = {
  "clean-reviewer": /\b(?:git|glab|gl-pipeline)\b/,
  toolsmith: /\b(?:glab|gl-pipeline|sudo|darwin-rebuild|nixos-rebuild|home-manager|launchctl|systemctl|nix-collect-garbage|nix-store|nix|just|activate)\b/,
  "appsec-engineer": /\b(?:glab|gl-pipeline|cx|cx-work)\b/,
  "frontend-engineer": /\b(?:glab|gl-pipeline)\b/,
};

// Bounded so a long one-line command can't make the regexes backtrack for seconds.
const sameCommand = String.raw`[^\n;&|]{0,400}`;
const verb = (verbs: string) => String.raw`(?:${verbs})(?=[\s'"();&|\x60]|$)`;
const re = (source: string) => new RegExp(source);
const apiWrite = re(String.raw`\bglab\b${sameCommand}\bapi\b${sameCommand}(?:\s-[a-zA-Z]*X\s*=?\s*(?!GET\b)[A-Z]|\s--method[=\s]+(?!GET\b)\S|\s-[a-zA-Z]*[fF]|\s--(?:raw-)?field\b|\s--input\b|\s--form\b)`);
const shellConsumers = /(?:^|[\s;&|(])(?:bash|sh|zsh|dash|ksh|fish|ssh|sudo|su|doas|env|xargs|eval|source|exec|nix-shell|nix)\b/;

// Drop heredoc bodies that feed data (python, jq, cat > file, a commit message) rather than a shell.
function withoutDataHeredocs(command: string): string {
  const lines = command.split("\n");
  const kept: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    kept.push(line);
    const match = line.match(/<<-?\s*(['"]?)([A-Za-z_][\w-]*)\1/);
    if (!match || shellConsumers.test(line.slice(0, match.index))) continue;
    const end = lines.findIndex((candidate, j) => j > i && candidate.trim() === match[2]);
    if (end < 0) continue;
    i = end - 1;
  }
  return kept.join("\n");
}

function roughDecide(role: Role, raw: string): Decision {
  if (raw.length > 8000) {
    return role === "clean-reviewer" ? block("This command is too long to inspect; split it.") : confirm("This command is too long to inspect; run it?");
  }
  const command = withoutDataHeredocs(raw);
  const has = (pattern: RegExp) => pattern.test(command);
  if (has(re(String.raw`\bglab\b${sameCommand}\bmr\s+${verb(mergeVerbs)}`)) || has(/merge_requests\/[^/\s]+\/(?:merge|approve)\b/) ||
    has(/mergeRequestAccept|mergeRequestSetAutoMerge/)) {
    return block("Merging or approving a merge request is not allowed.");
  }
  if (role === "clean-reviewer") {
    if (has(re(String.raw`\bgit\b${sameCommand}\s${verb(reviewerGitVerbs)}`)) ||
      has(re(String.raw`\bgit\b${sameCommand}\sbranch\b${sameCommand}\s(?:-[a-zA-Z]*[dDmM][a-zA-Z]*|--delete|--move)(?=\s|$)`))) {
      return block("The reviewer cannot change Git state.");
    }
    if (has(re(String.raw`\bglab\b${sameCommand}\bmr\s+${verb(reviewerMrVerbs)}`)) || has(apiWrite)) {
      return block("The reviewer cannot change merge requests or write to the GitLab API.");
    }
  }
  if (has(re(String.raw`\bglab\b${sameCommand}\b(?:ci|pipe|pipeline)\s+${verb(ciWriteVerbs)}`)) ||
    has(/jobs\/[^/\s]+\/(?:play|retry|cancel)\b/) || has(re(String.raw`\bgl-pipeline\b${sameCommand}\splay\b`))) {
    return confirm("Change GitLab CI?");
  }
  if (role === "appsec-engineer") {
    if (has(re(String.raw`\bcx(?:-work)?\b${sameCommand}\b(?:scan\s+create|triage\s+update)\b`))) return confirm("Write to Checkmarx?");
    if (has(apiWrite)) return confirm("Write to the GitLab API?");
  }
  if (role === "toolsmith") {
    if (has(/(?:^|[\s;&|(`'"])sudo\s/)) return confirm("Run sudo?");
    if (Object.entries(activationVerbs).some(([tool, verbs]) => has(re(String.raw`\b${tool}\b${sameCommand}\s${verb(verbs)}`))) ||
      has(re(String.raw`\bnix\s+run\b${sameCommand}\b(?:nix-darwin|darwin|home-manager)\b${sameCommand}\s${verb("switch|activate")}`)) ||
      has(/\b(?:result|current-system|[\w.-]*-system-[\w.-]*)\/activate(?:-user)?(?=[\s'"]|$)/)) {
      return confirm("Activate system configuration?");
    }
    if (has(re(String.raw`\bjust\s+(?:-\S+\s+)*${verb(justVerbs)}`))) return confirm("Run a switch or update recipe?");
    if (has(re(String.raw`\blaunchctl\s+${verb(launchctlVerbs)}`)) ||
      has(re(String.raw`\bsystemctl\b${sameCommand}\s${verb(systemctlVerbs)}`))) return confirm("Change service state?");
    if (has(/\bnix-collect-garbage\b(?![^\n;&|]*--dry-run)/) || has(/\bnix\s+store\s+(?:gc|delete)\b(?![^\n;&|]*--dry-run)/) ||
      has(re(String.raw`\bnix-store\b${sameCommand}\s--(?:gc|delete)\b`))) return confirm("Delete Nix store data?");
    if (has(re(String.raw`\bnix\s+flake\s+(?:update\b|lock\b${sameCommand}--update-input)`))) return confirm("Update Nix flake inputs?");
  }
  return allow;
}

export function runsPlaywright(command: string): boolean {
  try {
    return commands(command).some((words) => {
      let { name, args } = peel(words);
      if (/^(npm|npx|pnpm|yarn|bun|bunx)$/.test(name)) {
        if (/^(exec|dlx|x)$/.test(args[0])) args = args.slice(1);
        if (args[0] === "--") args = args.slice(1);
        [name, ...args] = args;
      }
      return /^(playwright|playwright@[^\s]+)$/.test(name) &&
        /^(test|screenshot|open|codegen)$/.test(args[0]) && !args.some((arg) => /^(--list|--help|-h)$/.test(arg));
    });
  } catch (error) {
    if (!(error instanceof UnclearCommand)) throw error;
    return false;
  }
}
