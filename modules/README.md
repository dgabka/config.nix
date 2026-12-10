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

Each specialist is a thin agent that loads a shared skill. The skills live in `assets/skills/` and are linked into `~/.agents/skills/`, so ordinary Pi and Firstmate crewmates can load them by name too.

| Command | Agent | Skill | Use for |
| --- | --- | --- | --- |
| `pi-frontend` | `frontend-engineer` | `frontend` | UI changes verified in a real browser |
| `pi-review` | `clean-reviewer` | `clean-cr` | Findings-only maintainability review |
| `pi-appsec` | `appsec-engineer` | `appsec` | Security findings and vulnerability remediation |
| `pi-toolsmith` | `toolsmith` | `toolsmith` | Nix, Pi, shell, and CLI configuration |

Run a launcher from the project directory, or ask ordinary Pi to spawn the agent by name. Impeccable stays out of the shared skill list: only `pi-frontend` registers it, and the `frontend` skill reads it by path. Impeccable's launcher may download its version-pinned engine on first use.

`gitlab-ci` follows an MR's pipeline, waits for jobs, and plays authorized manual jobs; `merge-request` opens and updates MRs.

Use `/grill-me [topic]` to stress-test a plan, or `/skill:ponytail` to load Ponytail without the plugin's mode toggle.
