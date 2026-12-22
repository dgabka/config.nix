{
  config,
  lib,
  llm-agents,
  pkgs,
  ...
}: let
  piAssets = ../../../assets/pi;
  frontendAgent = piAssets + "/agents/frontend-engineer.md";
  reviewerAgent = piAssets + "/agents/clean-reviewer.md";
  appsecAgent = piAssets + "/agents/appsec-engineer.md";
  toolsmithAgent = piAssets + "/agents/toolsmith.md";
  editorAgent = piAssets + "/agents/editor.md";
  # mcp-nixos doesn't evaluate everywhere (on x86_64-darwin it pulls a broken arrow-cpp); drop the server there.
  mcpNixos = pkgs.stdenv.hostPlatform.isDarwin && (builtins.tryEval pkgs.mcp-nixos.drvPath).success;
  mcpConfig = builtins.fromJSON (builtins.readFile (piAssets + "/mcp.json"));
  impeccableSrc = pkgs.fetchFromGitHub {
    owner = "pbakaus";
    repo = "impeccable";
    rev = "06588f921cfe1dd0d4744976a8ca71edb2955237";
    hash = "sha256-N/S5rczMKQW+Mi3Man484i+qLnWtZNUpvOXntLWvQJU=";
  };
  impeccable = pkgs.runCommand "pi-impeccable" {} ''
    mkdir -p "$out"
    cp -R ${impeccableSrc}/.pi/skills/impeccable/. "$out/"
    cp ${impeccableSrc}/{LICENSE,NOTICE.md} "$out/"
  '';
  storybookSkillsSrc = pkgs.fetchFromGitHub {
    owner = "storybookjs";
    repo = "skills";
    rev = "2984d7950bfdb09e25b3a1389092d76b696d2511";
    hash = "sha256-+y21Sm3L3hEEUa2bYdUiYMc0gxzI+Ldv1knBApIYj+A=";
  };
  # Take the workflow skills, not the plugin wrappers or app install/upgrade skills.
  storybookSkills = pkgs.runCommand "pi-storybook-skills" {} ''
    mkdir -p "$out"
    cp -R ${storybookSkillsSrc}/skills/{component-docs,test-stories,ui-review,write-stories} "$out/"
  '';
in {
  options.configNix.pi.enable = lib.mkOption {
    type = lib.types.bool;
    default = true;
    description = "Enable Pi configuration.";
  };

  options.configNix.pi.extraPackages = lib.mkOption {
    type = lib.types.listOf lib.types.str;
    default = [];
    description = "Additional Pi packages.";
  };

  options.configNix.pi.extraAgentGuidance = lib.mkOption {
    type = lib.types.lines;
    default = "";
    description = "Additional global Pi agent guidance.";
  };

  options.configNix.pi.reviewModel = lib.mkOption {
    type = lib.types.nullOr lib.types.str;
    default = null;
    example = "github-copilot/claude-opus-5.5";
    description = "Model for pi-review and the clean-reviewer and editor subagents; use a different model family from the one that writes the code or text.";
  };

  config = lib.mkIf config.configNix.pi.enable {
    home.packages =
      [
        (pkgs.writeShellScriptBin "pi-frontend" ''
          export PI_ROLE=frontend-engineer IMPECCABLE_NO_TELEMETRY=1 IMPECCABLE_OFFLINE=1
          exec pi --append-system-prompt ${frontendAgent} --skill ${impeccable} --skill ${storybookSkills} "$@"
        '')
        (pkgs.writeShellScriptBin "pi-review" ''
          export PI_ROLE=clean-reviewer
          exec pi --append-system-prompt ${reviewerAgent} ${lib.optionalString (config.configNix.pi.reviewModel != null) "--model ${config.configNix.pi.reviewModel} "}--thinking high --tools read,bash,grep,find,ls --no-mcp "$@"
        '')
        (pkgs.writeShellScriptBin "pi-appsec" ''
          export PI_ROLE=appsec-engineer
          exec pi --append-system-prompt ${appsecAgent} --thinking high "$@"
        '')
        (pkgs.writeShellScriptBin "pi-toolsmith" ''
          export PI_ROLE=toolsmith
          exec pi --append-system-prompt ${toolsmithAgent} "$@"
        '')
      ]
      ++ lib.optionals mcpNixos [pkgs.mcp-nixos]
      ++ lib.optionals (pkgs.stdenv.hostPlatform.system != "x86_64-darwin") [
        llm-agents.packages.${pkgs.stdenv.hostPlatform.system}.pi
      ];

    home.file = {
      ".pi/agent/agents/frontend-engineer.md".source = frontendAgent;
      ".pi/agent/agents/clean-reviewer.md".source = reviewerAgent;
      ".pi/agent/agents/appsec-engineer.md".source = appsecAgent;
      ".pi/agent/agents/toolsmith.md".source = toolsmithAgent;
      ".pi/agent/agents/editor.md".source = editorAgent;
      ".pi/agent/role-skills/impeccable".source = impeccable;
      ".pi/agent/extensions/roles".source = piAssets + "/extensions/roles";
      # Figma sign-in and chrome-devtools need a desktop; servers keep their own file.
      ".pi/agent/mcp.json" = lib.mkIf pkgs.stdenv.hostPlatform.isDarwin {
        text =
          builtins.toJSON (mcpConfig
            // lib.optionalAttrs (!mcpNixos) {mcpServers = builtins.removeAttrs mcpConfig.mcpServers ["nixos"];});
      };
      ".pi/agent/role-skills/figma-design-to-code/SKILL.md".source = pkgs.fetchurl {
        url = "https://raw.githubusercontent.com/figma/mcp-server-guide/ab3170b44cc3a5b1c7a721bc3166537c48ca89e1/skills/figma-design-to-code/SKILL.md";
        hash = "sha256-fHXieBJvPl4asUKMfi1cYAhLNDBKuawtV5D+iF68kbk=";
      };
      ".pi/agent/subagent-models.json" = lib.mkIf (config.configNix.pi.reviewModel != null) {
        text = builtins.toJSON {
          clean-reviewer = config.configNix.pi.reviewModel;
          editor = config.configNix.pi.reviewModel;
        };
      };
      ".pi/agent/prompts/grill-me.md".source = piAssets + "/prompts/grill-me.md";
      ".pi/agent/prompts/continue-work.md".source = piAssets + "/prompts/continue-work.md";
      ".pi/agent/skills/grilling/SKILL.md".source = pkgs.fetchurl {
        url = "https://raw.githubusercontent.com/mattpocock/skills/1fffdf0c54d934d4cde43044cdf7477ec5284dfd/skills/productivity/grilling/SKILL.md";
        hash = "sha256-8FlvawG/FYV6LyN/EkPLcOOGY9a/RPE5Vcg/sCY8pbs=";
      };
    };

    home.activation.installPi = lib.mkIf (pkgs.stdenv.hostPlatform.system == "x86_64-darwin") (
      lib.hm.dag.entryAfter ["writeBoundary"] ''
        export PNPM_HOME="${config.xdg.dataHome}/pnpm"
        export PATH="${pkgs.git}/bin:${pkgs.nodejs}/bin:$PNPM_HOME/bin:$PATH"
        $DRY_RUN_CMD ${pkgs.pnpm_12}/bin/pnpm add --global --ignore-scripts @earendil-works/pi-coding-agent
        $DRY_RUN_CMD pi update git:github.com/dgabka/pi-interactive-subagents
      ''
    );

    home.file.".pi/agent/AGENTS.md".text = ''
      # Global agent guidance

      - Personal repositories live in `~/repos`; configuration repositories include `~/dotfiles/config.nix` and `~/dotfiles/config.nvim`.
      - Use `$OBSIDIAN_VAULT` for requested durable notes or memory; do not hard-code its path.
      - `personal` (`Dawids-MacBook-Pro`) is the primary Intel MacBook Pro workstation. `hyperion` is the NixOS homelab server and runs the Kubernetes cluster. Check `hostname` before host-specific or disruptive work.
      - Do not apply system configuration, deploy, or restart services without explicit approval. Never commit or expose secrets.
      - Treat the current ask as the scope, not the eventual goal. If asked to inspect, plan, or review, return that deliverable without making changes. For implementation, check facts and proceed on reversible choices; ask only when the answer changes the deliverable, authority, or a costly decision.
      - When static checks cannot prove the requested behavior, run the smallest check that can. If you cannot, say what remains unverified.
      ${config.configNix.pi.extraAgentGuidance}
      ## Notes and documents

      - Write notes and docs for their reader, not from the session: don't transcribe the conversation, your process, or check results. Keep work status in chat; use plans or logs only when requested.
      - Before writing to `$OBSIDIAN_VAULT`, load `note-taker`. Before writing documentation other people read (README, `docs/`, Confluence, proposals), load `docs-writer`.
    '';

    home.file.".pi/agent/keybindings.json".text = builtins.toJSON {
      "tui.altScreen.lineUp" = "ctrl+y";
      "tui.altScreen.lineDown" = "ctrl+e";
      "tui.altScreen.halfPageUp" = "ctrl+u";
      "tui.altScreen.halfPageDown" = "ctrl+d";
      "tui.altScreen.pageUp" = "ctrl+b";
      "tui.altScreen.pageDown" = "ctrl+f";
    };

    home.file.".pi/agent/sageveil.json".text = builtins.toJSON {
      vim = true;
      fuzzyFiles = true;
      statusline = {
        icon = true;
        vimMode = true;
        directory = true;
        sessionName = true;
        gitBranch = true;
        gitStatus = true;
        context = true;
        model = true;
        usage = true;
        extensionStatuses = false;
      };
    };

    home.file.".pi/agent/settings.json" = {
      force = true;
      text = builtins.toJSON {
        theme = "sageveil";
        defaultProvider = "openai-codex";
        defaultModel = "gpt-6.1-terra";
        defaultThinkingLevel = "medium";
        packages =
          [
            "npm:@sageveil/pi"
            {
              source = "git:github.com/DietrichGebert/ponytail";
              extensions = [];
              skills = ["skills/ponytail/SKILL.md"];
            }
            "npm:@narumitw/pi-usage"
            "npm:pi-web-access"
          ]
          ++ config.configNix.pi.extraPackages;
      };
    };
  };
}
