import assert from "node:assert/strict";
import { test } from "node:test";
import rolesExtension from "./index.ts";
import { decide, runsPlaywright } from "./policy.ts";
import type { Role } from "./policy.ts";

const roles: Role[] = ["clean-reviewer", "toolsmith", "appsec-engineer", "frontend-engineer"];

function check(role: Role, action: string, commands: string[]) {
  for (const command of commands) assert.equal(decide(role, command).action, action, `${role}: ${command}`);
}

test("all specialist roles block MR approvals/merges and gate CI writes", () => {
  for (const role of roles) {
    check(role, "block", ["glab mr approve 1", "glab -R group/project mr -R group/project merge 1", "glab api -XPUT projects/1/merge_requests/6/merge"]);
    check(role, "confirm", [
      ...["run", "retry", "cancel", "trigger", "delete", "run-trig"].map((verb) => `glab ci ${verb} 1`),
      "glab pipeline retry 1", "glab ci -R group/project run",
      ...["play", "retry", "cancel"].map((verb) => `glab api projects/1/jobs/99/${verb}`),
      "path/to/gl-pipeline --hostname gitlab.example play group/project 99",
    ]);
    check(role, "allow", ["glab api projects/1/pipelines", "glab mr list", "glab ci list", "gl-pipeline wait group/project 99"]);
  }
  check("clean-reviewer", "block", ["glab api -X POST projects/1/jobs/99/retry"]);
});

test("reviewer blocks Git and GitLab mutations but allows inspection", () => {
  check("clean-reviewer", "block", [
    ...["add", "commit", "push", "reset", "checkout", "switch", "rebase", "merge", "cherry-pick", "revert", "stash", "tag v1", "am", "apply", "clean", "restore", "rm", "mv", "branch -d x", "branch -D x", "branch -m x"].map((verb) => `git ${verb}`),
    "git -C /tmp --no-pager commit -m smoke", "git -c color.ui=false push", "git branch --delete x",
    ...["create", "update", "note", "close", "reopen", "rebase"].map((verb) => `glab mr ${verb}`),
  ]);
  check("clean-reviewer", "allow", ["git status", "git diff", "git log", "git branch --list", "git branch --show-current"]);
});

test("GitLab API flags identify writes, not lookalike flag values", () => {
  const writes = ["-X POST", "-XDELETE", "-iX=PATCH", "--method PUT", "--method=POST", "-f a=b", "-Fa=b", "--field a=b", "--raw-field=a=b", "--input file.json", "--input=file.json", "--form a=b"];
  for (const [role, action] of [["clean-reviewer", "block"], ["appsec-engineer", "confirm"]] as const) {
    check(role, action, writes.map((flags) => `glab api projects/1/pipelines ${flags}`));
    check(role, "allow", [
      "glab api projects/1/pipelines", "glab api --method=GET projects/1/pipelines", "glab api -iXGET projects/1/pipelines",
      "glab api -X GET projects/1/pipelines", "glab api -H '--method=POST' --header '-f' projects/1/pipelines",
    ]);
  }
  check("frontend-engineer", "allow", ["glab api -X POST projects/1/issues"]);
  check("frontend-engineer", "confirm", ["glab api -X POST projects/1/pipeline", "glab api -X POST projects/1/pipelines/9/retry"]);
});

test("toolsmith gates activation, privileges, lifecycle, locking and garbage collection", () => {
  check("toolsmith", "confirm", [
    ...["switch", "activate", "boot", "rollback"].map((verb) => `darwin-rebuild ${verb}`),
    ...["switch", "boot", "test"].map((verb) => `nixos-rebuild ${verb}`),
    "darwin-rebuild --flake .#host switch", "darwin-rebuild build --rollback", "darwin-rebuild -G 3",
    "home-manager switch", "sudo -n true", "/usr/bin/sudo -u root -- true", "sudo",
    "nix flake update", "nix --option show-trace false flake update", "nix flake lock --update-input example", "nix flake lock --update-input=example",
    ...["bootout", "bootstrap", "kickstart", "load", "unload", "enable", "disable"].map((verb) => `launchctl ${verb} service`),
    ...["start", "stop", "restart", "reload", "enable", "disable"].map((verb) => `systemctl --user ${verb} service`),
    "nix-collect-garbage", "nix store gc", "nix store delete",
  ]);
  check("toolsmith", "allow", ["darwin-rebuild build", "darwin-rebuild --argstr mode switch build", "nix flake metadata", "nix flake lock", "systemctl --user status service", "launchctl print system"]);
  check("frontend-engineer", "allow", ["sudo -n true", "darwin-rebuild switch", "git commit"]);
});

test("appsec gates Checkmarx writes for both names and leading global flags", () => {
  check("appsec-engineer", "confirm", [
    "cx triage update", "cx scan create", "cx-work triage update", "cx-work scan create",
    "cx --base-uri https://example.invalid --tenant tenant scan create",
    'cx --base-uri=https://example.invalid --debug --tenant="$TENANT" triage update',
  ]);
  check("appsec-engineer", "allow", ["cx-work triage show", "cx --base-uri https://example.invalid --tenant tenant scan list"]);
  check("frontend-engineer", "allow", ["cx triage update"]);
});

test("compound commands and wrappers cannot hide a literal denied command", () => {
  check("clean-reviewer", "block", [
    ...[" && ", " || ", "; ", " | ", "\n"].map((op) => `git status${op}git push`),
    "echo $(git push)", 'printf "%s" "$(printf \'%s\' `git push`)"', "echo `git push`",
    "FOO=bar command -- /usr/bin/git 'push'", "env -u FOO A='a b' git pu\\sh", "exec -a display git push",
    "sudo -n env FOO=bar /usr/bin/git push", "nix shell nixpkgs#git -c git push",
    "nix shell nixpkgs#git --command git push", "nix run nixpkgs#git -- push",
    "git \\\n push", ">out git push", "git 2>&1 push",
  ]);
  check("toolsmith", "block", ["sudo -n true; glab mr approve 10"]);
  check("toolsmith", "confirm", ["FOO=bar command -- sudo -n true && echo finished"]);
});

test("quoted data and comments are not commands; unrelated scripts are not inspected", () => {
  check("clean-reviewer", "allow", [
    'echo "git push"', "printf '%s; %s' 'git push' '$(git push)'", 'echo "\\`git push\\`" # ignored',
    "git log --grep 'git commit'", "echo harmless # $(git push)", "git status | rg 'git push'",
    'echo "$(git status); git push"', "git status 2>&1", 'echo "$HOME"', "command -v git",
  ]);
  check("toolsmith", "allow", ["rg 'darwin-rebuild switch' file", 'echo "nix flake update"']);
  for (const role of roles) {
    check(role, "allow", ["echo 'unclosed", "$ACTION arg", 'for f in *.ts; do wc -l "$f"; done', "python3 - <<'PY'\nprint(1)\nPY", "(cd /tmp && ls)", "bash -c 'ls'", "xargs -n1 echo < list"]);
  }
});

test("commands the parser can't read fall back to matching guarded verbs in the text", () => {
  check("clean-reviewer", "allow", ["echo $(git status", "bash -c 'git status'", "env -S 'git status'", "echo <(git status)", 'for f in a b; do git log -1 "$f"; done']);
  check("clean-reviewer", "block", ["bash -c 'git push'", 'for b in a; do git checkout "$b"; done', "(cd /tmp/x && git commit -m x)", "glab api projects/1/notes -f body=x <<'EOF'\nEOF"]);
  check("toolsmith", "confirm", ["(cd ~/dotfiles/wh.nix && sudo darwin-rebuild switch --flake .#work)", "bash -c 'nix flake update'", "nix run . -- command && sudo true"]);
  check("toolsmith", "allow", ["nix run . -- command", "for h in a b; do nix eval .#$h; done"]);
  check("appsec-engineer", "confirm", ["xargs -I{} cx-work triage update --similarity-id {} < ids", "bash -c 'cx scan create -s .'"]);
  for (const role of roles) check(role, "block", ["bash -c 'glab mr merge 1'"]);
});

test("Playwright verification identifies runner commands, not prose or listing", () => {
  for (const command of ["npx playwright test", "pnpm exec playwright test --project=chromium", "npm exec -- playwright test", "./node_modules/.bin/playwright screenshot http://localhost:3000"]) assert.ok(runsPlaywright(command), command);
  for (const command of ["pnpm exec playwright test --list", "playwright --version", "echo 'playwright test'", "rg playwright package.json"]) assert.ok(!runsPlaywright(command), command);
});

type Handler = (event: unknown, ctx?: unknown) => unknown;
function extension(role?: string, fallback?: string, storybookUrl?: string) {
  const keys = ["PI_ROLE", "PI_SUBAGENT_AGENT", "PI_STORYBOOK_MCP_URL"] as const;
  const saved = keys.map((key) => process.env[key]);
  const handlers = new Map<string, Handler>();
  const servers = new Map<string, { url: string; exposure: string }>();
  const on = (name: string, fn: Handler) => handlers.set(name, fn);
  const registerMcpServer = (name: string, config: { url: string; exposure: string }) => servers.set(name, config);
  try {
    keys.forEach((key, i) => {
      const value = [role, fallback, storybookUrl][i];
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    });
    rolesExtension({ on, registerMcpServer } as never);
  } finally {
    keys.forEach((key, i) => {
      if (saved[i] === undefined) delete process.env[key];
      else process.env[key] = saved[i];
    });
  }
  return { handlers, servers };
}

test("role selection is inert for unknown/missing roles and a spawn's agent name takes precedence", async () => {
  assert.equal(extension().handlers.size, 0);
  assert.equal(extension("toolsmith", "unknown").handlers.size, 0);
  const bash = { toolName: "bash", input: { command: "git push" } };
  assert.equal(await extension(undefined, "frontend-engineer").handlers.get("tool_call")!(bash, {}), undefined);
  assert.deepEqual(await extension("frontend-engineer", "clean-reviewer").handlers.get("tool_call")!(bash, {}), { block: true, reason: "The reviewer cannot change Git state." });
});

test("Storybook MCP defaults to localhost for the frontend role only", () => {
  const url = "http://localhost:7123/mcp";
  assert.equal(extension("frontend-engineer").servers.get("storybook")?.url, "http://localhost:6006/mcp");
  assert.equal(extension("frontend-engineer", undefined, "").servers.size, 0);
  assert.equal(extension().servers.size, 0);
  assert.equal(extension("frontend-engineer", "clean-reviewer", url).servers.size, 0);
  const server = extension("frontend-engineer", undefined, url).servers.get("storybook");
  assert.equal(server?.url, url);
  assert.equal(server?.exposure, "codemode");
});

test("confirmation passes the full command, and headless/autonomous sessions never prompt", async () => {
  const handler = extension("toolsmith").handlers.get("tool_call")!;
  const command = "sudo -n true && echo done";
  const event = { toolName: "bash", input: { command } };
  const saved = process.env.PI_SUBAGENT_AUTO_EXIT;
  let response = true;
  let dialogs = 0;
  const ui = { confirm(title: string, body: string) { dialogs++; assert.equal(title, "Run sudo?"); assert.equal(body, command); return response; } };
  try {
    delete process.env.PI_SUBAGENT_AUTO_EXIT;
    assert.equal(await handler(event, { hasUI: true, ui }), undefined);
    response = false;
    assert.deepEqual(await handler(event, { hasUI: true, ui }), { block: true, reason: "The user declined to run the command." });
    const handoff = { block: true, reason: `Run sudo? Cannot ask for approval in this session. Stop and give the user this exact command:\n${command}` };
    assert.deepEqual(await handler(event, { hasUI: false, ui }), handoff);
    process.env.PI_SUBAGENT_AUTO_EXIT = "1";
    assert.deepEqual(await handler(event, { hasUI: true, ui }), handoff);
    assert.equal(dialogs, 2);
  } finally {
    if (saved === undefined) delete process.env.PI_SUBAGENT_AUTO_EXIT;
    else process.env.PI_SUBAGENT_AUTO_EXIT = saved;
  }
});

test("frontend nudges once per prompt only after a successful unverified UI edit", () => {
  const { handlers } = extension("frontend-engineer");
  const prompt = () => handlers.get("message_start")!({ message: { role: "user" } });
  const settle = () => handlers.get("agent_before_settle")!({ entries: [{ type: "custom", customType: "previous" }] });
  const result = (toolName: string, input: object, isError = false, parentToolCallId?: string) =>
    handlers.get("tool_result")!({ toolName, input, isError, parentToolCallId });
  result("edit", { path: "Component.tsx" }, true);
  result("write", { path: "not-ui.ts" });
  assert.equal(settle(), undefined);
  result("edit", { path: "Component.tsx" });
  assert.deepEqual(settle(), {
    entries: [{ type: "custom", customType: "previous" }, {
      type: "custom_message", customType: "roles-frontend-verification", display: false,
      content: "You changed UI files but did not verify them in a browser. Run the frontend skill's verification loop, or state why it isn't possible.",
    }],
    continue: true,
  });
  assert.equal(settle(), undefined);
  prompt();
  assert.equal(settle(), undefined);
  for (const tool of ["take_screenshot", "take_snapshot", "lighthouse_audit"]) {
    prompt();
    result("write", { path: "style.scss" });
    result(`mcp__chrome_devtools__${tool}`, {}, false, "codemode-call");
    assert.equal(settle(), undefined);
    result("edit", { path: "style.scss" });
    result(`mcp__chrome_devtools__${tool}`, {}, true, "codemode-call");
    assert.ok(settle());
  }
  for (const ext of ["tsx", "jsx", "css", "scss", "sass", "less", "html", "vue", "svelte"]) {
    prompt();
    result("write", { path: `example.${ext}` });
    assert.ok(settle(), ext);
  }
  prompt();
  result("write", { path: "page.html" });
  result("bash", { command: "pnpm exec playwright test" });
  assert.equal(settle(), undefined);
});

test("aliases, wrappers and repo recipes from the round-2 audit", () => {
  for (const role of roles) {
    check(role, "block", ["glab mr accept 1", "glab api graphql -f query='mutation { mergeRequestAccept(input: {}) { errors } }'"]);
    check(role, "confirm", ["glab ci create", "timeout 60 glab ci retry 1"]);
  }
  check("clean-reviewer", "block", [
    ...["comment 1", "new", "del 1", "for", "note 1 -m x", "note create 1"].map((verb) => `glab mr ${verb}`),
    "git pull", "git bisect start", "timeout 60 git push", "nohup git push", "nice -n 5 git commit -m x",
    "caffeinate -i git push", "direnv exec . git push", "nix develop -c git push", "ssh host git push", "nix-shell --run 'git push'",
  ]);
  check("clean-reviewer", "allow", [
    "glab mr note list 1", "git tag", "git tag -l 'v*'", "git tag --contains HEAD", "git stash list", "git stash show -p",
    "git apply --check x.patch", "git apply --stat x.patch", "git clean -n", "git merge-base main HEAD",
    "(cd /tmp/x && git merge-base main HEAD)", "for b in a; do git merge-base main \"$b\"; done", "timeout 60 git log",
  ]);
  check("clean-reviewer", "block", ["git tag v1", "git tag -d v1", "git stash", "git stash pop", "git apply x.patch", "git clean -fd"]);
  check("toolsmith", "confirm", [
    "timeout 900 sudo darwin-rebuild switch --flake .#work", "nohup sudo true", "caffeinate -i sudo true",
    "ssh hyperion sudo nixos-rebuild switch", "nix develop -c sudo true",
    "just switch", "just s", "just update", "just u base", "just --justfile justfile switch",
    "(cd ~/dotfiles/wh.nix && just switch)", "./result/activate", "/run/current-system/activate",
    "nix run nix-darwin -- switch --flake .", "nix-store --gc", "nix-store --delete /nix/store/x",
    "launchctl stop gui/501/x", "systemctl kill unit", "systemctl daemon-reload",
  ]);
  check("toolsmith", "allow", [
    "just validate", "just -n switch", "just fmt", "nix store gc --dry-run", "nix-collect-garbage --dry-run",
    "nix-store --gc --print-dead", "nix develop", "for f in modules/*.nix; do rg -n 'sudo' \"$f\"; done",
    "git commit -F - <<'EOF'\nRun sudo darwin-rebuild switch --flake .#work and nix flake update\nEOF",
    "python3 - <<'PY'\nprint('sudo darwin-rebuild switch')\nPY",
  ]);
  check("toolsmith", "confirm", ["bash <<'EOF'\nsudo true\nEOF"]);
  check("appsec-engineer", "confirm", ["timeout 60 cx-work triage update --similarity-id 1"]);
});

test("rough fallback stays fast on long one-line commands", () => {
  const long = `echo $(${"glab api x ".repeat(3000)})`;
  for (const role of ["clean-reviewer", "appsec-engineer"] as const) {
    const started = Date.now();
    decide(role, long);
    assert.ok(Date.now() - started < 1000, `${role} took ${Date.now() - started} ms`);
  }
});
