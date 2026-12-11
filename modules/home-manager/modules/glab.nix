{
  lib,
  config,
  pkgs,
  ...
}: let
  theme = pkgs.fetchFromGitHub {
    owner = "sageveil";
    repo = "glamour";
    rev = "0.2.5";
    sha256 = "sha256-hOrMnf8A3JP8l9Emnvn8FQswLekeVC012by3P3XZztc=";
  };
in {
  options.configNix.glab.enable = lib.mkOption {
    type = lib.types.bool;
    default = true;
    description = "Enable GLab configuration.";
  };

  config = lib.mkIf config.configNix.glab.enable {
    home.sessionVariables.GLAB_GLAMOUR_STYLE = "${theme}/sageveil.json";
  };
}
