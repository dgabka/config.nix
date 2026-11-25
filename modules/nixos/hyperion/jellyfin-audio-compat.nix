{pkgs, ...}: {
  systemd.services.jellyfin-audio-compat = {
    description = "Audit and add Jellyfin-compatible movie audio";
    path = [pkgs.ffmpeg];
    unitConfig.RequiresMountsFor = "/mnt/Seagate";
    serviceConfig = {
      Type = "oneshot";
      User = "dgabka";
      Nice = 10;
      StateDirectory = "jellyfin-audio-compat";
      StateDirectoryMode = "0700";
      ExecStart = "${pkgs.util-linux}/bin/flock -n %S/jellyfin-audio-compat/lock ${pkgs.python3}/bin/python3 -u ${../../../assets/scripts/jellyfin-audio-compat.py} --auto --report %S/jellyfin-audio-compat/report.json";
    };
  };

  systemd.timers.jellyfin-audio-compat = {
    description = "Nightly Jellyfin movie audio compatibility check";
    wantedBy = ["timers.target"];
    timerConfig = {
      OnCalendar = "*-*-* 03:30:00";
      Persistent = true;
    };
  };
}
