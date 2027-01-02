---
sidebar_position: 55
title: "Wayland protocols"
---

What Tuna Desktop advertises to clients, against what GNOME 51's Mutter
advertises. Ledger row P-SY-06 tracks the gaps.

**Source of the Mutter column.** A `wayland-info` capture of GNOME
Shell 51.0 / Mutter 51.0 (Fedora 45, headless, 1280x800):
`tests/protocols/gnome51-wayland-info.txt`, made by
`scripts/tuna-gnome-wayland-info`. Three globals do not appear headless
(the DRM lease manager needs the native KMS backend, the syncobj manager a
renderer device with timeline syncobjs; the
Xwayland keyboard grab is offered to Xwayland only). They are listed from
the interfaces built into the same `libmutter-51.so`, marked `source` in
`tests/protocols/gnome51-globals.tsv`. This is upstream GNOME 51 in a
Fedora container, not a capture from the Marlin baseline VM.

**Native Marlin reference.** [Run 37196669447](https://github.com/tuna-os/tuna-desktop/actions/runs/37196669447)
also captured GNOME Shell/Mutter 51.0 in the derived Marlin GNOME 51
baseline on the shared four-vCPU, 6 GiB, 1280×800 QEMU/KVM profile.
`tests/protocols/marlin-gnome-wayland-info.txt` retains its full output;
`marlin-roost-wayland-info.txt` retains the same run's candidate capture.
`marlin-gnome51-source.json` records capture digests, image/package identity,
the trusted package source and the actual observer checkout. The Tuna Desktop
package is source `7546647e5967825f522a352ee781e0908f889d1e`, so this retained
candidate capture does not certify subsequent implementation changes.

This native session exposes 41 globals. Its existing 40 match the headless
capture's versions; `wp_drm_lease_device_v1` is additionally observed at v1.
`tests/protocols/marlin-gnome51-globals.tsv` preserves the same explicit
Tuna Desktop version floors and deviations, marks the lease as captured, and
keeps the two still-unobserved syncobj/Xwayland-private entries as
source-derived floors. Bochs scanout still exposes dmabuf v3, so this
VM does not establish the dmabuf feedback version of a GPU-capable Mutter
backend. The headless reference remains a separate regression input.

**Comparison.** The proof stage G-WAYLAND-INFO runs `wayland-info`
against the nested Tuna Desktop session (saved as the `wayland-info.txt`
artifact) and `scripts/tuna-wayland-info-compare` checks it against
`tests/protocols/gnome51-globals.tsv`. Every global marked `match` must
be present at GNOME's version or newer, and every `min:` global at least
at the version given. A `cond:` global is capability-gated in Mutter too:
it may be absent, but when offered it must be at GNOME's version. Known
gaps are reported and do not fail the stage.

The same stage additionally compares against the native Marlin TSV,
retaining `wayland-info-marlin-compare.txt`. Every native captured global
is represented by a match, a version floor or a recorded deviation; a
source-only floor is never described as a measured native version.

Before each comparison the tool checks the list against the raw GNOME capture
it was made from: every `capture` row must be there at that version, and every
captured global must have such a row. A stale or mislabelled list fails the
gate even when Tuna Desktop meets its floors.

V-WAYLAND-INFO makes that native comparison on the installed image. In the
`marlin-vm` job's lifecycle boots, `scripts/tuna-vm-lane` runs `wayland-info`
as the logged-in user on the login compositor's own socket and keeps
`wayland-info.txt` and `wayland-info-marlin-compare.txt`. The comparer gets
`--require wp_drm_lease_device_v1`, which turns that `cond:` global's absence
into a failure: the native backend advertises it even with nothing to lease.
The syncobj manager may be absent, as this VM's GPU has no timeline syncobj.
A capture that errors, times out or is incomplete fails the gate. It covers
the source-built image on a virtual GPU, and a listed global does not prove
that a client used it.

**Golden test.** `crates/compositor/tests/protocols.rs` asserts the exact
list and versions an ordinary client sees (`EXPECTED`), that the
supervised shell's connection sees exactly that plus `SHELL_ONLY`
(layer-shell, the foreign toplevel list), that the compositor's own IBus
bridge connection sees exactly `EXPECTED` plus `IME_BRIDGE_ONLY`
(input-method, virtual keyboard, `tuna_osk_input_v1`), and that a client
inside a `wp_security_context_v1` sees `EXPECTED` less `SANDBOX_HIDDEN`
(session lock, security context) and none of the shell's or the bridge's
globals. Adding or dropping a protocol updates the test and this page
together. The one Xwayland-only global is not in those lists; its own
tests assert that ordinary clients never see it.

The compositor additionally advertises `tuna_osk_input_v1` version 1 only to
its supervised IBus bridge, never ordinary clients. This private virtual-text
transport shares the bridge's input-method-v2 event order and owner-checked
done epoch; stale fallback replies cannot type into a new field or the locked
session. It does not extend the public shell control schema or grant virtual
keyboard access to another client (`crates/compositor/src/osk_ime.rs`,
`crates/compositor/protocols/tuna-osk-input-v1.xml`). Its filter is the one
every privileged global shares (`ClientState::privileged` on the bridge
flag), so a client inside a security context is refused it whatever else it
is. The ordinary-client global golden therefore remains unchanged and the
global is listed in `IME_BRIDGE_ONLY`; real socket tests additionally reject
a guessed private-global bind from an ordinary client and from a client
inside a security context (`crates/compositor/src/osk_ime_tests.rs`).

## Advertised by Tuna Desktop

| Global | Version | Notes |
|---|---|---|
| wl_compositor | 6 | preferred buffer scale sent per surface, for the output it is on |
| wl_subcompositor | 1 | a subsurface placed above or below its parent is drawn there on the desktop, in the overview's window previews and in window screenshots (G-SUBSURFACE-STACKING, #1255) |
| wl_shm | 2 | |
| wl_seat | 10 | as Mutter 51 (`meta-wayland-keyboard.c`), a version 10 keyboard is told repeat rate 0 and the seat sends it a held key's repeats as `repeated` on the delay and interval of `org.gnome.desktop.peripherals.keyboard`, one per loop pass at most; an older one is told the rate, repeats by itself and hears none. The last repeating key pressed repeats until it is released, repeat is turned off or the focus leaves (`third-party/smithay/WL-SEAT-10-PATCH.diff`); see the deliberate differences for focus |
| wl_output | 4 | one per connected output |
| wl_data_device_manager | 3 | |
| zwp_primary_selection_device_manager_v1 | 1 | |
| xdg_wm_base | 7 | popups with positioner constraints and grabs; edge states from Mutter's edge constraints: maximized is tiled and constrained on every edge, a half tile on its top, bottom and outer edge (Tuna Desktop pairs no tiles, so the inner edge stays free); constrained states only to version 7 binds; toplevels are told `suspended` as in Mutter ([below](#suspended-windows)) |
| zxdg_output_manager_v1 | 3 | |
| zwlr_layer_shell_v1 | 4 | Tuna Desktop's own shell draws through it. Only the supervised shell's connection may bind it: the native connection whose peer pid is the shell child the compositor spawned and still holds (`tuna-shell-gtk`), the same identity the session lock and control socket check. Every other client's registry omits it and a blind bind by name is a protocol error (#1048; `ClientState::admit_supervised_shell`, `layer::is_shell_peer`) |
| zwp_linux_dmabuf_v1 | 5 | only when the renderer reports formats; as Mutter, version 5 when the renderer's EGL device names a render node (else its DRM node), with default feedback naming that device and one tranche of the renderer's formats, and version 3 without one; a scanout tranche only for direct scanout's candidates, with `TUNA_DIRECT_SCANOUT=1` (see the gaps below) |
| wp_linux_drm_syncobj_manager_v1 | 1 | explicit sync, offered only where Mutter offers it; see below. Not in the golden headless list: the test compositor has no renderer |
| xdg_activation_v1 | 1 | focus policy below |
| wp_viewporter | 1 | |
| wp_fractional_scale_manager_v1 | 1 | preferred scale 1 until #59 |
| wp_single_pixel_buffer_manager_v1 | 1 | |
| wp_cursor_shape_manager_v1 | 2 | shapes accepted; the compositor cursor is still the default arrow |
| zwp_idle_inhibit_manager_v1 | 1 | an inhibitor holds off the idle lock while its surface is mapped and on screen: one on an unmapped surface, a window that never drew, a hidden or occluded window or one off every output lapses, as the protocol says |
| zwp_text_input_manager_v3 | 2 | text fields reach the input method (#60) and GNOME's on-screen keyboard; as Mutter 51's text_input_commit_state, a version 2 client's show_input_panel and hide_input_panel set input-panel ON and OFF at commit (the shell's keyboard opens, or closes at once), while enabling a focused version 1 field again stays its ON request; set_available_actions raises Mutter's invalid_action errors and is otherwise accepted. The action, language and preedit_hint events are never sent: Mutter sends no language and no action reachable from GNOME Shell 51, and preedit hints need IBus attributes that input-method-v2 cannot carry (`third-party/smithay/TEXT-INPUT-V3-V2-PATCH.diff`) |
| zwp_input_method_manager_v2 | 1 | private to the compositor-supervised IBus connection, using the same server-owned transport authorization as virtual keyboard; ordinary applications cannot discover or force-bind it. This is not a public GNOME IME API. One exact live input-method resource owns the seat; unavailable objects and their inert child IDs cannot type, observe surrounding text, reserve popup roles, take grabs or retire the owner |
| zwp_pointer_gestures_v1 | 3 | swipes of one or two fingers, pinches and holds reach the app under the pointer; swipes of three or more fingers are the shell's (overview, workspaces), as in GNOME 51 |
| zwp_relative_pointer_manager_v1 | 1 | raw motion from the DRM backend |
| zwp_tablet_manager_v2 | 2 | tablets, tools (pressure, tilt, distance, buttons, tool cursors) and pads (buttons, rings, strips, mode groups, application labels shown on the pad OSD) from libinput on the DRM backend; the vendored Smithay adds pads, labels and version 2 (`third-party/smithay/TABLET-PAD-API-PATCH.diff`); pad dials need libinput 1.26 (the `input` crate's `libinput_1_26` feature), newer than Ubuntu 24.04's 1.25 (#344) |
| zwp_pointer_constraints_v1 | 1 | a locked pointer stays put; a confined one stays in its window |
| ext_session_lock_manager_v1 | 1 | the shell's lock screen; only the supervised shell's lock is granted, and only a password the compositor verified unlocks; while locked, input goes only to the lock surface (or nowhere without one), keyboard focus leaves applications as the session locks and returns to the focused window on unlock; duplicate_output is checked per lock object, so a refused or superseded lock does not make the shell's next lock on the same output a protocol error (`third-party/smithay/SESSION-LOCK-OUTPUTS-PATCH.diff`). Hidden from clients inside a security context |
| wp_presentation | 2 | CLOCK_MONOTONIC, as Mutter; see frame timing below |
| wp_fifo_manager_v1 | 1 | a barrier is released on the next refresh cycle |
| wp_commit_timing_manager_v1 | 1 | a timed update applies on the refresh cycle whose next presentation reaches its time; a tv_nsec of a second or more is an invalid_timestamp error, as in Mutter |
| wp_color_manager_v1 | 2 | parametric and ICC (matrix/TRC and 33³ LUT) source descriptions; output descriptions track the admitted per-output SDR or BT.2100/PQ encoding, with change events and surface preference feedback |
| wp_color_representation_manager_v1 | 1 | premultiplied and straight alpha; identity and BT.601/709/2020 full/limited coefficients; identity YCbCr samples raw linear component views or is refused, never guessed through an EGL driver default |
| xdg_wm_dialog_v1 | 1 | a modal dialog is attached to its parent: focusing the parent focuses the dialog (GNOME's attach-modal-dialogs) |
| zxdg_exporter_v2, zxdg_importer_v2 | 1 | xdg-foreign: the portal parents its dialogs to the app's window, which centres and attaches them like the app's own |
| zxdg_exporter_v1, zxdg_importer_v1 | 1 | GTK 3's xdg-foreign: one handle table with v2, as Mutter, so the portal's v2 import parents its dialogs to a GTK 3 window; revoking an export destroys its imports and clears their parents (`third-party/smithay/XDG-FOREIGN-V1-PATCH.diff`) |
| xdg_system_bell_v1 | 1 | Mutter 51's bell (`src/core/bell.c`): with `audible-bell` and `event-sounds` it plays GNOME's `bell-window-system` through `canberra-gtk-play` when installed (a burst of rings is one sound); with `visual-bell` it flashes the ringing window's frame or the whole output per `visual-bell-type`, at most once per 500 ms. X11 clients' XKB bells take the same path through the window manager (`XkbBellNotify`, as Mutter's `src/x11/events.c`). Proofs G-VISUAL-BELL, G-X11-BELL |
| xdg_toplevel_tag_manager_v1 | 1 | each window keeps its tag and description |
| xdg_toplevel_drag_manager_v1 | 1 | as Mutter's meta-wayland-toplevel-drag.c: a toplevel attached during its source's drag-and-drop follows the pointer at the attach offset (relative to its window geometry); one attached before it is shown appears under the pointer at that offset (in a touch drag, "the pointer" throughout is the dragging finger); it takes no part in choosing the drop target, is raised and focused like a window drag, stays where it is dropped (tiled or maximized on a screen edge) and returns to its start on Escape or when a touch drag's touch is cancelled. Release reports `dnd_drop_performed` before the drop resolves, then `cancelled` if nothing accepted (`third-party/smithay/XDG-TOPLEVEL-DRAG-PATCH.diff`). Errors as Mutter: `invalid_source` for a source that already has a toplevel drag, `toplevel_attached` while a live toplevel is attached; no `ongoing_drag`. As in Mutter, a shown window attached before `start_drag` does not move; in scroll mode (no Mutter counterpart) a floating-layer window is dragged as here, while a strip window, shown or newly detached, leaves the layout, follows the pointer above the strip and joins it where dropped, as a strip move does (also when the source or toplevel drag goes away), Escape bringing a shown one back to its column and view, and a strip command, a workspace change, the overview or leaving scroll mode letting go of it (launchers, dialogs on their parent and fullscreen columns stay put); a shown maximized window stays put until the pointer is 48 px (six drag thresholds) above or below the attach point, a tiled one 48 px away on either axis, then floats at its old size with the pointer at the proportion of its frame it was attached at, whatever its client or a shortcut did to its layout meanwhile; a drag that ends before that leaves the layout alone, and Escape returns the window to the layout it had when the drag began. A window still maximized moves to the monitor whose work area has the pointer in its top 48 px, maximized there; the 48 px then count from that point, and Escape or a drop leaves it on that monitor. With edge tiling off as it is shaken loose, a maximized or tiled window is maximized again on the monitor whose top 48 px the pointer enters, unless it is already mostly there or the drag last maximized it there; until then it holds still in the top 48 px of any monitor. Escape maximizes a window that started tiled and is still shaken loose, on the monitor it is on; after it was maximized again elsewhere, Escape tiles it on the monitor it started on |
| xdg_session_manager_v1 | 1 | window session save and restore as in Mutter 51 (P-SY-08): a client that opens a session gets its windows back after logout or reboot (workspace, position and size, maximized, tiled, fullscreen, output; minimized is not restored, as in Mutter); store `$XDG_DATA_HOME/tuna/window-sessions.json`, written 3 s after a change and at exit (`crates/compositor/src/xdg_session.rs`). Unlike Mutter 51 (deliberately, #1633), a session created inside a `wp_security_context_v1` context reopens only for a client of the same sandbox engine and app id, and an unsandboxed one only outside any sandbox; any other id is treated as unknown (a new session, no error) |
| zwp_keyboard_shortcuts_inhibit_manager_v1 | 1 | after Allow, the focused window gets every key, the shell's grabs, Super and Alt+Tab included; Super+Escape (Mutter's restore-shortcuts) takes them back until the window is focused again |
| zwp_xwayland_keyboard_grab_manager_v1 | 1 | Xwayland only, as Mutter (hidden from every other client, so `wayland-info` and the golden list never see it). Rootless Xwayland asks for a grab when an X11 client grabs the keyboard. Grants follow Mutter's `meta_xwayland_grab_is_granted`: see below |
| wp_pointer_warp_v1 | 1 | honoured while the surface has pointer focus from the enter serial it names; nested, the host pointer stays where it is |
| wl_fixes | 1 | `destroy_registry` destroys the registry as Mutter does: the client's id is freed and that registry hears no more globals |
| ext_background_effect_manager_v1 | 1 | capabilities reflect admission of the actual bound scene framebuffer, and are revoked on rendering failure; one effect object per surface (`background_effect_exists`), `set_blur_region` double-buffered on commit, NULL removes it, `surface_destroyed` once the surface is gone; destroying the object unsets the region on the next commit (meta-wayland-background-effect.c). The scene beneath the surface is clipped to its blur region, blurred with Mutter 51's separable gaussian (sigma = radius / 2, radius 24 logical px times surface scale, downscaled while sigma > 6 and both sides > 256 px), saturation 1.25 and 0.015 grain, then painted at surface opacity under its content. HDR intermediate precision follows the bound FP16 scene, preserving negative and above-one channels before the sole BT.2020/PQ output pass; normalized scanout is not an admission override. Damage touching the sample area (region + 2 × radius) repaints all of it and the scene beneath. Window clones blur too, as Mutter 51 paints the blur inside every clone's paint of the surface actor (meta-surface-content.c, `meta_background_effect_paint_blur_region`): overview previews and Alt+Tab thumbnails draw a client's region scaled and clipped with the clone, radius included, blurring what the frame holds beneath it. Blur my Shell's whole-window blur (`applications`) is drawn on overview previews only with its `blur-on-overview` key (off by default; `overview_window_blur`), with the applications pipeline, never on Alt+Tab thumbnails |
| wp_drm_lease_device_v1 | 1 | native DRM backend only, as Mutter (`meta-wayland-drm-lease.c`): one global for the session's DRM device, advertised even with nothing to lease; absent nested and headless, so the golden list does not include it. A connected connector is for lease when the kernel marks it `non-desktop` (VR headsets) or `TUNA_DEBUG_LEASE_CONNECTORS` names it (Mutter's `MUTTER_DEBUG_LEASE_CONNECTORS`: colon-separated connector names; the `MUTTER_` name is not read, so a value set for GNOME cannot take a monitor off Tuna Desktop). Such a connector is never a desktop output; when every connected connector is for lease the session starts with no monitor, as Mutter runs. A monitor the display configuration switches off and marks for lease is for lease too, as in Mutter 51 (`is_connector_configured_for_lease`): `ApplyMonitorsConfig`'s `monitors-for-lease` (`a(ssss)`), saved as monitors.xml's `<forlease>`; `GetCurrentState` still lists it, with `is-for-lease` true, and a monitor for lease that is not disabled is refused. Unlike Mutter, a `monitors-for-lease` of another type is refused, not ignored, and such a monitor's CRTC is kept for its own lease. A configuration that stops offering a monitor or lights its CRTC withdraws it and ends its lease before the layout is tested. A lease takes per connector a CRTC no desktop output or other lease uses, its primary plane and, when there is one, its cursor plane, else `finished` (`meta-drm-lease.c` `find_resources_to_lease`); leased connectors are withdrawn and offered again when the client destroys the lease or closes the lease fd (the kernel's lease uevent; `update_leases`). Connector hotplug (udev change events) offers and withdraws connectors for lease, ending a lease whose connector went away (`update_connectors`), and desktop outputs follow the same events; no proof covers hotplug with a lease. What a lessee lit is switched off when its lease ends; display power saving and waking from sleep leave leased CRTCs alone, and a GPU reset ends every lease. A VT switch withdraws every connector and ends every lease, and activation offers them again. Clients get a non-master fd the compositor opens on the card itself, as Mutter does (the session user needs logind's uaccess ACL on the card); a binding that cannot get one stays pending without events until the session is next activated (Mutter's pending resources). Lease devices for a second GPU are not implemented. Vendored Smithay changes: `third-party/smithay/DRM-LEASE-PATCH.diff`. drm-smoke D-LEASE proves advertisement, the empty case and real leases on vkms, and D-LEASE-CONFIGURED a monitor configured for lease on two vkms outputs (emulated); leasing to a real headset is hardware-only |
| wp_security_context_manager_v1 | 1 | a sandbox engine (Flatpak) creates a listener; every client accepted on it joins the display tagged with the context (sandbox engine, app id, instance id: `ClientState::security_context`) until the engine closes the context's close fd. Such a client is refused every privileged global whatever else it is (layer-shell, the foreign toplevel list, input-method, virtual keyboard, `tuna_osk_input_v1`, `mutter_x11_interop`: `ClientState::privileged`), does not see the session lock, and does not see this manager, so it cannot nest. The published `sandboxed-app-id` stays the one read from the live peer, not the engine's claim (#1046) |
| ext_idle_notifier_v1 | 2 | idle and resumed from the clock org.gnome.Mutter.IdleMonitor keeps: every timestamped input event restarts it, and the notifications are checked on the same loop tick and deadline. `get_idle_notification` honours the idle inhibitors the idle lock honours (zwp_idle_inhibitor_v1 and org.gnome.SessionManager's idle flag): it never idles while one is held, an idle one resumes when one appears, and its timeout restarts when the last goes. `get_input_idle_notification` counts input alone (`crates/compositor/src/idle_notify.rs`, #1046) |
| wp_content_type_manager_v1 | 1 | the hint is kept per surface and applied on commit (`protocols::surface_content_type`); recorded for future VRR and frame scheduling, nothing acts on it yet (#1046) |
| wp_tearing_control_manager_v1 | 1 | beyond GNOME 51, opt-in: offered only with `TUNA_TEARING_CONTROL=1` on the native DRM backend, on a device that reports async page flips (`DRM_CAP_ATOMIC_ASYNC_PAGE_FLIP`, or `DRM_CAP_ASYNC_PAGE_FLIP` on legacy KMS), so the golden list does not include it. One object per surface (`tearing_control_exists`), hint double-buffered on commit, destroying the object reverts to `vsync` on the next commit. Only a buffer scanned out directly (`TUNA_DIRECT_SCANOUT=1`) is flipped async; composited frames never are, and a flip the kernel refuses is made a normal one. Presentation feedback of an async flip has no `vsync` flag. vkms has no async page flips (D-TEARING-CONTROL proves the global absent there); the tearing path is unmeasured until run on a physical GPU (#2660) |
| ext_foreign_toplevel_list_v1 | 1 | the supervised shell's alone, like layer-shell: window titles and app ids are published only to the shell and the portal picker (`docs/security-model.md`), so every other registry omits it and a blind bind is a protocol error. A handle per window in the window model, native and X11 alike, with its title and app id (empty when unknown), updated when either changes and `closed` when the window unmaps (#1046) |
| wp_alpha_modifier_v1 | 1 | the multiplier applies wherever a surface is drawn: Smithay's `WaylandSurfaceRenderElement`, which every surface draw goes through, multiplies it into the element's alpha (#1046) |

### Colour reference and source notices

The colour protocol, transform and representation reference is official
[Mutter 51.0, `138a14fbeef09d49ebf5be8a0cb83b042dd5c841`](https://gitlab.gnome.org/GNOME/mutter/-/tree/138a14fbeef09d49ebf5be8a0cb83b042dd5c841):
`src/wayland/meta-wayland-color-{management,representation}.c`,
`src/compositor/meta-multi-texture-format.c`, the `clutter/clutter/clutter-color-*`
implementation, and `src/backends/meta-color-device.c`. The retained
[native Marlin GNOME 51 identity](https://github.com/tuna-os/tuna-desktop/blob/main/tests/protocols/marlin-gnome51-source.json)
records the comparison image/package digests; it is a historical protocol
baseline, not an HDR/calibration measurement of this candidate.

Rust adaptations retain the original copyright notices in the corresponding
modules: Intel Corporation (2022), Red Hat (2023–2026), SUSE Software Solutions
Germany GmbH (2024), and Barco NV (2018, Niels De Graef). Mutter's Wayland and
multi-texture originals are GPL-2.0-or-later; the Clutter originals are
LGPL-2.0-or-later. The adaptations select GPL-3.0-or-later (LGPL v2 section 3
permits the GPL conversion), under the repository's [LICENSE](https://github.com/tuna-os/tuna-desktop/blob/main/LICENSE),
without warranty. The independently licensed vendored Smithay additions and
isolated patch records remain under its MIT terms; see
[`ROOST-PATCH.md`](https://github.com/tuna-os/tuna-desktop/blob/main/third-party/smithay/ROOST-PATCH.md).
`moxcms` 0.8.1, used to evaluate non-matrix ICC source profiles, is pinned by
Cargo.lock and licensed BSD-3-Clause OR Apache-2.0.

### Colour output and capture contract

Native ICC assignment and calibration require colord's daemon and
`org.freedesktop.ColorHelper`/`colord-session` activation; the compositor's
Mutter-compatible calibration API is not an obsolete `gcm-calibrate` launcher.
GNOME Settings' profile-view action separately requires `gcm-viewer`, supplied
by `gnome-color-manager`. Native package dependencies declare both consumers.

The native output path retains colord profile assignment, generated EDID/sRGB
device profiles, imported ICC profiles and calibration sessions. Assigned VCGT
curves reach the actual CRTC gamma ramp, separately from the output colour mode,
as in Mutter 51; Night Light is not a substitute for profile/calibration support.
That includes BT.2100 outputs: only the Night Light part of the white point leaves
their CRTC. While a calibration session is open on an output, its ramp is programmed
unscaled and neither the CRTC nor the renderer applies Night Light there. A ramp the
kernel refuses, or one lost to another VT, is programmed again on the next frame.
Connector removal/replacement revokes calibration immediately, and generation
fences prevent an older colord operation from restoring the previous sink's
assignment. Unchanged monitors retain their registrations.

`DisplayConfig` and `monitors.xml` carry default SDR and BT.2100 modes.
Native-SDR mode 2 remains unsupported rather than being advertised with an
incomplete asset-conversion path. HDR requires the intersection of checked CTA
BT.2020 RGB/PQ/type-1 capabilities, atomic connector properties and discovered enum
values, usable ≥10-bpc scanout, and successful FP16/ten-bit renderer probes.
The complete scene blends in extended-range sRGB/gamma 2.2 FP16, then converts
once to BT.2020/PQ. On BT.2100 outputs, Night Light applies in linear light
during that final output conversion (ahead of the BT.2020/PQ encode) rather
than via CRTC `GAMMA_LUT`/`CTM` or gamma-2.2 blending; the CRTC keeps the
assigned profile's VCGT at 6500 K. Screenshots and HDR/SDR screencasts remain
untinted. Output metadata, colorspace and bpc are staged with the
atomic framebuffer transaction; SDR clears HDR metadata. Failed admission or
commit retains/reverts the working configuration, and persistent confirmation
waits for an actual hardware commit. Resume restores connector signaling.

Screenshots declare their actual SDR BT.709 primaries/gamma-2.2 PNG encoding
(`cHRM` and `gAMA`, not a false sRGB or HDR tag). Default screencasts likewise
offer full-range BGRx/BT.709/gamma22 independently of the physical output's
profile or HDR state. Following Mutter's monitor-format policy, an active
qualified HDR monitor additionally offers a ten-bit BT.2020/PQ capture; window
and area streams remain SDR. The negotiated encoding drives a real FP16 render
and final output pass, not metadata attached to eight-bit SDR bytes.

The proof's same-source `tuna-color-cast-client` consumes both SDR and HDR
through native PipeWire. It validates the actual SPA Format event and mapped
frame, including range, matrix, primaries, transfer function and packed pixel
layout; it never injects colourimetry or converts pixels to make an assertion
pass. PipeWire 1.0's GStreamer format adapter
([upstream source](https://github.com/PipeWire/pipewire/blob/1.0.5/src/gst/gstpipewireformat.c))
does not map RGB colour fields, so its `GstVideoInfo` defaults cannot prove the
producer's gamma-2.2 state. `--cast-consumer` selects the native consumer path;
the installed DEV helper passes the exact same-source `/usr/libexec/tuna-colour/cast`.

The real pixel and DMA-BUF clients announce readiness only after holding their
unchanged buffers for 500 ms of actual `wl_callback.done` frame-clock time.
Their first callback alone can occur during the ordinary opening animation;
it does not promise a fully visible constant-colour scene. Receipts retain the
first/last callback timestamps, diagnostic frame count, original surface ID and
observed client PID/ELF hash. Capture still makes one
assertion at each existing pixel threshold and deadline: no expected-pixel
polling, capture retry, animation override or synthetic clock is used.

The opt-in Arch `TUNA_NATIVE_COLOUR_OUT` build-tail hook stages this consumer,
the native YUV/pixel callers and the exact compositor unit ELF in the original
primary package checkout with its compiler, flags, target directory and version.
The overlay receipt binds source hashes and pacman-owned Cargo/rustc/libstd,
and requires the primary compositor bytes to remain unchanged. An unset
destination leaves normal package building and package contents unchanged;
the separate DEV overlay is not a shipping package or release qualification.

EGL's YCbCr import hints do not include identity coefficients and permit driver
guesses when no hint is supplied. Applying an inverse matrix to an already
converted/clipped RGB sample cannot recover the original channels. Identity
YCbCr therefore uses zero-copy component views with retained texture lifetime
and synchronization, rejecting unsupported layouts/modifiers or failed imports.
The supported raw layouts are recorded in the vendor patch notes; this is not a
claim that every EGL driver can import them. Mutter 51.0's three
`identity_limited_to_rgb` assignments have unmatched opening parentheses;
Tuna uses the intended `(255/219) * (channel - 16/255)` expression and tests
distinct channels, range boundaries and alpha rather than matching that syntax
error or special-casing neutral fixtures.
Both the surface conversion shader and the final copy shader request highp
samplers only with `GL_FRAGMENT_PRECISION_HIGH`; older GLES2 SDR contexts keep
their original sampler declarations. Fragment highp is optional under
[GLSL ES 1.00 §§4.5.2–4.5.4 and §8](https://registry.khronos.org/OpenGL/specs/es/2.0/GLSL_ES_Specification_1.00.pdf).
Native HDR separately requires a successful high-precision arithmetic probe.

The private capture process disables core files for its entire owned descendant
tree. Native DMA-BUF diagnostics additionally bound backtraces and printed
values; raw core dumps are never qualification artifacts.
The independent GPL-3.0-or-later driver oracle,
[`r8-import.c`](https://github.com/tuna-os/tuna-desktop/blob/main/tests/color-dmabuf/r8-import.c), uses GBM/EGL/GLES and the
actual Linux DMA heap without Rust, Smithay, auxiliary samplers or colour math.
It compares ordinary uploaded RGBA, ordinary uploaded R8 and imported linear
R8 pixels with one shader while retaining every buffer/image/texture through
GPU completion. The uploaded R8 control uses the identical nonconstant red
values and checks all 64 RGBA pixels, distinguishing raw-channel sampling
from the DMA-BUF importer without bypassing the imported positive.
Its source, license, compiler/package identities and bounded GDB result accompany
the original device receipt. A fault in the Rust control alone does not prove a
driver cause; neither diagnostic can silently remove an existing required gate.

The import follows
[`EGL_EXT_image_dma_buf_import`](https://registry.khronos.org/EGL/extensions/EXT/EGL_EXT_image_dma_buf_import.txt):
`EGL_NO_CONTEXT`, a NULL client buffer, one R8 plane, byte offset zero and
eight-byte pitch for an 8×8 image, with explicit LINEAR modifiers checked
against the driver's non-external-only advertisement. A page-sized real
DMA-heap allocation is initialized between CPU WRITE START/END sync ioctls;
the producer mapping and fd are retained as well as the EGL/GL objects.
Successful image creation and binding do not establish successful sampling.
CI run `41275157224` on Ubuntu Noble's Mesa `25.2.8-0ubuntu0.24.04.4`,
llvmpipe/LLVM 20.1.2 and VKMS accepted that import, then faulted in a llvmpipe
worker at the first imported-R8 `glFinish`, after the RGBA control passed.
This failure precedes every auxiliary-sampler and YUV conversion operation.
One bounded local native run on Linux `6.8.0-147-generic`, VKMS and the same
runtime Mesa `25.2.8-0ubuntu0.24.04.4` additionally passed the uploaded R8
control (64 pixels, zero mismatches). GDB observed the driver's own
`PRIME_FD_TO_HANDLE` succeed with GEM handle 1, then its
`DRM_IOCTL_MODE_MAP_DUMB` return `-22` (`EINVAL`) three times for that same
handle before the imported-R8 draw faulted. The faulting byte load used a
NULL address. No extra application import, GEM-handle close or alternative
sampling path was introduced for that observation; core files were disabled.
[Mesa 25.2.8 KMS swrast](https://gitlab.freedesktop.org/mesa/mesa/-/blob/mesa-25.2.8/src/gallium/winsys/sw/kms-dri/kms_dri_sw_winsys.c)
imports a PRIME fd but later attempts that dumb-map ioctl, returning NULL on
failure; [`llvmpipe_resource_map`](https://gitlab.freedesktop.org/mesa/mesa/-/blob/mesa-25.2.8/src/gallium/drivers/llvmpipe/lp_texture.c)
stores the returned map as texture data. Both
[Linux 6.8](https://github.com/torvalds/linux/blob/v6.8/drivers/gpu/drm/drm_gem.c#L324-L328)
and [Linux 7.0](https://github.com/torvalds/linux/blob/v7.0/drivers/gpu/drm/drm_gem.c#L453-L457)
explicitly reject imported objects in the generic GEM dumb-map helper.
This establishes the local importer/kernel mapping blocker, not a compositor
lifetime defect or universal R8/YUV incapability. The CI crash is consistent
with that source path but its original receipt did not trace the ioctl.
The imported positive remains failed, not qualified. Missing formats,
samples, readbacks, captures or source/package/ELF admission are fatal in the
normal aggregate; a component compile or renderer name cannot qualify a route.
Ordinary software DRM presentation, colord and calibration remain required,
and the two normal Tuna GPU rows are unchanged.
[`fixture-incompatibility.json`](https://github.com/tuna-os/tuna-desktop/blob/main/tests/color-dmabuf/fixture-incompatibility.json)
preserves the original fatal assertion and source/log/artifact identities as
a classified imported-GEM/MAP_DUMB fixture incompatibility, never as a pass,
generic unsupported-R8 verdict, production blacklist or capture fallback.

Each colour claim runs where the platform can prove it:

| Claim | Lane | Buffers |
|---|---|---|
| `D-COLOR-YUV`: all eleven formats as raw component views, identity full/limited, alpha/layout boundaries, NV12 sampling and negative controls | `drm-smoke`, [`tuna-color-yuv-proof`](https://github.com/tuna-os/tuna-desktop/blob/main/scripts/tuna-color-yuv-proof) | actual system DMA-heap dma-bufs on the runner's surfaceless llvmpipe |
| `D-COLOR-YUV-CAPTURE`: NV12/P010 × identity, BT.601/709/2020 full/limited and unset through live screenshot/PipeWire consumers | `drm-smoke`, same script | DMA-heap client buffers committed to the production compositor on Xvfb/EGL llvmpipe |
| `D-COLOR-VIRGL`: production FP16 blending and ten-bit PQ readback on the virgl GL ES context | `native-colour` (`marlin-vm` colour profile) | GPU-owned textures |
| `D-COLOR-CAPTURE` (virgl): supervised PQ/SDR/unmanaged screenshots and negotiated PipeWire frames of a nested compositor | `native-colour` | SHM client buffers composited on the virgl guest; the nested renderer's identity is not observed |

The runner has no render node, so Mesa's surfaceless and X11 platforms run
llvmpipe, which maps an imported dma-buf itself instead of going through KMS
swrast's dumb map; `TUNA_COLOR_EGL_SURFACELESS=1` selects that display for
the unit, and the receipt names the GL context, kernel and Mesa packages.
virgl cannot import DMA-heap buffers: Linux's
[`virtgpu_gem_prime_import`](https://github.com/torvalds/linux/blob/1e3b08de63274d0b009e99ef51cd6a9c0c6bf08c/drivers/gpu/drm/virtio/virtgpu_prime.c#L352-L353)
imports a foreign dma-buf only when `has_resource_blob && !has_virgl_3d`;
under virgl 3D it falls to
[`virtgpu_gem_prime_import_sg_table`](https://github.com/torvalds/linux/blob/1e3b08de63274d0b009e99ef51cd6a9c0c6bf08c/drivers/gpu/drm/virtio/virtgpu_prime.c#L383-L388),
which returns `-ENODEV` (run `46185190868`: "Failed to convert between dmabuf
and EGLImage" at the first NV12 import). Nor can a virgl GPU allocation stand
in for a multi-plane YUV buffer: for a classic, non-blob resource Mesa's
[`virgl_resource_from_handle`](https://gitlab.freedesktop.org/mesa/mesa/-/blob/mesa-26.0.0/src/gallium/drivers/virgl/virgl_resource.c#L851-L856)
discards the imported plane offset and stride, so a chroma plane at an offset
would sample the luma plane. The YUV claims therefore stay on the DMA-heap
lane and are not claimed for virgl.

The isolated `colour` guest route uses the shared VM producer and a dedicated
virgl device profile, not a second producer or a normal release-admission override.
Its fixed `init/start/state/ack/finish/cleanup/file` operations execute owned,
finite cases; artifact export cannot select arbitrary guest paths or commands.
The payload binds the original native Arch package to the same primary build
environment, source, unit/example ELFs and observed final image members.
`installed_signed_release_qualified=false` describes scope, not an admission
shortcut. Its `unit` case must name a virgl GL context; that observed unit GL
identity is separate from unobserved nested context identity, and a
successful probe must not invent a different process's renderer.

Capture's explicit `--host-wayland-socket` selects an actual Wayland host only
for compositor launch; proof clients still use their new private socket.
Default Xvfb/DRM fixture behavior is unchanged. The native PipeWire consumer
requires the actual negotiated BGRx SPA colour fields and reads raw pixels;
it neither injects colourimetry nor converts the captured bytes.
GNOME comparison waits for the actual nonroot GDM greeter principal and loaded,
notified Shell service, without assuming an account or service-instance name.

Qualification receipts must name the emulation and exact executable/source/image
identities. `D-COLOR-HDR`, `D-COLOR-HDR-KMS`, `D-COLOR-HDR-CAPTURE`,
`D-COLOR-HDR-NIGHT-LIGHT`, `D-COLOR-HDR-RESTART`,
`D-COLOR-HDR-HOTPLUG`, `D-COLOR-HDR-REJECT`, `D-SDR-SCANOUT`, `D-COLOR-YUV`, `D-COLOR-YUV-CAPTURE`, `D-COLOR-CAPTURE` and
`D-COLOR-GNOME` are executable pixel/consumer gates, not passes merely because
the scripts exist. The active-primary snapshot reports the actual XR30 or AR30
framebuffer and RGB channel bits, independently of the XR30 kernel writeback
self-test. Proof cancellation unwinds owned-process cleanup before unloading
its endpoint. Executables staged into the pinned Noble guest are built on its
Ubuntu 24.04 ABI baseline. Existing vkms/real-colord gamma readback remains separate.
This ABI-compatible CI-component proof is not native Noble package or signed
release qualification: the primary Noble Rust compiler is below the locked GTK
MSRV, and a foreign compiler does not repair that native package prerequisite.
Guest prerequisites use an authenticated immutable official archive snapshot.
Kernel ABI admission compares generated `UTS_RELEASE`, packaged `kernel.release`
and actual module vermagic with the running kernel, not the upstream Makefile's
base version; source and native package receipts are retained on failure.

The source `0854f3f0` immutable Noble component run loaded the real endpoint
and passed XR30 flip, composed writeback/fence/all pixels, PQ metadata and
eight-bit/non-PQ kernel rejection controls. Its production compositor then
faulted in llvmpipe before supervised capture readiness on Mesa
`25.2.8-0ubuntu0.24.04.4`; that failed userspace phase is neither HDR capture
qualification nor a generic driver-capability verdict. The kernel receipt
does not substitute for the still-required compositor pixel, capture and
native virgl/source/image gates.

The later `a023b59a8a2f4c724404fbc9037553a9b75bccf1` component run, before
the landed GDM51 policy merge, passed the unchanged SDR PNG/SPA pixel checks
but again faulted in the native Noble renderer. Its bounded GDB observation
retained a llvmpipe JIT `vpgatherdd` fault with a non-NULL sampling base; the
eight-frame main-thread trace did not reach the application caller and does
not establish a driver, import or lifetime cause. Exact source, executable
payload, guest identity and bounded trace are retained privately with raw
cores disabled. This remains failed HDR userspace evidence, not native
package, HDR capture or all-format qualification.

[ADR 0008 item 5](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0008-v1-beta-track-and-release-scope.md) permits the v1 row
to pass on actual named emulated-device evidence; physical HDR link quality,
instrumented calibration accuracy and physical hotplug remain unqualified until
measured in the post-v1 hardware support matrix. Virtual/SDR captures never
establish a physical HDR claim.

### xdg-activation policy

A token is valid only when the client that asks for it holds keyboard
focus and attaches an input serial. It works once, within 10 seconds.
A valid request focuses the window and raises it unless
`org.gnome.desktop.wm.preferences raise-on-click` is off (Mutter activates
these as `META_CLIENT_TYPE_APPLICATION`). This is Mutter's
focus-stealing prevention in its simplest form: a background app cannot
mint its way to the front. Like Mutter, the compositor keeps refused tokens
too: activating with one makes the window demand attention (when another
window covers it, or it is minimized or elsewhere), and the shell posts
GNOME's "“%s” is ready" notification (P-WM-13). A token the compositor
never issued, or one past its 10 seconds, is ignored.

### Explicit sync

`wp_linux_drm_syncobj_manager_v1` follows Mutter 51's
`meta-wayland-linux-drm-syncobj.c` (`crates/compositor/src/explicit_sync.rs`):

- **When it is advertised.** Once the renderer exists, on the DRM backend
  and nested alike (Mutter runs the same check for whatever renderer its
  backend has, with no environment or debug switch), in
  `meta_wayland_drm_syncobj_manager_new`'s order: the EGL display has
  `EGL_ANDROID_native_fence_sync`; the renderer's EGL device names a DRM
  render node, else its DRM node; that node opens read-write; it has
  `DRM_CAP_SYNCOBJ_TIMELINE`; `drmSyncobjEventfd` exists (a probe on
  handle 0 fails with `ENOENT`). The first missing piece is logged as
  `tuna-compositor: explicit sync disabled: <Mutter's reason>`; success as
  `tuna-compositor: explicit sync (linux-drm-syncobj v1) on <node>`.
  Software rendering and KMS-only devices have no timeline syncobjs: vkms,
  bochs and vgem report `DRM_CAP_SYNCOBJ_TIMELINE` 0 and
  `drmSyncobjEventfd` `EOPNOTSUPP` (checked locally). The drm-smoke stage
  D-SYNCOBJ asserts the global stays absent on vkms, where Mesa's software
  renderer already fails the first check (no
  `EGL_ANDROID_native_fence_sync`).
- **Errors.** `surface_exists` for a second syncobj surface,
  `invalid_timeline` for a syncobj fd the device cannot import, `no_surface`
  after the `wl_surface` is gone. At commit, in Mutter's order: a buffer
  that is not a dmabuf is `unsupported_buffer`, points or not; a dmabuf
  needs an acquire point (`no_acquire_point`) and a release point
  (`no_release_point`); on one timeline the acquire point must be below
  the release point (`conflicting_points`); a point with no buffer (or a
  null one) is `no_buffer`. The vendored Smithay carries this check
  (`third-party/smithay/DRM-SYNCOBJ-PATCH.diff`).
- **Acquire and release.** A commit is held until its acquire point
  signals, through the point's eventfd on the event loop (Mutter's
  transaction waits the same way); a point already signalled applies at
  once. A later commit on the surface, a null one included, waits behind a
  held one. The release point is signalled when the compositor lets go of the
  buffer. Destroying the surface (or disconnecting) discards its held commits
  and signals their release points at once, even if the syncobj surface was
  destroyed first.
- **Deviations.** Mutter posts `surface_exists` on the `wl_surface`; Tuna
  Desktop posts it on the manager, as the protocol defines the error. Mutter
  signals the release point with the GPU fence of the last frame that read
  the buffer; Tuna Desktop signals it from the CPU once the renderer has
  dropped the buffer. An invalid commit disconnects the client in both, but
  Mutter also skips applying it.
- **Not exercised without a GPU.** CI and the local machines have no
  timeline-capable device, so the advertised path, a real timeline import,
  the acquire wait and the release signal run only on hardware. To verify
  on a GPU session (Mesa radeonsi/iris, or NVIDIA 555 or newer): the
  compositor log shows `explicit sync (linux-drm-syncobj v1) on
  /dev/dri/renderD*`; `wayland-info` lists
  `wp_linux_drm_syncobj_manager_v1` v1; a Vulkan client through Mesa 24.1
  or newer's WSI (`vkcube`) or an X11 app under Xwayland 24.1 or newer
  animates without stalls or corruption, and `WAYLAND_DEBUG=1` shows
  `set_acquire_point` and `set_release_point` before each buffer commit,
  with no protocol error.

### Frame timing

presentation-time, fifo and commit-timing follow the frame path
(`crates/compositor/src/frame_timing.rs`):

- Feedback is taken from the surfaces a frame drew. On hardware it is
  marked presented at that output's page flip with the kernel's vblank
  time and sequence and Mutter's KMS flags (vsync, hardware clock,
  hardware completion). Nested, it is marked when the host takes the
  frame, timed by the compositor's clock, with no flags (Mutter's nested
  backends cannot vouch for the host either). A surface not drawn (a
  hidden workspace, the lock screen up) keeps its feedback until it is,
  or until a newer update discards it.
- Fifo barriers and commit timers advance once per refresh cycle (the
  primary output's page flip; nested, each frame) on every surface that
  receives frame callbacks, drawn or not, so a client on a hidden
  workspace never stalls.

### Suspended windows

The `xdg_toplevel` `suspended` state (xdg-shell v6) follows Mutter's
window suspend state (`update_suspend_state` in `src/core/window.c`,
`crates/compositor/src/suspend.rs`):

- A window is shown while a frame draws any of it: on the active
  workspace (or both during a workspace slide), not minimized, and not
  wholly under opaque windows; while the overview, the window switcher
  or a cast shows window clones, every window is. While the screen is
  locked none is (GNOME Shell hides its window group under the lock).
- A window not shown for 3 s (Mutter's `SUSPEND_HIDDEN_TIMEOUT_S`) gets a
  configure with `suspended`. It gets one without it as soon as it is
  shown again, before the frame that draws it (a culled window uncovered
  by a moving window is told right after that frame).
- Only a change of state is configured; a client older than v6 is never
  told, and keeps the hidden windows' frame callbacks.
- A hidden window gets frame callbacks about once a second; once told it
  is suspended, none, as Mutter sends hidden surfaces none, until it is
  shown again. A configure it has not acknowledged keeps full-rate
  callbacks meanwhile.
- `suspended_windows` in the compositor state lists the suspended
  windows.

Activation changes are configured the same way: a window losing focus
gets one configure, never a second identical one.

### Keyboard shortcuts inhibit

Tuna Desktop asks before letting a focused, mapped app take shortcuts. The GTK
shell shows a modal with Deny and Allow and explains Super+Escape.
Only Allow activates the inhibitor; Deny cannot be undone by refocusing.
Known desktop apps use GNOME's PermissionStore (`gnome` table,
`shortcuts-inhibitor` id, `GRANTED`/`DENIED` values), so remembered grants
skip the dialog. Unknown apps are never remembered. An unavailable store
opens the dialog. As in GNOME Shell (`APP_ALLOWLIST`), GNOME Settings is
allowed without a dialog or a stored verdict: it reads the chord of a
keyboard shortcut this way (V-STOCK-CUSTOM-SHORTCUTS). Background requests,
stale responses, destroyed surfaces and requests outstanding at lock or a
switch to another app fail closed.
The non-GTK fallback shell has no consent UI and keeps requests inactive.
Super+Escape always takes granted shortcuts back until the window is
focused again. `scripts/tuna-shortcut-proof` exercises Allow, Deny, refocus,
emergency restore, stale focus and lock through a real Wayland test client.

### Xwayland keyboard grabs

An X11 app that grabs the keyboard (`XGrabKeyboard`; virtual machine and
remote desktop viewers do) gets the same shortcut inhibition, without the
dialog, when Mutter 51 would grant it (`meta-xwayland-grab-keyboard.c`,
`meta-settings.c`):

- A rule is matched against the window's WM_CLASS class and instance as a
  GLib glob (`*` and `?`, whole name). Rules starting with `!` deny.
- The rules are Mutter's built-in list (`gnome-boxes`, `remote-viewer`,
  `virt-viewer`, `virt-manager`, `vinagre`, `vncviewer`, `Xephyr`),
  followed by `org.gnome.mutter.wayland xwayland-grab-access-rules`, read
  live with the focus settings.
- A deny match refuses. Otherwise the grab is granted when the client sent
  `_XWAYLAND_MAY_GRAB_KEYBOARD` for the window, or when an allow rule matches.
  Anything else is ignored.
- While the granted window has keyboard focus it gets every key, the
  shell's shortcuts included. Super+Escape ends the grab, until the app
  grabs again. Releasing the X11 grab or closing the window also ends it.
  The lock screen keeps its keys, as with the inhibit protocol.
- A grab is decided once, with the rules then in force: at the request,
  or when its X11 window is first known. Later rule changes do not affect it.

`xwayland-allow-grabs` (default false, read live) adds Mutter's focus lock
for override-redirect windows, which otherwise never take the keyboard
([`meta_xwayland_grab_should_lock_focus`](https://gitlab.gnome.org/GNOME/mutter/-/blob/51.0/src/wayland/meta-xwayland-grab-keyboard.c)):

- With the key true, a granted grab on an override-redirect window holds
  keyboard focus on it. The focused window does not change and may change
  underneath; it gets the keyboard back afterwards.
- The lock ends when the grab is released, the window unmaps or closes,
  Xwayland exits or Super+Escape is pressed. The lock screen, the overview,
  shell dialogs and menus, application popup grabs and the "not responding"
  dialog also end it, and keep their keys.
- With the key false, or for a denied window, the window takes no focus.

## GNOME D-Bus interfaces

GNOME's portal backend (xdg-desktop-portal-gnome) talks to GNOME Shell
and Mutter over D-Bus, not Wayland. Tuna Desktop serves those interfaces itself,
as niri does, so the stock portal works.

| Interface | Tuna Desktop | Notes |
|---|---|---|
| org.gnome.Shell.Screenshot | Screenshot, ScreenshotWindow | saves a PNG of the screen or the focused window; the name is left to a real GNOME Shell when one runs (nested preview) |
| org.gnome.Mutter.ScreenCast | CreateSession, RecordMonitor, RecordWindow, Start, Stop | monitor and window streams over PipeWire (BGRx, shared memory, up to 30 fps), adapted from niri; window streams follow resizes and end when the window closes |
| org.gnome.Mutter.DisplayConfig | GetCurrentState, ApplyMonitorsConfig | the portal's monitor picker and GNOME Settings' Displays panel (modes, refresh, scale, position, rotation, mirroring, disabling; Mutter 51 verify/temporary/persistent with confirmation) |
| org.gnome.Mutter.InputCapture | CreateSession, SupportedCapabilities; Session: GetZones, AddBarrier, ClearBarriers, Enable, Disable, Release, ConnectToEIS, Close; Activated, Deactivated, ZonesChanged, Disabled, Closed; org.gnome.Mutter.Clipboard on the session: Enable, Disable, SetSelection, SelectionWrite, SelectionWriteDone, SelectionRead; SelectionOwnerChanged, SelectionTransfer | the portal's InputCapture (Input Leap, Deskflow): pointer barriers on outer monitor edges, then pointer and keyboard go to the session's EIS receiver instead of clients until Release; installed portal only, never while locked (#1040, [input capture](https://github.com/tuna-os/tuna-desktop/blob/main/docs/input-capture.md)) |
| org.gnome.Shell.Introspect | yes | window list for the portal's window picker and running apps (with `sandboxed-app-id`) for its Background portal; desktop-portal callers only, like GNOME Shell (#61). As in GNOME 51, the same `/org/gnome/Shell/Introspect` object also answers under `org.gnome.Shell`, where xdg-desktop-portal-gnome's Background portal asks: the GTK shell relays it to the compositor, which admits the original caller with the same rule (#410) |
| org.tunaos.compass.Shell.Windows | Version 4: ListWindows, ActivateWindow, CloseWindow, WindowsChanged, ListWorkspaces, ActivateWorkspace; Version | Compass's window contract, which its GNOME helper extension serves inside GNOME Shell, served by the GTK shell at `/org/tunaos/compass/Shell/Windows` on `org.gnome.Shell` (#1687, [Compass integration](https://github.com/tuna-os/tuna-desktop/blob/main/docs/design/compass-integration.md#windows)). Windows come most recently used first, with `id`, `title`, `wm_class` (the app id), `focused` and `workspace`; the optional `pid`, `fullscreen` and geometry keys are left out. Activation and workspace switching go through the shell's normal focus path, and close sends `xdg_toplevel.close`. WindowsChanged is sent once per batch of compositor updates. Callers need the `list-windows` grant and are refused while locked ([security model](https://github.com/tuna-os/tuna-desktop/blob/main/docs/security-model.md#session-bus-interfaces)) |
| org.freedesktop.PolicyKit1.AuthenticationAgent | BeginAuthentication, CancelAuthentication | the GTK shell registers as this session's polkit agent (system bus, again whenever polkit restarts) and shows GNOME's Authentication Required dialog; passwords go to polkit's helper as libpolkit-agent-1 sends them: through `/run/polkit/agent-helper.socket` (socket-activated `polkit-agent-helper@.service`, polkit ≥ 127) first, else the setuid `polkit-agent-helper-1`. A wrong password restarts the conversation as GNOME does; a helper that fails before asking waits for Authenticate instead of respawning (#884) |
| org.gnome.Mutter.IdleMonitor | GetIdletime, AddIdleWatch, AddUserActiveWatch, RemoveWatch, WatchFired | the session's idle time and watches, served by the compositor; gnome-settings-daemon dims and blanks on it, and banners wait for an away user |
| org.gnome.Shell | ShowOSD, FocusSearch, ShowApplications, GrabAccelerator(s), UngrabAccelerator(s), AcceleratorActivated, AcceleratorDeactivated; Mode, OverviewActive, ShellVersion | served by the GTK shell: gnome-settings-daemon's media keys grab their keys here (the compositor keeps them from apps, in the action modes they ask for, the lock screen included) and show the volume and brightness OSD; GNOME's caller allowlist (Settings, media keys, the GNOME portal backend); a caller's grabs go when it leaves the bus. Grab flags `IGNORE_AUTOREPEAT` and `TRIGGER_RELEASE` are honoured (others refuse the grab): a held key's release reaches its caller as AcceleratorDeactivated, never across a lock or to a re-created grab. As Mutter's synchronous grab, a (un)grab call returns only once the compositor has installed the changed table (its `CommandResult`), so a key pressed after the reply meets it |
| org.gnome.keyring.SystemPrompter | org.gnome.keyring.internal.Prompter: BeginPrompting, PerformPrompt, StopPrompting; calls each client's org.gnome.keyring.internal.Prompter.Callback: PromptReady, PromptDone | served by the GTK shell as gnome-shell's keyring prompter (`components/keyring.js` on gcr's `GcrSystemPrompter`): password, new-password (with confirmation) and confirm prompts with the client's message, description, warning, choice and button labels in a system-modal dialog (layer-shell namespace `tuna-keyring-prompt`) over the dimmed screen. Passwords travel to the client only in gcr's `sx-aes-1` secret exchange. The name is taken without queueing (a name that is owned is left alone) and may be replaced; prompts are cancelled while the session is locked. Trust model: [security model](https://github.com/tuna-os/tuna-desktop/blob/main/docs/security-model.md#keyring-system-prompter-orggnomekeyringsystemprompter) |

Accelerator mutations are serialized: only their own request's
`CommandResult` commits the proposed grab table and completes the D-Bus
call. A denied or lost admission returns an error and cannot reappear in
a subsequent table; a denied ungrab keeps the installed owner. Internal
rebinding keeps the installed action callbacks until their replacement
is acknowledged, accepting either generation's already-emitted events
within the same control drain. Every full table, including one sent for
an external grab, retains an `Rc` snapshot of its actual internal callback
generation until its own result; maps are not copied per external call.
Request identities also retain the local control-connection generation:
if another send redials between GTK socket pumps, old-link calls fail,
while admissions already sent on the new link remain pending normally.

## Gaps against Mutter

From the GNOME 51 capture. The globals not listed here are offered at
GNOME's version.

| Protocol | GNOME 51 | Tuna Desktop | Why, and where tracked |
|---|---|---|---|
| zwp_linux_dmabuf_feedback_v1 scanout tranches | per-surface feedback adds a scanout tranche for a direct-scanout candidate (`meta_wayland_dma_buf_surface_feedback`) | only with `TUNA_DIRECT_SCANOUT=1` on the DRM backend: a surface that is all its output shows gets a tranche of the layouts both the renderer and the primary plane read, and keeps it until it leaves fullscreen or that output; else default feedback only | direct scanout is off by default and unmeasured on a GPU ([#1045](https://github.com/tuna-os/tuna-desktop/issues/1045)): while every surface is composited, the tranche would point clients at planes nothing uses. A version 3 global (no renderer device) carries none |
| gtk_shell1 | 7 | missing | not planned: GTK4 needs none of it on a GNOME session |

### Real clients

The protocols P-SY-06 names, each with the gate in which a real client uses
it. Being listed (G-WAYLAND-INFO) does not count as use.

| Protocol | Gate | What the client sees |
|---|---|---|
| dmabuf | V-SYNCOBJ | on a virtio GPU in the `marlin-vm` job, GBM buffers imported through feedback (v5) and legacy v3 are presented; the nested session renders in software and proves no import |
| xdg-activation | G-XDG-ACTIVATION | the focused client's token focuses another client's window, once; without a serial or focus the window demands attention |
| viewporter | G-VIEWPORTER | a cropped source fills a window of the viewport's size; the protocol's three errors |
| fractional-scale | S-FRACTIONAL | the output's scale in 120ths, and a buffer drawn at it shown pixel for pixel, at 1, 1.25, 1.5 and 2 |
| cursor-shape | G-CURSOR-SHAPE | the theme's shape drawn, animated, and a fallback for a missing one |
| idle-inhibit | G-IDLE-INHIBITOR | no idleness under a shown window's inhibitor; it lapses while minimized |
| presentation-time, fifo | G-FRAME-PACING | updates behind barriers each presented in turn; without barriers the superseded ones are discarded |
| keyboard-shortcuts-inhibit | G-SHORTCUT-CONSENT | the consent dialog's Allow and Deny, and Super+Escape |
| xdg-foreign | G-XDG-FOREIGN-V1 | handles exported through v1 and v2 parent another client's window until revoked |
| xdg-dialog | G-XDG-DIALOG | a modal dialog dims its parent and keeps its focus until no longer modal |

The G- and S- gates qualify the nested session, V-SYNCOBJ a second compositor
on a virtual GPU.

Some of these protocols also have a client run in the installed Marlin image's
login session, in the `marlin-vm` job's integration leg:

- V-PROTOCOL-CLIENTS runs the same probe client
  (`crates/compositor/examples/protocol-probe.rs`) there for xdg-foreign,
  presentation-time and fifo, idle-inhibit, xdg-dialog and xdg-activation.
- V-VIEWPORTER maps the same client's cropped viewport there and reads its
  pixels from the VM's scanout, after the protocol's three errors.
- V-SHORTCUT-INHIBIT runs G-SHORTCUT-CONSENT's client
  (`crates/compositor/examples/shortcut-inhibit-client.rs`) there and answers
  the consent dialog with real keys: Allow gives the client Super until
  Super+Escape, Deny does not, and the installed PermissionStore remembers
  both.
- V-SCALE-MIXED moves a GTK 4 window between outputs at 150% and 200% and
  checks the fractional scale it is told and the pixels shown.

Of the protocols in the table only cursor-shape is proven in the nested session
alone. The VM has a virtual GPU: direct scanout and physical GPUs are not
measured by any of these gates.

## Deliberate differences

- **xdg-decoration is absent,** as in Mutter. GNOME is client-side
  decorations only, and the golden test asserts the absence.
- **layer-shell is present,** unlike Mutter. Tuna Desktop's shell is a separate
  process and draws its panel, overview and banners through it. Only that
  supervised shell can see or bind it; applications cannot, so they have no
  more surface-placement reach than on GNOME.
- **security-context, ext-idle-notify, content-type, ext-foreign-toplevel-list
  and alpha-modifier are present,** though Mutter 51 advertises none of
  them (#1046). Smithay 0.7 implements them and they cost GNOME apps
  nothing: security-context lets Flatpak mark its clients so they are kept
  from every privileged global, idle-notify serves idle daemons from the
  idle clock GNOME's IdleMonitor already uses, content-type is only
  recorded, and alpha-modifier only changes how a client's own surface is
  blended. The foreign toplevel list is offered to the supervised shell
  only, so applications learn no more about other windows than on GNOME.

- **A held key stops repeating when the focus moves.** Mutter 51's seat
  goes on repeating it, so a version 10 client that takes the focus hears
  `repeated` for a key it was never sent as pressed. Tuna Desktop ends the
  repeat with the `leave`, as clients that repeat by themselves do, so a key
  held in one window never types into the next one or the lock screen.

The clipboard outlives the client that copied it, as Mutter's
`meta-clipboard-manager.c` keeps it. When a client sets the clipboard
(`wl_data_device` or data control), the compositor copies its most
preferred supported type in Mutter's order (images up to 200 MiB, plain
text up to 4 MiB; a larger copy is cut at the limit, as Mutter's is).
When that owner clears the clipboard, destroys its source or
disconnects, the compositor offers the finished copy, that one type
only, as its own selection. The primary selection is not retained, as in
Mutter. Unlike Mutter, a RemoteDesktop session's selection is not
copied (`crates/compositor/src/clipboard_manager.rs`, #1033).

`xdg_toplevel_icon_manager_v1` v1 accepts square SHM icons and sanitized theme names, applied on the next surface commit. PNGs live in a private, bounded compositor cache. X11 `_NET_WM_ICON` and legacy square TrueColor `WM_HINTS` pixmaps (24/32-bit color, optional 1-bit transparency mask) are read on a bounded worker for mapped window identities. Palette and unsupported visuals fall back to a generic app icon.
