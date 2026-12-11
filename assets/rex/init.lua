rex.bind("alt+shift+left", "pane.resize", { amount = 5, direction = "left" })
rex.bind("alt+shift+right", "pane.resize", { amount = 5, direction = "right" })
rex.bind("alt+shift+up", "pane.resize", { amount = 3, direction = "up" })
rex.bind("alt+shift+down", "pane.resize", { amount = 3, direction = "down" })
rex.bind("shift+left", "client.tab.previous")
rex.bind("shift+right", "client.tab.next")
rex.bind("cmd+c", "pane.copy")
rex.bind("cmd+v", "pane.paste")

-- Ctrl+h/j/k/l move between panes. When Neovim or a nested tmux is in the
-- foreground, the key goes to it instead; it moves within its own splits and
-- hands off to Rex at its edge (rex-nav.nvim, vim-tmux-navigator).
local terminal = "com.superlogical.terminal"
local navigates_itself = { nvim = true, vim = true, view = true, tmux = true }

for key, direction in pairs({ h = "left", j = "down", k = "up", l = "right" }) do
  rex.bind("ctrl+" .. key, function(ctx)
    local process = ctx.block_id and rex.block.call(terminal, "process", { block_id = ctx.block_id })
    local foreground = process and process.foreground
    if foreground and navigates_itself[foreground.name] then
      return false
    end
    rex.session.focus_direction({ direction = direction })
    return true
  end)
end
