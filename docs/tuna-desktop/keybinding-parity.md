---
sidebar_position: 37
title: "Keyboard shortcut parity with GNOME 51 and Dakota"
---

Every keyboard shortcut a GNOME 51 user on Dakota (Bluefin) expects, and
what Tuna Desktop does with it. The reference is GNOME 51.1's own session
(gnome-shell 51.1, mutter 51.1, gsettings-desktop-schemas 51.0), dumped
key by key into
[`crates/shell-common/src/testdata/gnome51-keybinding-defaults.txt`](https://github.com/tuna-os/tuna-desktop/blob/main/crates/shell-common/src/testdata/gnome51-keybinding-defaults.txt),
plus Dakota's overrides: `zz0-bluefin-modifications.gschema.override`
(projectbluefin/common) and the dconf keyfiles in
`/etc/dconf/db/distro.d/` (`02-bluefin-keybindings`,
`06-dakota-keybindings`, `06-bluefin-tilingshell`, and from tuna-os/ohio
`files/dconf/`).

`cargo:every_gnome_51_keybinding_is_grabbed_with_gnome_51s_defaults`
keeps this honest: every accelerator key in GNOME 51's window-manager,
Mutter and Shell schemas must be grabbed by the shell with exactly GNOME
51.1's defaults, or be listed as handled elsewhere with a reason.

## Summary

| Disposition | Keys |
|---|---|
| Grabbed by the shell, behaves as in GNOME | 91 |
| Grabbed when the user binds them (GNOME ships them unbound) | 24 |
| Grabbed and consumed, doing nothing, as GNOME 51 does (`switch-`/`move-to-workspace-up`/`down` in a one-row layout, that is, outside scroll mode; `cycle-panels` without X11 docks) | 6 |
| gnome-settings-daemon's media keys, grabbed through Tuna's `org.gnome.Shell.GrabAccelerators` | 94 |
| The compositor's own, below every grab, fixed to GNOME's default (`restore-shortcuts`, `cancel-input-capture`, `switch-to-session-1`..`12`) | 14 |
| Deliberately unsupported (`panel-main-menu`, `set-spew-mark`; see [Legacy and debug keys](#legacy-and-debug-keys)) | 2 |

Every key reads its value live from GSettings when the schema is
installed and falls back to GNOME 51's default when it is not. On Ohio
before tuna-os/ohio#41, GNOME Shell's and Mutter's schemas were not in
the image, so `org.gnome.shell.keybindings`, `org.gnome.mutter.keybindings`
and `org.gnome.mutter edge-tiling` always took GNOME's defaults (a user's
change in dconf was ignored) and GNOME Settings > Keyboard > View and
Customize Shortcuts listed none of them.

## Dakota's custom shortcuts

gnome-settings-daemon runs these in every Tuna session: it grabs each
binding through the shell and runs the command when it fires
(proof:G-GSD-CUSTOM drives Ctrl+Alt+T with real keys). A shortcut added,
edited, reset or removed as GNOME Settings writes it takes effect at once
(proof:G-GSD-CUSTOM-SETTINGS). A chord another custom shortcut or the shell
already holds stays with its holder until Settings' Replace unbinds it
(proof:G-GSD-CUSTOM-CONFLICT). Custom shortcuts do not run on the lock
screen (proof:G-GSD-CUSTOM-LOCK) or without gsd-media-keys, and a new
gsd-media-keys runs every saved one (proof:G-GSD-CUSTOM-RESTART).
The window of stock GNOME Settings 51 adds, edits, replaces and removes
them with real keys, also across a desktop restart, in a nested packaged
session (proof:V-STOCK-CUSTOM-SHORTCUTS). Its chord capture inhibits the
shell's shortcuts without a prompt, as in GNOME Shell. Settings 51.0 has no
Reset for a custom shortcut; the reset above is a plain GSettings one.

| Binding | Command | Source |
|---|---|---|
| `<Control><Alt>t` | `/usr/bin/xdg-terminal-exec` (Terminal) | `06-dakota-keybindings` over `02-bluefin-keybindings` |
| `<Control><Alt>Return` | `/usr/bin/xdg-terminal-exec` (Terminal Alt) | same |
| `<Control><Shift>Escape` | `flatpak run io.missioncenter.MissionCenter` | `02-bluefin-keybindings` |
| `<Control><Alt>BackSpace` | `goose-desktop` | `02-bluefin-keybindings` |
| `<Super>e` | `nautilus --new-window` | `02-bluefin-keybindings` |
| `<Super><Shift>Return` | `goose-desktop` | `02-bluefin-keybindings` |

Bluefin's custom command menu (`04-bluefin-custom-command-menu`) has no
keyboard shortcut; its port is the Custom Command Menu extension port
(#1506).

## Tuna Desktop's own shortcuts

Not in GNOME 51, so none of them takes a key GNOME or Dakota binds.
Scroll mode's, except `<Super><Shift>t` and `<Super>Return`, are the
defaults of `org.tuna.shell.strip.keybindings` (proof:G-SCROLL-KEYBINDINGS).

| Binding | Action | Evidence |
|---|---|---|
| `<Super><Shift>t` | Floating ⇄ scroll (strip) mode for the whole session | proof:G-SCROLL |
| `<Super>r`, `<Super><Alt>r` (+ Shift: heights) | Scroll mode only: next/previous width preset | proof:G-SCROLL |
| `<Super>=`, `<Super>-` (+ Shift: heights), `<Super>Home`/`End`, `<Super>i`/`o`, `<Super>,`/`.`, `<Super>[`/`]`, `<Super><Shift>f`, `<Super>BackSpace` | Scroll mode only: PaperWM's chords ([niri-parity.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/niri-parity.md)); they win over GNOME's binding where it has one | tests/windows.rs |
| `<Super><Shift>Page_Down`/`Page_Up` | Scroll mode only: move the workspace down or up (niri); it wins over GNOME's window move | proof:G-SCROLL-WORKSPACES |
| `<Super><Ctrl>Home`/`End` | Scroll mode only: move the column to the first or last place | proof:G-SCROLL-COLUMNS |
| `<Super>Return` | Scroll mode only: open another window of the focused app | proof:G-SCROLL-NEW-WINDOW |
| `<Super>f`, `<Super>c` | Scroll mode only: full width and back, center the column | proof:G-SCROLL-FULL-CENTER |
| `<Super><Ctrl>f`, `<Super><Ctrl>c` | Scroll mode only: expand the column to the available width, center the whole columns in view | proof:G-SCROLL-SIZES |
| `<Super><Ctrl><Shift>r` (+ Alt: backwards), `<Super><Ctrl>r` | Scroll mode only: next height preset, automatic height | proof:G-SCROLL-SIZES |
| `<Super><Shift>[`, `<Super><Shift>]` | Scroll mode only: consume/expel windows between columns | proof:G-SCROLL-COLUMNS |
| `<Super>Left`/`Right`, `<Super><Shift>Left`/`Right`, `<Super><Ctrl>Left`/`Right` | Scroll mode only: focus columns, and move them with Shift or Ctrl (instead of tiling and `move-to-monitor`); with several monitors, see [Multiple monitors](https://github.com/tuna-os/tuna-desktop/blob/main/docs/niri-parity.md#multiple-monitors) | proof:G-SCROLL, cargo:super_ctrl_arrows_move_the_focused_column |
| `<Super>Up`/`Down` (+ Shift) | Scroll mode only, in a shared column: focus and move windows in it | proof:G-SCROLL-COLUMNS |
| `<Super><Ctrl>` + arrows (+ Shift: swap) | Mosaic only: focus the neighbouring window, or swap the focused window with it | proof:G-MOSAIC-KEYS |

## Extensions Tuna replaces

Tiling Shell and PaperWM clear GNOME's keys while they run and put them
back when disabled. Under Tuna Desktop they never run, so they never put
them back: on himachal (Utah → Ohio) Tiling Shell had left `maximize`,
`unmaximize`, `toggle-tiled-left`/`right` at `[]` and `edge-tiling` off,
the originals in `/org/gnome/shell/extensions/tilingshell/overridden-settings`.

At session start, before grabbing anything, the shell restores them once
(`crates/shell-common/src/extension_restore.rs`, which Runa Tuna runs too, checked by
`runa/requests`):

- Sources: Tiling Shell's `overridden-settings` (`{schema: {key:
  "gvariant"}}`); PaperWM's `restore-keybinds` (`{key: {bind, schema_id}}`)
  and `restore-edge-tiling`, `restore-attach-modal-dialogs`,
  `restore-workspaces-only-on-primary`.
- A key is restored only while it still holds the extension's value
  (`[]` or `false`). A key changed since is left alone.
- Every key decided on (restored or left alone) is recorded in
  `$XDG_STATE_HOME/tuna-desktop/restored-extension-settings` and never
  looked at again, so a key the user clears later stays cleared.
- Keys go through GSettings when the schema is installed, else straight
  into dconf (`dconf read`/`write` at the schema id's path): neither the
  extension's nor Mutter's schema needs to be installed. A key that cannot
  be read yet is not recorded and is tried again next session.
- It runs in the shell rather than an Ohio user unit: Tuna Desktop knows
  which extensions it replaces (see
  the extension port plan in [#1504](https://github.com/tuna-os/tuna-desktop/pull/1504), which maps Tiling Shell to
  Tuna's tiling and scroll mode), it runs on every distribution, and it
  runs before the keys are grabbed. Proof: G-EXT-RESTORE.

Dash to Dock's hot keys take `switch-to-application-N` over only while it
runs, without writing GNOME's keys, so it needs no restore.

## Window manager (`org.gnome.desktop.wm.keybindings`)

| Key | GNOME 51 default | Dakota | Tuna Desktop | Evidence |
|---|---|---|---|---|
| `activate-window-menu` | `<Alt>space` |  | Grabbed, GNOME behaviour | proof:G-WM-KEYS, cargo:gnome_51_defaults_without_the_schema |
| `always-on-top` | — |  | Grabbed, GNOME behaviour | proof:G-WM-KEYS-STACK, cargo:every_gnome_51_keybinding_is_grabbed_with_gnome_51s_defaults |
| `begin-move` | `<Alt>F7` |  | Grabbed, GNOME behaviour | cargo:gnome_51_defaults_without_the_schema |
| `begin-resize` | `<Alt>F8` |  | Grabbed, GNOME behaviour | cargo:gnome_51_defaults_without_the_schema |
| `close` | `<Alt>F4` |  | Grabbed, GNOME behaviour | cargo:gnome_51_defaults_without_the_schema |
| `cycle-group` | `<Alt>F6` |  | Grabbed, GNOME behaviour | proof:G-CYCLE-KEYS |
| `cycle-group-backward` | `<Shift><Alt>F6` |  | Grabbed, GNOME behaviour | proof:G-CYCLE-KEYS |
| `cycle-panels` | `<Control><Alt>Escape` |  | Grabbed, no-op as in GNOME | cargo:every_gnome_51_keybinding_is_grabbed_with_gnome_51s_defaults |
| `cycle-panels-backward` | `<Shift><Control><Alt>Escape` |  | Grabbed, no-op as in GNOME | cargo:every_gnome_51_keybinding_is_grabbed_with_gnome_51s_defaults |
| `cycle-windows` | `<Alt>Escape` |  | Grabbed, GNOME behaviour | proof:G-CYCLE-KEYS |
| `cycle-windows-backward` | `<Shift><Alt>Escape` |  | Grabbed, GNOME behaviour | proof:G-CYCLE-KEYS |
| `lower` | — |  | Grabbed, GNOME behaviour | proof:G-WM-KEYS-STACK, cargo:fullscreen_raise_and_lower_keys_follow_mutter |
| `maximize` | `<Super>Up` |  | Grabbed, GNOME behaviour | proof:G-WM-REBIND |
| `maximize-horizontally` | — |  | Grabbed, GNOME behaviour | proof:G-WM-KEYS-PLACE, cargo:partial_maximize_and_move_to_place_use_the_work_area |
| `maximize-vertically` | — |  | Grabbed, GNOME behaviour | proof:G-WM-KEYS-PLACE, cargo:partial_maximize_and_move_to_place_use_the_work_area |
| `minimize` | `<Super>h` |  | Grabbed, GNOME behaviour | cargo:gnome_51_defaults_without_the_schema |
| `move-to-center` | — |  | Grabbed, GNOME behaviour | proof:G-WM-KEYS-PLACE, cargo:partial_maximize_and_move_to_place_use_the_work_area |
| `move-to-corner-ne` | — |  | Grabbed, GNOME behaviour | proof:G-WM-KEYS-PLACE, cargo:partial_maximize_and_move_to_place_use_the_work_area |
| `move-to-corner-nw` | — |  | Grabbed, GNOME behaviour | proof:G-WM-KEYS-PLACE, cargo:partial_maximize_and_move_to_place_use_the_work_area |
| `move-to-corner-se` | — |  | Grabbed, GNOME behaviour | proof:G-WM-KEYS-PLACE, cargo:partial_maximize_and_move_to_place_use_the_work_area |
| `move-to-corner-sw` | — |  | Grabbed, GNOME behaviour | proof:G-WM-KEYS-PLACE, cargo:partial_maximize_and_move_to_place_use_the_work_area |
| `move-to-monitor-down` | `<Super><Shift>Down` |  | Grabbed, GNOME behaviour | proof:D-WM-KEYS-MONITOR-STACKED, cargo:move_to_monitor_follows_vertically_stacked_outputs |
| `move-to-monitor-left` | `<Super><Shift>Left` |  | Grabbed, GNOME behaviour | proof:D-WM-KEYS-MONITOR, cargo:move_to_monitor_follows_the_neighbouring_output |
| `move-to-monitor-right` | `<Super><Shift>Right` |  | Grabbed, GNOME behaviour | proof:D-WM-KEYS-MONITOR, cargo:move_to_monitor_follows_the_neighbouring_output |
| `move-to-monitor-up` | `<Super><Shift>Up` |  | Grabbed, GNOME behaviour | proof:D-WM-KEYS-MONITOR-STACKED, cargo:move_to_monitor_follows_vertically_stacked_outputs |
| `move-to-side-e` | — |  | Grabbed, GNOME behaviour | proof:G-WM-KEYS-PLACE, cargo:partial_maximize_and_move_to_place_use_the_work_area |
| `move-to-side-n` | — |  | Grabbed, GNOME behaviour | proof:G-WM-KEYS-PLACE, cargo:partial_maximize_and_move_to_place_use_the_work_area |
| `move-to-side-s` | — |  | Grabbed, GNOME behaviour | proof:G-WM-KEYS-PLACE, cargo:partial_maximize_and_move_to_place_use_the_work_area |
| `move-to-side-w` | — |  | Grabbed, GNOME behaviour | proof:G-WM-KEYS-PLACE, cargo:partial_maximize_and_move_to_place_use_the_work_area |
| `move-to-workspace-1` | `<Super><Shift>Home` |  | Grabbed, GNOME behaviour | cargo:gnome_51_defaults_without_the_schema, cargo:workspace_targets_resolve_like_mutter |
| `move-to-workspace-10` | — |  | Grabbed when bound, GNOME behaviour | proof:G-WM-KEYS-NUMBERED-ALL, cargo:numbered_workspaces_2_to_12_register_unbound_and_resolve_by_index |
| `move-to-workspace-11` | — |  | Grabbed when bound, GNOME behaviour | proof:G-WM-KEYS-NUMBERED-ALL, cargo:numbered_workspaces_2_to_12_register_unbound_and_resolve_by_index |
| `move-to-workspace-12` | — |  | Grabbed when bound, GNOME behaviour | proof:G-WM-KEYS-NUMBERED-ALL, cargo:numbered_workspaces_2_to_12_register_unbound_and_resolve_by_index |
| `move-to-workspace-2` | — |  | Grabbed when bound, GNOME behaviour | proof:G-WM-KEYS-NUMBERED, cargo:numbered_workspaces_2_to_12_register_unbound_and_resolve_by_index |
| `move-to-workspace-3` | — |  | Grabbed when bound, GNOME behaviour | proof:G-WM-KEYS-NUMBERED-ALL, proof:V-WM-KEYS, cargo:numbered_workspaces_2_to_12_register_unbound_and_resolve_by_index |
| `move-to-workspace-4` | — |  | Grabbed when bound, GNOME behaviour | proof:G-WM-KEYS-NUMBERED-ALL, cargo:numbered_workspaces_2_to_12_register_unbound_and_resolve_by_index |
| `move-to-workspace-5` | — |  | Grabbed when bound, GNOME behaviour | proof:G-WM-KEYS-NUMBERED-ALL, cargo:numbered_workspaces_2_to_12_register_unbound_and_resolve_by_index |
| `move-to-workspace-6` | — |  | Grabbed when bound, GNOME behaviour | proof:G-WM-KEYS-NUMBERED-ALL, cargo:numbered_workspaces_2_to_12_register_unbound_and_resolve_by_index |
| `move-to-workspace-7` | — |  | Grabbed when bound, GNOME behaviour | proof:G-WM-KEYS-NUMBERED-ALL, cargo:numbered_workspaces_2_to_12_register_unbound_and_resolve_by_index |
| `move-to-workspace-8` | — |  | Grabbed when bound, GNOME behaviour | proof:G-WM-KEYS-NUMBERED-ALL, cargo:numbered_workspaces_2_to_12_register_unbound_and_resolve_by_index |
| `move-to-workspace-9` | — |  | Grabbed when bound, GNOME behaviour | proof:G-WM-KEYS-NUMBERED-ALL, cargo:numbered_workspaces_2_to_12_register_unbound_and_resolve_by_index |
| `move-to-workspace-down` | `<Control><Shift><Alt>Down` |  | Scroll mode: the workspace below; other layouts: grabbed, no-op as in GNOME | cargo:every_gnome_51_keybinding_is_grabbed_with_gnome_51s_defaults, cargo:up_and_down_workspace_keys_act_in_scroll_mode_only |
| `move-to-workspace-last` | `<Super><Shift>End` |  | Grabbed, GNOME behaviour | cargo:gnome_51_defaults_without_the_schema, cargo:workspace_targets_resolve_like_mutter |
| `move-to-workspace-left` | `<Super><Shift>Page_Up`, `<Super><Shift>KP_Prior`, `<Super><Shift><Alt>Left`, `<Control><Shift><Alt>Left` |  | Grabbed, GNOME behaviour; in scroll mode `<Super><Shift>Page_Up` moves the workspace instead (niri), the others still move the window | cargo:gnome_51_defaults_without_the_schema, cargo:workspace_targets_resolve_like_mutter, cargo:scroll_mode_leaves_alt_arrows_to_the_shell_and_keeps_shift_page_keys |
| `move-to-workspace-right` | `<Super><Shift>Page_Down`, `<Super><Shift>KP_Next`, `<Super><Shift><Alt>Right`, `<Control><Shift><Alt>Right` |  | Grabbed, GNOME behaviour; in scroll mode `<Super><Shift>Page_Down` moves the workspace instead (niri), the others still move the window | cargo:gnome_51_defaults_without_the_schema, cargo:workspace_targets_resolve_like_mutter, cargo:scroll_mode_leaves_alt_arrows_to_the_shell_and_keeps_shift_page_keys |
| `move-to-workspace-up` | `<Control><Shift><Alt>Up` |  | Scroll mode: the workspace above; other layouts: grabbed, no-op as in GNOME | cargo:every_gnome_51_keybinding_is_grabbed_with_gnome_51s_defaults, cargo:up_and_down_workspace_keys_act_in_scroll_mode_only |
| `panel-main-menu` | — |  | Deliberately unsupported: [legacy](#legacy-and-debug-keys) | cargo:every_unregistered_wm_key_has_a_recorded_compatibility_decision |
| `panel-run-dialog` | `<Alt>F2` |  | Grabbed, GNOME behaviour | cargo:gnome_51_defaults_without_the_schema |
| `raise` | — |  | Grabbed, GNOME behaviour | proof:G-WM-KEYS-STACK, cargo:fullscreen_raise_and_lower_keys_follow_mutter |
| `raise-or-lower` | — |  | Grabbed, GNOME behaviour | proof:G-WM-KEYS-STACK, cargo:fullscreen_raise_and_lower_keys_follow_mutter |
| `set-spew-mark` | — |  | Deliberately unsupported: [debug](#legacy-and-debug-keys) | cargo:every_unregistered_wm_key_has_a_recorded_compatibility_decision |
| `show-desktop` | — | `<Super>d` | Grabbed, GNOME behaviour | proof:G-WM-KEYS-PARITY, proof:V-WM-KEYS, cargo:show_desktop_hides_the_workspace_and_brings_it_back_in_order |
| `switch-applications` | `<Super>Tab`, `<Alt>Tab` | `<Super>Tab` | Grabbed, GNOME behaviour | proof:G-SWITCHER-REBIND |
| `switch-applications-backward` | `<Shift><Super>Tab`, `<Shift><Alt>Tab` | `<Shift><Super>Tab` | Grabbed, GNOME behaviour | cargo:switcher_keys_default_and_parse_like_mutter |
| `switch-group` | `<Super>Above_Tab`, `<Alt>Above_Tab` |  | Grabbed, GNOME behaviour | cargo:switch_group_steps_through_the_apps_windows_like_gnome |
| `switch-group-backward` | `<Shift><Super>Above_Tab`, `<Shift><Alt>Above_Tab` |  | Grabbed, GNOME behaviour | cargo:switch_group_steps_through_the_apps_windows_like_gnome |
| `switch-input-source` | `<Super>space`, `XF86Keyboard` | `<Shift><Super>space`, `XF86Keyboard` | Grabbed, GNOME behaviour | cargo:keymap_reload_keeps_num_lock_and_the_active_layout, proof:G-SETTINGS-INPUT |
| `switch-input-source-backward` | `<Shift><Super>space`, `<Shift>XF86Keyboard` | `<Shift>XF86Keyboard` | Grabbed, GNOME behaviour | proof:G-INPUT-SOURCE-MRU, cargo:gnome_51_defaults_without_the_schema |
| `switch-panels` | `<Control><Alt>Tab` |  | Grabbed, GNOME behaviour | proof:G-PANEL-FOCUS, cargo:gnome_51_defaults_without_the_schema |
| `switch-panels-backward` | `<Shift><Control><Alt>Tab` |  | Grabbed, GNOME behaviour | proof:G-PANEL-FOCUS, cargo:gnome_51_defaults_without_the_schema |
| `switch-to-workspace-1` | `<Super>Home` |  | Grabbed, GNOME behaviour | proof:G-WM-KEYS, cargo:workspace_targets_resolve_like_mutter |
| `switch-to-workspace-10` | — |  | Grabbed when bound, GNOME behaviour | proof:G-WM-KEYS-NUMBERED-ALL, cargo:numbered_workspaces_2_to_12_register_unbound_and_resolve_by_index |
| `switch-to-workspace-11` | — |  | Grabbed when bound, GNOME behaviour | proof:G-WM-KEYS-NUMBERED-ALL, cargo:numbered_workspaces_2_to_12_register_unbound_and_resolve_by_index |
| `switch-to-workspace-12` | — |  | Grabbed when bound, GNOME behaviour | proof:G-WM-KEYS-NUMBERED-ALL, proof:V-WM-KEYS, cargo:numbered_workspaces_2_to_12_register_unbound_and_resolve_by_index |
| `switch-to-workspace-2` | — |  | Grabbed when bound, GNOME behaviour | proof:G-WM-KEYS-NUMBERED, cargo:numbered_workspaces_2_to_12_register_unbound_and_resolve_by_index |
| `switch-to-workspace-3` | — |  | Grabbed when bound, GNOME behaviour | proof:G-WM-KEYS-NUMBERED-ALL, proof:V-WM-KEYS, cargo:numbered_workspaces_2_to_12_register_unbound_and_resolve_by_index |
| `switch-to-workspace-4` | — |  | Grabbed when bound, GNOME behaviour | proof:G-WM-KEYS-NUMBERED-ALL, cargo:numbered_workspaces_2_to_12_register_unbound_and_resolve_by_index |
| `switch-to-workspace-5` | — |  | Grabbed when bound, GNOME behaviour | proof:G-WM-KEYS-NUMBERED-ALL, cargo:numbered_workspaces_2_to_12_register_unbound_and_resolve_by_index |
| `switch-to-workspace-6` | — |  | Grabbed when bound, GNOME behaviour | proof:G-WM-KEYS-NUMBERED-ALL, cargo:numbered_workspaces_2_to_12_register_unbound_and_resolve_by_index |
| `switch-to-workspace-7` | — |  | Grabbed when bound, GNOME behaviour | proof:G-WM-KEYS-NUMBERED-ALL, cargo:numbered_workspaces_2_to_12_register_unbound_and_resolve_by_index |
| `switch-to-workspace-8` | — |  | Grabbed when bound, GNOME behaviour | proof:G-WM-KEYS-NUMBERED-ALL, cargo:numbered_workspaces_2_to_12_register_unbound_and_resolve_by_index |
| `switch-to-workspace-9` | — |  | Grabbed when bound, GNOME behaviour | proof:G-WM-KEYS-NUMBERED-ALL, cargo:numbered_workspaces_2_to_12_register_unbound_and_resolve_by_index |
| `switch-to-workspace-down` | `<Control><Alt>Down` |  | Scroll mode: the workspace below; other layouts: grabbed, no-op as in GNOME | cargo:every_gnome_51_keybinding_is_grabbed_with_gnome_51s_defaults, cargo:up_and_down_workspace_keys_act_in_scroll_mode_only, proof:G-SCROLL-WS-VERTICAL |
| `switch-to-workspace-last` | `<Super>End` |  | Grabbed, GNOME behaviour | proof:G-WM-KEYS, cargo:workspace_targets_resolve_like_mutter |
| `switch-to-workspace-left` | `<Super>Page_Up`, `<Super>KP_Prior`, `<Super><Alt>Left`, `<Control><Alt>Left` |  | Grabbed, GNOME behaviour | cargo:gnome_51_defaults_without_the_schema, cargo:workspace_targets_resolve_like_mutter |
| `switch-to-workspace-right` | `<Super>Page_Down`, `<Super>KP_Next`, `<Super><Alt>Right`, `<Control><Alt>Right` |  | Grabbed, GNOME behaviour | cargo:gnome_51_defaults_without_the_schema, cargo:workspace_targets_resolve_like_mutter |
| `switch-to-workspace-up` | `<Control><Alt>Up` |  | Scroll mode: the workspace above; other layouts: grabbed, no-op as in GNOME | cargo:every_gnome_51_keybinding_is_grabbed_with_gnome_51s_defaults, cargo:up_and_down_workspace_keys_act_in_scroll_mode_only, proof:G-SCROLL-WS-VERTICAL |
| `switch-windows` | — | `<Alt>Tab` | Grabbed, GNOME behaviour | proof:G-CYCLE-KEYS |
| `switch-windows-backward` | — | `<Shift><Alt>Tab` | Grabbed, GNOME behaviour | proof:G-CYCLE-KEYS |
| `toggle-above` | — |  | Grabbed when bound, GNOME behaviour | proof:G-WM-KEYS-NUMBERED, proof:V-WM-KEYS, cargo:numbered_workspaces_2_to_12_register_unbound_and_resolve_by_index, proof:G-WINDOW-MENU |
| `toggle-fullscreen` | — |  | Grabbed, GNOME behaviour | proof:G-WM-KEYS-PARITY, cargo:fullscreen_raise_and_lower_keys_follow_mutter |
| `toggle-maximized` | `<Alt>F10` |  | Grabbed, GNOME behaviour | proof:G-WM-KEYS |
| `toggle-on-all-workspaces` | — |  | Grabbed when bound, GNOME behaviour | proof:G-WM-KEYS-NUMBERED, proof:V-WM-KEYS, cargo:numbered_workspaces_2_to_12_register_unbound_and_resolve_by_index, proof:G-WINDOW-MENU |
| `unmaximize` | `<Super>Down`, `<Alt>F5` | `<Super>Down` | Grabbed, GNOME behaviour | cargo:gnome_51_defaults_without_the_schema |

## Legacy and debug keys

The keys of `org.gnome.desktop.wm.keybindings` that the shell does not
register, each with its compatibility decision (#347). GNOME ships both
unbound. Binding one by hand has no effect in Tuna Desktop: the chord is
not grabbed, so it reaches the focused app.
`cargo:every_unregistered_wm_key_has_a_recorded_compatibility_decision`
fails when an unregistered key is missing here or a listed one gets
registered.

| Key | Decision | Reason |
|---|---|---|
| `panel-main-menu` | Deliberately unsupported | Legacy: its [schema summary](https://github.com/GNOME/gsettings-desktop-schemas/blob/51.0/schemas/org.gnome.desktop.wm.keybindings.gschema.xml.in) says "This key is deprecated and ignored", and neither Mutter 51.1's keybinding table nor GNOME Shell 51.1's `windowManager.js` binds it. There is no behaviour to match. |
| `set-spew-mark` | Deliberately unsupported | Debug: its [schema summary](https://github.com/GNOME/gsettings-desktop-schemas/blob/51.0/schemas/org.gnome.desktop.wm.keybindings.gschema.xml.in) says "Don’t use". Mutter 51.1 does bind it, but [the handler](https://github.com/GNOME/mutter/blob/51.1/src/core/keybindings.c#L2422-L2430) only logs `-- MARK MARK MARK MARK --`, a marker for Mutter's developers. The one difference is that GNOME consumes a chord bound to it, and Tuna passes the chord to the app. |

## Mutter (`org.gnome.mutter.keybindings`)

| Key | GNOME 51 default | Dakota | Tuna Desktop | Evidence |
|---|---|---|---|---|
| `cancel-input-capture` | `<Super><Shift>Escape` |  | Compositor, fixed to the default (rebinding ignored) | docs/input-capture.md |
| `rotate-monitor` | `XF86RotateWindows` |  | Grabbed, GNOME behaviour | proof:D-ROTATE-MONITOR, cargo:rotate_builtin_cycles_transforms_and_keeps_adjacent_monitors_contiguous, cargo:every_gnome_51_keybinding_is_grabbed_with_gnome_51s_defaults |
| `switch-monitor` | `<Super>p`, `XF86Display` |  | Grabbed, GNOME behaviour | proof:V-SWITCH-MONITOR, cargo:every_gnome_51_keybinding_is_grabbed_with_gnome_51s_defaults |
| `toggle-tiled-left` | `<Super>Left` |  | Grabbed, GNOME behaviour | proof:G-EXT-RESTORE |
| `toggle-tiled-right` | `<Super>Right` |  | Grabbed, GNOME behaviour | cargo:every_gnome_51_keybinding_is_grabbed_with_gnome_51s_defaults |

## Mutter Wayland (`org.gnome.mutter.wayland.keybindings`)

| Key | GNOME 51 default | Dakota | Tuna Desktop | Evidence |
|---|---|---|---|---|
| `restore-shortcuts` | `<Super>Escape` |  | Compositor, fixed to the default (rebinding ignored) | docs/protocols.md |
| `switch-to-session-1` | `<Primary><Alt>F1` |  | Compositor (DRM sessions), fixed to the default | #1443 |
| `switch-to-session-10` | `<Primary><Alt>F10` |  | Compositor (DRM sessions), fixed to the default | #1443 |
| `switch-to-session-11` | `<Primary><Alt>F11` |  | Compositor (DRM sessions), fixed to the default | #1443 |
| `switch-to-session-12` | `<Primary><Alt>F12` |  | Compositor (DRM sessions), fixed to the default | #1443 |
| `switch-to-session-2` | `<Primary><Alt>F2` |  | Compositor (DRM sessions), fixed to the default | #1443 |
| `switch-to-session-3` | `<Primary><Alt>F3` |  | Compositor (DRM sessions), fixed to the default | #1443 |
| `switch-to-session-4` | `<Primary><Alt>F4` |  | Compositor (DRM sessions), fixed to the default | #1443 |
| `switch-to-session-5` | `<Primary><Alt>F5` |  | Compositor (DRM sessions), fixed to the default | #1443 |
| `switch-to-session-6` | `<Primary><Alt>F6` |  | Compositor (DRM sessions), fixed to the default | #1443 |
| `switch-to-session-7` | `<Primary><Alt>F7` |  | Compositor (DRM sessions), fixed to the default | #1443 |
| `switch-to-session-8` | `<Primary><Alt>F8` |  | Compositor (DRM sessions), fixed to the default | #1443 |
| `switch-to-session-9` | `<Primary><Alt>F9` |  | Compositor (DRM sessions), fixed to the default | #1443 |

## GNOME Shell (`org.gnome.shell.keybindings`)

| Key | GNOME 51 default | Dakota | Tuna Desktop | Evidence |
|---|---|---|---|---|
| `focus-active-notification` | `<Super>n` |  | Grabbed, GNOME behaviour | proof:G-NOTIFY-FOCUS-KEY |
| `open-new-window-application-1` | `<Super><Control>1` |  | Grabbed, GNOME behaviour | cargo:every_gnome_51_keybinding_is_grabbed_with_gnome_51s_defaults |
| `open-new-window-application-2` | `<Super><Control>2` |  | Grabbed, GNOME behaviour | cargo:every_gnome_51_keybinding_is_grabbed_with_gnome_51s_defaults |
| `open-new-window-application-3` | `<Super><Control>3` |  | Grabbed, GNOME behaviour | cargo:every_gnome_51_keybinding_is_grabbed_with_gnome_51s_defaults |
| `open-new-window-application-4` | `<Super><Control>4` |  | Grabbed, GNOME behaviour | cargo:every_gnome_51_keybinding_is_grabbed_with_gnome_51s_defaults |
| `open-new-window-application-5` | `<Super><Control>5` |  | Grabbed, GNOME behaviour | cargo:every_gnome_51_keybinding_is_grabbed_with_gnome_51s_defaults |
| `open-new-window-application-6` | `<Super><Control>6` |  | Grabbed, GNOME behaviour | cargo:every_gnome_51_keybinding_is_grabbed_with_gnome_51s_defaults |
| `open-new-window-application-7` | `<Super><Control>7` |  | Grabbed, GNOME behaviour | cargo:every_gnome_51_keybinding_is_grabbed_with_gnome_51s_defaults |
| `open-new-window-application-8` | `<Super><Control>8` |  | Grabbed, GNOME behaviour | cargo:every_gnome_51_keybinding_is_grabbed_with_gnome_51s_defaults |
| `open-new-window-application-9` | `<Super><Control>9` |  | Grabbed, GNOME behaviour | cargo:every_gnome_51_keybinding_is_grabbed_with_gnome_51s_defaults |
| `screen-brightness-cycle` | `XF86MonBrightnessCycle` |  | Grabbed, GNOME behaviour | proof:G-BRIGHTNESS-CONTRACT |
| `screen-brightness-cycle-monitor` | `<Shift>XF86MonBrightnessCycle` |  | Grabbed, GNOME behaviour | proof:G-BRIGHTNESS-CONTRACT |
| `screen-brightness-down` | `XF86MonBrightnessDown` |  | Grabbed, GNOME behaviour | proof:G-BRIGHTNESS-CONTRACT |
| `screen-brightness-down-monitor` | `<Shift>XF86MonBrightnessDown` |  | Grabbed, GNOME behaviour | proof:G-BRIGHTNESS-CONTRACT |
| `screen-brightness-up` | `XF86MonBrightnessUp` |  | Grabbed, GNOME behaviour | proof:G-BRIGHTNESS-CONTRACT |
| `screen-brightness-up-monitor` | `<Shift>XF86MonBrightnessUp` |  | Grabbed, GNOME behaviour | proof:G-BRIGHTNESS-CONTRACT |
| `screenshot` | `<Shift>Print` |  | Grabbed, GNOME behaviour | proof:G-BACKGROUND-BLUR, proof:G-LOCKDOWN-SAVE-TO-DISK |
| `screenshot-window` | `<Alt>Print` |  | Grabbed, GNOME behaviour | proof:G-SCREENSHOT-DENY, proof:G-SCREENSHOT-UI-WINDOW |
| `shift-overview-down` | `<Super><Alt>Down` |  | Grabbed, GNOME behaviour | proof:G-OVERVIEW-STATE-KEYS |
| `shift-overview-up` | `<Super><Alt>Up` |  | Grabbed, GNOME behaviour | proof:G-OVERVIEW-STATE-KEYS |
| `show-screen-recording-ui` | `<Ctrl><Shift><Alt>R` |  | Grabbed, GNOME behaviour | cargo:every_gnome_51_keybinding_is_grabbed_with_gnome_51s_defaults |
| `show-screenshot-ui` | `Print` |  | Grabbed, GNOME behaviour | cargo:every_gnome_51_keybinding_is_grabbed_with_gnome_51s_defaults |
| `switch-to-application-1` | `<Super>1` |  | Grabbed, GNOME behaviour | cargo:every_gnome_51_keybinding_is_grabbed_with_gnome_51s_defaults |
| `switch-to-application-2` | `<Super>2` |  | Grabbed, GNOME behaviour | cargo:every_gnome_51_keybinding_is_grabbed_with_gnome_51s_defaults |
| `switch-to-application-3` | `<Super>3` |  | Grabbed, GNOME behaviour | cargo:every_gnome_51_keybinding_is_grabbed_with_gnome_51s_defaults |
| `switch-to-application-4` | `<Super>4` |  | Grabbed, GNOME behaviour | cargo:every_gnome_51_keybinding_is_grabbed_with_gnome_51s_defaults |
| `switch-to-application-5` | `<Super>5` |  | Grabbed, GNOME behaviour | cargo:every_gnome_51_keybinding_is_grabbed_with_gnome_51s_defaults |
| `switch-to-application-6` | `<Super>6` |  | Grabbed, GNOME behaviour | cargo:every_gnome_51_keybinding_is_grabbed_with_gnome_51s_defaults |
| `switch-to-application-7` | `<Super>7` |  | Grabbed, GNOME behaviour | cargo:every_gnome_51_keybinding_is_grabbed_with_gnome_51s_defaults |
| `switch-to-application-8` | `<Super>8` |  | Grabbed, GNOME behaviour | cargo:every_gnome_51_keybinding_is_grabbed_with_gnome_51s_defaults |
| `switch-to-application-9` | `<Super>9` |  | Grabbed, GNOME behaviour | cargo:every_gnome_51_keybinding_is_grabbed_with_gnome_51s_defaults |
| `toggle-application-view` | `<Super>a` |  | Grabbed, GNOME behaviour | proof:G-KEYBINDINGS |
| `toggle-message-tray` | `<Super>v`, `<Super>m` |  | Grabbed, GNOME behaviour | proof:G-KEYBINDINGS |
| `toggle-overview` | — |  | Grabbed, GNOME behaviour | cargo:every_gnome_51_keybinding_is_grabbed_with_gnome_51s_defaults |
| `toggle-quick-settings` | `<Super>s` |  | Grabbed, GNOME behaviour | proof:G-KEYBINDINGS |

## Settings daemon (`org.gnome.settings-daemon.plugins.media-keys`)

| Key | GNOME 51 default | Dakota | Tuna Desktop | Evidence |
|---|---|---|---|---|
| `battery-status` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `battery-status-static` | `XF86Battery` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `calculator` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `calculator-static` | `XF86Calculator` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `control-center` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `control-center-static` | `XF86Tools` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `custom-keybindings` | — |  | gsd-media-keys (custom shortcuts above) | proof:G-GSD-CUSTOM, proof:G-GSD-CUSTOM-SETTINGS, proof:V-STOCK-CUSTOM-SHORTCUTS |
| `decrease-text-size` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `eject` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `eject-static` | `XF86Eject` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `email` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `email-static` | `XF86Mail` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `help` | `<Super>F1` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `hibernate` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `hibernate-static` | `XF86Suspend`, `XF86Hibernate` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `home` | — | — | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `home-static` | `XF86Explorer` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `increase-text-size` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `keyboard-brightness-down` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `keyboard-brightness-down-static` | `XF86KbdBrightnessDown` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `keyboard-brightness-toggle` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `keyboard-brightness-toggle-static` | `XF86KbdLightOnOff` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `keyboard-brightness-up` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `keyboard-brightness-up-static` | `XF86KbdBrightnessUp` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `logout` | `<Control><Alt>Delete` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `magnifier` | `<Alt><Super>8` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `magnifier-zoom-in` | `<Alt><Super>equal` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `magnifier-zoom-out` | `<Alt><Super>minus` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `media` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `media-static` | `XF86AudioMedia` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `mic-mute` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MIC-MUTE |
| `mic-mute-static` | `XF86AudioMicMute` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MIC-MUTE |
| `next` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `next-static` | `XF86AudioNext`, `<Ctrl>XF86AudioNext` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `on-screen-keyboard` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `pause` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `pause-static` | `XF86AudioPause` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `play` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MPRIS |
| `play-static` | `XF86AudioPlay`, `<Ctrl>XF86AudioPlay` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MPRIS |
| `playback-forward` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `playback-forward-static` | `XF86AudioForward` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `playback-random` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `playback-random-static` | `XF86AudioRandomPlay` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `playback-repeat` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `playback-repeat-static` | `XF86AudioRepeat` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `playback-rewind` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `playback-rewind-static` | `XF86AudioRewind` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `power` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `power-static` | `XF86PowerOff` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `previous` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `previous-static` | `XF86AudioPrev`, `<Ctrl>XF86AudioPrev` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `reboot` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `rfkill` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `rfkill-bluetooth` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `rfkill-bluetooth-static` | `XF86Bluetooth` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `rfkill-static` | `XF86WLAN`, `XF86UWB`, `XF86RFKill` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `rotate-video-lock` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `rotate-video-lock-static` | `<Super>o`, `XF86RotationLockToggle` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `screenreader` | `<Alt><Super>s` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `screensaver` | `<Super>l` |  | gsd-media-keys through Tuna's grabs | proof:G-LOCK-KEY |
| `screensaver-static` | `XF86ScreenSaver` |  | gsd-media-keys through Tuna's grabs | proof:G-LOCK-KEY |
| `search` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `search-static` | `XF86Search` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `shutdown` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `stop` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `stop-static` | `XF86AudioStop` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `suspend` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `suspend-static` | `XF86Sleep` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `toggle-contrast` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `touchpad-off` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `touchpad-off-static` | `XF86TouchpadOff` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `touchpad-on` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `touchpad-on-static` | `XF86TouchpadOn` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `touchpad-toggle` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `touchpad-toggle-static` | `XF86TouchpadToggle`, `<Ctrl><Super>XF86TouchpadToggle` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `volume-down` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `volume-down-precise` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `volume-down-precise-static` | `<Shift>XF86AudioLowerVolume`, `<Ctrl><Shift>XF86AudioLowerVolume` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `volume-down-quiet` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `volume-down-quiet-static` | `<Alt>XF86AudioLowerVolume`, `<Alt><Ctrl>XF86AudioLowerVolume` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `volume-down-static` | `XF86AudioLowerVolume`, `<Ctrl>XF86AudioLowerVolume` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `volume-mute` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `volume-mute-quiet` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `volume-mute-quiet-static` | `<Alt>XF86AudioMute` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `volume-mute-static` | `XF86AudioMute` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `volume-step` | — |  | gsd-media-keys | proof:G-GSD-VOLUME-ONCE |
| `volume-up` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-VOLUME-ONCE |
| `volume-up-precise` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `volume-up-precise-static` | `<Shift>XF86AudioRaiseVolume`, `<Ctrl><Shift>XF86AudioRaiseVolume` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `volume-up-quiet` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `volume-up-quiet-static` | `<Alt>XF86AudioRaiseVolume`, `<Alt><Ctrl>XF86AudioRaiseVolume` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-MEDIA-OWNER |
| `volume-up-static` | `XF86AudioRaiseVolume`, `<Ctrl>XF86AudioRaiseVolume` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-VOLUME-ONCE |
| `www` | — |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-LAUNCHER |
| `www-static` | `XF86WWW` |  | gsd-media-keys through Tuna's grabs | proof:G-GSD-LAUNCHER |
