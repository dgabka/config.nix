{...}: let
  resticSecret = {
    group = "wheel";
    mode = "0440";
  };
in {
  sops.age.keyFile = "/home/dgabka/.config/sops/age/keys.txt";
  sops.defaultSopsFile = ../../../secrets/hyperion.yaml;

  sops.secrets.restic_repository = resticSecret;
  sops.secrets.restic_password = resticSecret;
  sops.secrets.restic_s3_env = resticSecret;
  sops.secrets.kuma_push_token = {};
  sops.secrets.rex_iphone_authorized_key = {
    path = "/run/secrets/ssh-authorized-keys/dgabka";
    mode = "0444";
  };

  services.openssh.authorizedKeysFiles = ["/run/secrets/ssh-authorized-keys/%u"];
}
