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
- `pi/`: Pi specialist prompts and skills.
- `tmux/`, `zsh/`: program configuration fragments.

## Pi specialists

Run a specialist from the project directory, or ask ordinary Pi to spawn it by name:

| Command | Agent | Use for |
| --- | --- | --- |
| `pi-frontend` | `frontend-engineer` | Frontend changes with Impeccable |
| `pi-review` | `clean-reviewer` | Findings-only code review |
| `pi-appsec` | `appsec-engineer` | Defensive vulnerability remediation |
| `pi-toolsmith` | `toolsmith` | CLI, shell, and declarative configuration work |

Impeccable and `clean-cr` are not in ordinary Pi's skill list. Impeccable's launcher may download its version-pinned engine on first use. On the work profile, `appsec-engineer` can run `cx-work auth login`; complete the sign-in and MFA in the browser.

Use `/skill:gitlab-ci` to watch a specific MR pipeline, wait for required jobs, or play an authorized manual job.

Use `/grill-me [topic]` to stress-test a plan, or `/skill:ponytail` to load Ponytail without the plugin's mode toggle.
