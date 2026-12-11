{
  config,
  pkgs,
  lib,
  ...
}: let
  isLinux = pkgs.stdenv.hostPlatform.isLinux;
  ghosttyTheme = pkgs.fetchFromGitHub {
    owner = "sageveil";
    repo = "ghostty";
    rev = "0.2.5";
    sha256 = "sha256-llIdoYK1CvvgSrVhzQ2MMQ8NbjVxuiaJSbfTFshbTC4=";
  };
in {
  options.configNix.ghostty.enable = lib.mkOption {
    type = lib.types.bool;
    default = true;
    description = "Enable Ghostty configuration.";
  };

  config = lib.mkIf config.configNix.ghostty.enable {
    programs.ghostty.enable = lib.mkIf isLinux (lib.mkDefault true);

    xdg.configFile."ghostty/config".text = ''
      config-file = ${ghosttyTheme}/sageveil
      window-decoration = none
      font-size = 14
      cursor-style = block
      cursor-style-blink = true
      shell-integration-features = no-cursor
      keybind = clear
      macos-option-as-alt = left
      keybind = super+equal=increase_font_size:1
      keybind = super++=increase_font_size:1
      keybind = super+-=decrease_font_size:1
      keybind = super+c=copy_to_clipboard
      keybind = super+q=quit
      keybind = super+v=paste_from_clipboard
    '';
  };
}
