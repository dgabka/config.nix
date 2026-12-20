{
  lib,
  pkgs,
  config,
  rex,
  ...
}: {
  imports = [
    ./base.nix
    rex.homeManagerModules.default
    ../modules/codex.nix
    ../modules/gpg.nix
    ../modules/k9s.nix
    ../modules/pi.nix
    ../modules/tiling.nix
  ];

  sops.age.keyFile = "${config.home.homeDirectory}/.config/sops/age/keys.txt";
  sops.defaultSopsFile = ../../../secrets/hyperion.yaml;
  sops.secrets = {
    git_email_include = {};
  };
  programs.git.includes = [{path = config.sops.secrets.git_email_include.path;}];

  # Personal Rex server; clients connect over SSH.
  services.rex.enable = true;
  # ~/.ssh/config isn't managed by Home Manager here.
  programs.rex.sshGuard = false;

  programs.zsh.initContent = lib.mkAfter ''
    # Rex has no SSH markers, so Pi needs an explicit client-clipboard route.
    if [ -n "''${REX_BLOCK:-}" ]; then
      export PI_CLIPBOARD_OSC52=1
    fi
  '';

  dconf.settings."org/gnome/desktop/peripherals/keyboard" = {
    delay = lib.hm.gvariant.mkUint32 180;
    repeat-interval = lib.hm.gvariant.mkUint32 20;
  };

  home.packages = with pkgs; [
    rename
    gh
    pass
    kubectl
    kubectx
    obsidian
  ];
}
