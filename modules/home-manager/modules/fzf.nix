{
  pkgs,
  lib,
  options,
  ...
}: let
  theme = pkgs.fetchFromGitHub {
    owner = "sageveil";
    repo = "fzf";
    rev = "0.2.5";
    sha256 = "sha256-lvaRgtC/A0KX+B5rqMiPO5nT7i+wifuZha5ez1UQWWo=";
  };
  changeDirWidget = {
    command = "fd --type d --hidden";
    options = [
      "--height 50%"
      "--preview 'tree -C {} | head -200'"
      "--border=none"
      "--preview-window 'border-none'"
      "--no-separator"
      "--no-scrollbar"
    ];
  };
  fileWidget = {
    command = "fd --type f --hidden";
    options = [
      "--walker-skip .git,node_modules"
      "--preview 'bat -n --color=always {}'"
      "--preview-window 'border-none'"
      "--border=none"
      "--no-separator"
      "--no-scrollbar"
    ];
  };
  widgets =
    if options.programs.fzf ? changeDirWidget
    then {inherit changeDirWidget fileWidget;}
    else {
      changeDirWidgetCommand = changeDirWidget.command;
      changeDirWidgetOptions = changeDirWidget.options;
      fileWidgetCommand = fileWidget.command;
      fileWidgetOptions = fileWidget.options;
    };
in {
  programs.fzf =
    {
      enable = lib.mkDefault true;
      enableBashIntegration = true;
      enableZshIntegration = true;
      defaultCommand = "fd --type f --hidden";
      defaultOptions = [
        "--border=none"
        "--preview-window 'border-none'"
      ];
      tmux.enableShellIntegration = true;
      colors = import "${theme}/sageveil.nix";
    }
    // widgets;
}
