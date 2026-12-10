# Fleet topology

| Target | Output in `~/dotfiles/config.nix` | Owner |
| --- | --- | --- |
| Personal Intel Mac (Dawids-MacBook-Pro) | `darwinConfigurations.personal` (`x86_64-darwin`), also keyed by LocalHostName | `outputs/darwin.nix` → `lib/mkDarwinHost.nix` → `modules/darwin/personal.nix` and `modules/home-manager/profiles/personal.nix` |
| Work Mac base | `darwinConfigurations.workBase` (`aarch64-darwin`); not the deployed work configuration | Same Darwin builder, shared Darwin settings and `profiles/base.nix`; extended as `darwinConfigurations.work` by the private work flake at `~/dotfiles/wh.nix` |
| Homelab | `nixosConfigurations.hyperion` (`x86_64-linux`) | `outputs/nixos.nix` → `lib/mkNixosHost.nix` → `modules/nixos/hyperion/configuration.nix` and `modules/home-manager/profiles/hyperion.nix` |

`flake.nix` exports reusable `homeManagerModules.*` and per-system `devShells` (definitions in `shells.nix`). Home Manager is integrated into the system outputs as user `dgabka`. The personal and hyperion profiles import `profiles/base.nix`. Shared user defaults belong in base or the shared module; put work-only overrides in the private work flake.

The private work flake declares a GitHub branch for input `base`; `jq .nodes.base ~/dotfiles/wh.nix/flake.lock` shows the locked revision, not just the branch. A normal work build won't see local shared edits: they must land on the configured branch and the private lock must be refreshed with `nix flake update base` from the private checkout (approval required). To test locally use `--override-input base "path:$HOME/dotfiles/config.nix"` without writing the lock. On Darwin, `--flake .` selects by LocalHostName; prefer `--flake .#work` or `--flake .#personal` to avoid stale hostname aliases.

Git-backed flake refs (`.` inside a Git checkout) ignore untracked files. Use a `path:` ref for each checkout with untracked inputs, or `git add -N` only if index changes are allowed. A `path:` ref copies the whole directory, including git-ignored files such as `.pi/` and `.git`, into the world-readable store; keep private artifacts outside the checkout. The temporary local Sageveil build requires `--impure` for evaluations/builds that read its theme ports (`~/repos/sageveil/dist/ports/*`, used by k9s, glab, ghostty, starship, fzf, tmux and bat); that directory must exist on the evaluating host. Pi's Sageveil package setting is a local runtime path too.

## Pi

- `modules/home-manager/modules/pi.nix` generates `~/.pi/agent/settings.json`, `AGENTS.md`, `agents/`, `role-skills/`, `skills/` and `prompts/` entries through Home Manager symlinks. The launchers are `pi-frontend`, `pi-review`, `pi-appsec` and `pi-toolsmith`. The personal Mac installs Pi via the `installPi` activation script (pnpm); llm-agents doesn't supply an Intel Darwin Pi build for that pin.
- `profiles/base.nix` imports `agent-skills.nix`; `lib/mkSkillLinks.nix` links shared `assets/skills/*` directories into `~/.agents/skills/*`. These links are separate from Pi package and private skill directories. Impeccable lives under Pi's private role skills.
- User MCP declarations live in unmanaged `~/.pi/agent/mcp.json`; MCP OAuth state is in the profile's `mcp-auth.json`, not provider `auth.json`. Check for a trusted project `.pi/mcp.json` override before blaming the global file.

## Firstmate (work Mac only)

`firstmate.nix` in the private work flake sets `PI_CODING_AGENT_DIR=$HOME/.pi/firstmate` and starts Pi from `~/repos/firstmate`. Settings come from ordinary Pi minus the pi-interactive-subagents and ponytail packages. It links `auth.json`, `mcp.json`, `git`, `npm` and `models-store.json` back to the ordinary Pi profile, **not** `mcp-auth.json`: HTTP MCP OAuth sign-in is separate. A local stdio server doesn't use that OAuth file.

The fleet config is in `~/.local/share/firstmate/config` by default. Check `pi-account` for the worker profile, not just the captain's launcher. The private `assets/firstmate/guidance.md` feeds the profile's `AGENTS.md` and the fleet brief/prompt includes.
