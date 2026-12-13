# Modules Map

## `modules/darwin`
- `default.nix`: shared nix-darwin base settings.
- `personal.nix`: personal-machine Darwin settings.

## `modules/home-manager/modules`
Reusable Home Manager feature modules, for example:
- `agent-skills.nix`: shared `~/.agents/skills` links sourced from `assets/skills`.
- `common.nix`: shared CLI/dev packages and baseline session variables.
- `zsh.nix`, `tmux.nix`, `git.nix`, `starship.nix`: shell/tool configuration modules.
- `darwin.nix`: Darwin-only Home Manager additions.
- `scripts.nix`: wrapper for local helper scripts.
- `pi.nix`: Pi settings, specialist agents, and Pi-only skills.

## `modules/home-manager/profiles`
- `base.nix`: common profile imports used by all profiles.
- `personal.nix`, `hyperion.nix`: profile-level package/module composition.

The work-machine configuration lives in the separate `wh.nix` repository and consumes the shared modules exported by this flake.

## `assets`
Non-Nix sources consumed by modules:
- `scripts/`: helper scripts wrapped by Home Manager.
- `skills/`: shared agent skills.
- `pi/`: Pi specialist agents and prompts.
- `tmux/`, `zsh/`: program configuration fragments.

## Pi specialists

Each specialist is an agent that loads a shared skill and adds rules the skill alone can't enforce. The skills live in `assets/skills/` and are linked into `~/.agents/skills/`, so ordinary Pi and Firstmate crewmates can load them by name too.

| Command | Agent | Skill | Use for |
| --- | --- | --- | --- |
| `pi-frontend` | `frontend-engineer` | `frontend` | UI changes verified in a real browser, from Figma when given a link |
| `pi-review` | `clean-reviewer` | `code-review` | Findings-only review of a diff, module, or MR URL |
| `pi-appsec` | `appsec-engineer` | `appsec` | Security findings and vulnerability remediation |
| `pi-toolsmith` | `toolsmith` | `toolsmith` | Nix, Pi, shell, and CLI configuration |

Run a launcher from the project directory, or ask ordinary Pi to spawn the agent by name. The `editor` agent has no launcher: `note-taker` and `docs-writer` spawn it to cold-read a draft and return cuts, on `reviewModel` when that is set. Impeccable stays out of the shared skill list: only `pi-frontend` registers it, and the `frontend` skill reads it by path. Impeccable's launcher may download its version-pinned engine on first use.

The `roles` extension (`assets/pi/extensions/roles`, linked into `~/.pi/agent/extensions/`) applies each agent's rules. It acts when a launcher sets `PI_ROLE` or a subagent is spawned by agent name, and does nothing otherwise:

- All agents: merging or approving an MR is blocked; playing, retrying, or cancelling CI jobs asks first.
- `clean-reviewer`: Git and GitLab changes are blocked. Set `configNix.pi.reviewModel` to run it on a different model family from the one that writes the code.
- `toolsmith`: system switches, `sudo`, flake input updates, service changes, and store garbage collection ask first.
- `appsec-engineer`: `cx triage update` and `cx scan create` ask first.
- `frontend-engineer`: if it changes UI files without checking them in a browser, it's sent back once.

Questions appear as a dialog in launcher sessions and interactive spawns. Autonomous spawns are blocked instead and hand the command to you. Firstmate crewmates don't load the extension.

On macOS, MCP servers are declared in `assets/pi/mcp.json` and linked to `~/.pi/agent/mcp.json`; edit that file rather than using `/mcp`, which can't save to the managed file. Other hosts keep their own file. The `nixos` server (`mcp-nixos`) sends option and package names to public Nix search services (search.nixos.org, the Home Manager and nix-darwin option pages, NixHub/devbox, FlakeHub, Noogle and the GitHub API); it's left out where `mcp-nixos` doesn't evaluate (currently the Intel Mac) and in Firstmate's copy.

`gitlab-ci` follows an MR's pipeline, waits for jobs, and plays authorized manual jobs; `merge-request` opens and updates MRs.

Use `/grill-me [topic]` to stress-test a plan, or `/skill:ponytail` to load Ponytail without the plugin's mode toggle.
