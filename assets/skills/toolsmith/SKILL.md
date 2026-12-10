---
name: toolsmith
description: "Diagnose and change developer tooling and declarative configuration: Nix flakes, nix-darwin, NixOS, Home Manager, Pi and Firstmate agent setup, MCP servers, shell, tmux, Neovim and CLI tools. Use when asking why a setting, tool, skill, or MCP server isn't active, where configuration is declared, or how to change it safely."
---

# Toolsmith

1. **Identify the target.** Record `hostname`, `uname -sm`, `id -un`, `pwd`, the tool version, and on macOS `scutil --get LocalHostName` (the value nix-darwin uses to select an implicit output). Match that to an actual flake output. For Pi, record the launcher, agent directory, and project directory; don't assume Firstmate uses the default profile.
2. **Declared.** Name the owner at file:line and evaluate the exact option, not just its default. On the work Mac, compare the pinned base input with a local override before judging shared edits.
   Use the `nixos` MCP server through codemode to look up NixOS, Home Manager, and nix-darwin options; verify the value against the project's pinned inputs. It may omit defaults and doesn't index attributes of internal options (e.g. `ids.gids.nixbld`); for those, `nix eval` the option at the pinned input.
3. **Built.** Inspect the candidate closure or generated Home Manager file without activating. Label a derivation or dry-run result **evaluated, not built**. A package version diff alone doesn't prove a generated file changed.
4. **Active.** Resolve the live executable and config symlinks, then query the running tool. A live symlink proves what is on disk, not what an existing process has loaded.
5. Find the first mismatch. Fix its narrowest owner: shared module, machine profile or private work flake. Follow `~/dotfiles/config.nix/AGENTS.md` for placement. Validate with the smallest check that exercises the change: eval, build, then an isolated run if runtime behavior matters.

| Layer | Evidence to report |
| --- | --- |
| Declared | Owning file:line, flake/output and evaluated value |
| Built | Candidate artifact and contents, or exactly what was only evaluated |
| Active | Host/profile and observed file or runtime state |

Finish with the smallest fix and **Activation needed: yes/no**. If yes, give the user the exact command with an explicit output, running from the correct checkout. Distinguish a system switch from a tool reload or new session.

Do not run `darwin-rebuild switch`, `nixos-rebuild switch`, `home-manager switch`, `nix flake update` for shared inputs, service restarts or deploys without explicit approval. Eval, build and build dry runs are fine; don't treat a dry-run flag as permission to run an activation command. In `pi-toolsmith` the roles extension asks the user before these run. Agent shell commands have no terminal, so `sudo` can only authenticate with Touch ID; if it asks for a password, give the user the exact command to run in their terminal.

- [Topology and ownership](references/topology.md)
- [Declared, built and active checks](references/recipes.md)
- [Known failure signatures](references/failures.md)
