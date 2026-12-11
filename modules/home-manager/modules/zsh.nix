{
  config,
  lib,
  pkgs,
  ...
}: {
  programs.zsh = {
    enable = lib.mkDefault true;
    autosuggestion.enable = true;
    autosuggestion.highlight = "fg=blue";
    autosuggestion.strategy = ["history" "completion"];
    enableCompletion = true;
    completionInit = ''
      autoload -Uz compinit
      compinit -C -d "''${ZDOTDIR:-$HOME}/.zcompdump"
    '';
    syntaxHighlighting.enable = true;
    defaultKeymap = "viins";
    dotDir = "${config.xdg.configHome}/zsh";
    history.ignorePatterns = ["rm *"];
    history.ignoreAllDups = true;
    historySubstringSearch = {
      enable = true;
      searchDownKey = "^N";
      searchUpKey = "^P";
    };
    shellAliases = {
      ls = "ls --color=auto";
      la = "ls -Alh --color=auto";
      g = "git";
      gc = "git commit";
      gca = "git commit --amend";
      gcan = "git commit --amend --no-edit";
      gcann = "git commit --amend --no-edit --no-verify";
      gs = "git status";
      gco = "git checkout";
      gcob = "git checkout -b";
      glog = "git log --graph --abbrev-commit --decorate --format=format:'%C(bold blue)%h%C(reset) - %C(bold green)(%ar)%C(reset) %C(white)%s%C(reset) %C(dim white)- %an%C(reset)%C(auto)%d%C(reset)'";
      gloga = "git log --graph --abbrev-commit --decorate --format=format:'%C(bold blue)%h%C(reset) - %C(bold green)(%ar)%C(reset) %C(white)%s%C(reset) %C(dim white)- %an%C(reset)%C(auto)%d%C(reset)' --all";
      grb = "git rebase";
      grbc = "git rebase --continue";
      grba = "git rebase --abort";
      gap = "git add -p";

      j = "just";
      n = "nvim";

      dc = "docker compose";
      dcu = "docker compose up -d";
      dcub = "docker compose up -d --build";
      dcd = "docker compose down";

      devshell = "nix develop \"github:dgabka/config.nix\" -c $SHELL";
      rust-sh = "nix develop \"github:dgabka/config.nix#rust\" -c $SHELL";
      node22 = "nix develop \"github:dgabka/config.nix#node22\" -c $SHELL";
      node24 = "nix develop \"github:dgabka/config.nix#node24\" -c $SHELL";
      node26 = "nix develop \"github:dgabka/config.nix#node26\" -c $SHELL";
      java8 = "nix develop \"github:dgabka/config.nix#java8\" -c $SHELL";
      java11 = "nix develop \"github:dgabka/config.nix#java11\" -c $SHELL";
      java17 = "nix develop \"github:dgabka/config.nix#java17\" -c $SHELL";
      java21 = "nix develop \"github:dgabka/config.nix#java21\" -c $SHELL";
      java25 = "nix develop \"github:dgabka/config.nix#java25\" -c $SHELL";
    };
    initContent = lib.mkAfter ''
      ${builtins.readFile ../../../assets/zsh/content.zsh}
      source ${pkgs.pnpm_12}/share/zsh/site-functions/_pnpm

      # Nix resets PATH at shell startup; put the Rex terminal's own CLI back in front.
      if [ -n "''${REX_BIN_DIR:-}" ]; then
        export PATH="$REX_BIN_DIR:$PATH"
      fi
    '';
  };
}
