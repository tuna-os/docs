---
sidebar_position: 40
title: "Attached modal parent dimming"
---

The native compositor applies GNOME Shell 51's parent brightness transition:
500 ms entering dim, 250 ms leaving, both ease-out-quad. [GNOME's WindowDimmer](https://github.com/GNOME/gnome-shell/blob/51.0/js/ui/windowManager.js)
sets brightness to -0.3 through an eight-bit color; the endpoint multiplier is
88/127. [Mutter's brightness shader](https://github.com/GNOME/mutter/blob/51.0/clutter/clutter/clutter-brightness-contrast-effect.c)
multiplies RGB and preserves premultiplied alpha.

Only native toplevels that actually request `xdg-dialog-v1.set_modal` and have
a committed buffer trigger their managed parent's dimming. A transient parent
alone is insufficient. An X11 dialog dims its parent under Mutter's rules
([`meta_window_x11_recalc_window_type`](https://github.com/GNOME/mutter/blob/51.0/src/x11/window-x11.c),
[`meta_window_should_attach_to_parent`](https://github.com/GNOME/mutter/blob/51.0/src/core/window.c)):
it has `_NET_WM_STATE_MODAL`, its type is dialog (or unset with a transient
parent), and its managed parent is a normal or dialog window. The vendored
Smithay reads that state before the map and follows `_NET_WM_STATE` client
messages afterwards. Keyboard focus and input blocking do not use the X11
modal state yet.
Multiple attached modals keep one parent dimmed; closing
one cannot undim it while another remains. Removing the modal flag, minimizing
or unmapping the last modal restores brightness. Removing a parent releases its
transition. Reversing a fade starts from the current multiplier.

Full and reduced motion keep this brightness fade. Animations off snap to the
correct brightness. Overview, lock, gestures and keyboard workspace slides
settle the current target without animation; the hidden normal scene is not
painted over the overview or lock. The shared slowdown factor scales new fades.

Overview previews, workspace thumbnails and the Alt+Tab switcher's window
images keep their window's brightness: GNOME draws each as a `Clutter.Clone`
of the window actor, and
[`clutter_clone_paint`](https://github.com/GNOME/mutter/blob/51.0/clutter/clutter/clutter-clone.c)
paints that actor with its effects, the dimmer included.

Rendering overrides the GLES texture shader only while drawing the parent's
surface elements, associated popup elements, or size-change snapshot. RGB is
dimmed while alpha, geometry, texture import, occlusion and higher windows remain
unchanged. Closing snapshots retain the last parent brightness. No extra
surface traversal, texture copy or per-frame shader compile is needed. One
program is cached per EGL context. A compile failure logs that dim rendering is
unavailable; this is a qualification failure, not parity evidence.

Native repaint signatures include the brightness uniforms, so stationary parent
buffers still repaint throughout the fade. Changing brightness currently requests
full output damage. This transient cost requires measurement on Marlin; steady
state does not request frames solely for a stable dim multiplier.

## Focused qualification

`scripts/tuna-modal-dim-proof --bin-dir OWNED_BINARIES --artifacts ARTIFACTS`
uses a real SHM Wayland peer (`tuna-modal-dim-client`), explicit xdg-dialog requests,
a private Xvfb display and private session/accessibility buses. Build the
compositor, GTK shell and compositor example from one checkout under the shared
build-and-freeze lock; freeze all three before releasing it. With a shared Cargo
cache, clear every workspace package before switching checkouts. The proof
records binary hashes, source identity, state samples and actual screenshots.
It checks normal transient exclusion, 500/250 ms pixels, two-modal overlap,
transparent pixels, the actual GTK reduced/off settings bridge, parent removal,
live attach-modal settings disable/enable, the parent's overview preview
(MD-OVERVIEW), a GTK3 dialog on XWayland mapped modal and changed live
(MD-X11) and verified owned cleanup.

The GTK settings bridge watches `org.gnome.mutter attach-modal-dialogs` live.
Disabling it removes parent dimming immediately. Logical brightness transitions
continue independently, matching GNOME's `_syncEnabled` gate; enabling it reveals
the current logical brightness without restarting the fade. A missing schema uses GNOME's
enabled default. The proof records fixture schemas when this host lacks GNOME
51 settings; installed-image schema delivery is V-MODAL-DIM's, below. This setting
controls brightness here; modal placement and focus policy remain separate.

Nested modal stacks have a cargo test with a real Wayland client
(`a_nested_modal_stack_dims_every_parent_and_closing_the_top_restores_one`): a
modal on a modal on a parent dims both parents, and closing the top one restores
only its own.

## Installed gate

V-MODAL-DIM (`scripts/lib/vm_wm_gates.py`, the marlin-vm lane) proves that the
installed image delivers `attach-modal-dialogs`. It sets the key as the session
user while a GTK modal dialog is open, and compares the parent's pixels in the
VM's framebuffer: 88/127 with the key on, the original with it off, dimmed again
with it on, and restored once the dialog closes. An image without the schema or
key fails. The VM renders in software, so the gate does not time the fades
([steps](https://github.com/tuna-os/tuna-desktop/blob/main/docs/vm-lifecycle.md)).

## Scope

The normal scene is paired with GNOME 51 captures (MP-DIALOG-DIM); X11 roles and
previews follow its source and are not paired. Color-management precision is not
qualified. Native GPU/DRM runs and the Marlin performance measurement have not
been made; [#1049](https://github.com/tuna-os/tuna-desktop/issues/1049) tracks
them, and [ADR 0008](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0008-v1-beta-track-and-release-scope.md) item 3 waives
the GPU performance comparison for v1.
