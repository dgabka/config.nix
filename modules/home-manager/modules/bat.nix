{
  pkgs,
  lib,
  ...
}: {
  programs.bat = {
    enable = lib.mkDefault true;
    config = {
      theme = "sageveil";
    };
    themes = {
      sageveil = {
        src = pkgs.fetchFromGitHub {
          owner = "sageveil";
          repo = "text-mate";
          rev = "0.2.5";
          sha256 = "sha256-JRiJUXTtkYB5IrYvjuGuzBQY9+ZXH+eSAYyK1PdpyTQ=";
        };
        file = "sageveil.tmTheme";
      };
    };
  };
}
