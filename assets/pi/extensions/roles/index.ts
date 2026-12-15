import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { decide, isRole, runsPlaywright } from "./policy.ts";

const uiPath = /\.(?:tsx|jsx|css|scss|sass|less|html|vue|svelte)$/i;
const chromeCheck = /^mcp__chrome_devtools__(?:take_screenshot|take_snapshot|lighthouse_audit)$/;
const reminder = "You changed UI files but did not verify them in a browser. Run the frontend skill's verification loop, or state why it isn't possible.";

export default function (pi: ExtensionAPI) {
  // A spawn's agent name is more specific than a launcher's role.
  const role = process.env.PI_SUBAGENT_AGENT ?? process.env.PI_ROLE;
  if (!isRole(role)) return;

  pi.on("tool_call", async (event, ctx) => {
    if (event.toolName !== "bash" || typeof event.input.command !== "string") return;
    const { command } = event.input;
    const decision = decide(role, command);
    if (decision.action === "allow") return;
    const hint = decision.hint ? ` ${decision.hint}` : "";
    if (decision.action === "block") return { block: true, reason: `${decision.reason}${hint}` };
    if (!ctx.hasUI || process.env.PI_SUBAGENT_AUTO_EXIT === "1") {
      return { block: true, reason: `${decision.reason} Cannot ask for approval in this session. Stop and give the user this exact command:\n${command}${hint}` };
    }
    if (await ctx.ui.confirm(decision.reason, command)) return;
    return { block: true, reason: "The user declined to run the command." };
  });

  if (role !== "frontend-engineer") return;

  const storybookUrl = (process.env.PI_STORYBOOK_MCP_URL ?? "http://localhost:6006/mcp").trim();
  if (storybookUrl) {
    pi.registerMcpServer("storybook", {
      url: storybookUrl,
      exposure: "codemode",
      description: "Look up components, preview stories, and run story tests in the project's Storybook.",
    });
  }

  let edited = false;
  let verified = false;
  let nudged = false;

  pi.on("message_start", ({ message }) => {
    if (message.role === "user") edited = verified = nudged = false;
  });
  pi.on("tool_result", (event) => {
    if (event.isError) return;
    const { toolName, input } = event;
    if ((toolName === "edit" || toolName === "write") && typeof input.path === "string" && uiPath.test(input.path)) {
      edited = true;
      verified = false;
    }
    // Codemode's actual tool calls come through this hook, including dynamically looked-up tools.
    if (chromeCheck.test(toolName) || (toolName === "bash" && typeof input.command === "string" && runsPlaywright(input.command))) {
      verified = true;
    }
  });
  pi.on("agent_before_settle", (event) => {
    if (!edited || verified || nudged) return;
    nudged = true;
    return {
      entries: [...event.entries, { type: "custom_message", customType: "roles-frontend-verification", content: reminder, display: false }],
      continue: true,
    };
  });
}
