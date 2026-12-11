{lib, ...}: {
  programs.direnv = {
    enable = lib.mkDefault true;
    nix-direnv.enable = lib.mkDefault true;
    enableZshIntegration = lib.mkDefault true;
    # Log only "direnv: loading <path>"; errors are never filtered.
    config.global.log_filter = "^loading";
  };
}
