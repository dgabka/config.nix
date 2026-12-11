{
  pkgs,
  lib,
  ...
}: let
  theme = pkgs.fetchFromGitHub {
    owner = "sageveil";
    repo = "starship";
    rev = "0.2.6";
    sha256 = "sha256-hu1vWrpqWvwn+cCiioyXlApOqJmvyLDL/ma2iVfnDtE=";
  };
in {
  programs.starship = {
    enable = lib.mkDefault true;
    enableZshIntegration = true;
    enableBashIntegration = false;
    settings = builtins.fromTOML (builtins.readFile "${theme}/sageveil.toml");
  };
}
