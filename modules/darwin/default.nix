{pkgs, ...}: {
  nix.settings = {
    experimental-features = "nix-command flakes";
    max-jobs = 1;
    cores = 0;
  };
  programs.zsh = {
    enable = true;
    enableBashCompletion = false;
    enableGlobalCompInit = false;
    promptInit = "";
  };
  nix-homebrew.enableZshIntegration = false;
  environment.shells = [pkgs.zsh];
  environment.systemPackages = with pkgs; [coreutils];
  # completion for system packages?
  environment.pathsToLink = ["/share/zsh"];

  fonts.packages = [pkgs.nerd-fonts.jetbrains-mono];
  users.users.dgabka.home = "/Users/dgabka";
  users.users.dgabka.shell = pkgs.zsh;

  security.pam.services.sudo_local.touchIdAuth = true;
  # Lets Touch ID sudo work inside tmux, including agents' shell commands that have no terminal for a password.
  security.pam.services.sudo_local.reattach = true;
  system.defaults.NSGlobalDomain.InitialKeyRepeat = 14;
  system.defaults.NSGlobalDomain.KeyRepeat = 1;
  system.defaults.NSGlobalDomain.AppleShowAllExtensions = true;
  system.defaults.NSGlobalDomain.AppleShowAllFiles = true;
  system.defaults.CustomUserPreferences."com.apple.HIToolbox".AppleDictationAutoEnable = 1;
  system.defaults.finder.FXDefaultSearchScope = "SCcf";
  system.defaults.finder.ShowPathbar = true;
  system.defaults.finder.ShowStatusBar = true;
  system.primaryUser = "dgabka";
  system.startup.chime = false;
  system.stateVersion = 4;
}
