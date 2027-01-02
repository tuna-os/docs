---
sidebar_position: 32
title: "Tuna greeter: the login screen on GDM's daemon"
---

Owner decision 2026-11-16 ([ADR 0008](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0008-v1-beta-track-and-release-scope.md)
item 6, epic [#1164](https://github.com/tuna-os/tuna-desktop/issues/1164)):
v1 replaces GDM's GNOME Shell greeter (`gnome-shell --mode=gdm`) with a Tuna
greeter and keeps GDM's daemon. GDM keeps PAM, seats, VT handoff, user
switching and session start. The greeter is `tuna-compositor --greeter`
running `tuna-greeter`, a GTK4/libadwaita client of GDM's greeter D-Bus API.
Parity bar: GDM 51's login screen. Rollout: replace
`org.gnome.Shell@gdm.service` on every TunaOS variant.

Sources read for this page (tags, not branches): GDM
[51.1.1](https://gitlab.gnome.org/GNOME/gdm/-/tree/51.1.1), gnome-shell
[51.1](https://gitlab.gnome.org/GNOME/gnome-shell/-/tree/51.1), gnome-session
main, and the installed files of `ghcr.io/tuna-os/marlin` (image
`44bcc7837e69`, built 2026-11-14: `gdm 51.1.1-1`, `gnome-shell 1:51.1-1`).

## How GDM 51 starts its greeter

1. `GdmLocalDisplayFactory` makes a display; `GdmLaunchEnvironment`
   (`daemon/gdm-launch-environment.c`) allocates a *dynamic* user
   (`gdm-greeter`, "GDM Greeter", from `GdmDynamicUserStore`; GDM 49 moved
   off the static `gdm` user) and opens a `GdmSession` for it with the
   daemon-only PAM service `gdm-launch-environment`.
2. It selects the session named `gnome-greeter`
   (`GDM_GREETER_SESSION`, hard-coded) of type `wayland`. GDM looks for
   `gnome-greeter.desktop` in `/usr/share/gdm/greeter/wayland-sessions/`
   first (`get_system_session_dirs`). Its `Exec=gnome-session --session
   gnome-login`.
3. The environment (`build_launch_environment`) is written to the greeter
   user's `~/.config/environment.d/gdm.conf`: `USER`/`LOGNAME`/`HOME`
   (`/run/gdm/home/…`), `SHELL=/sbin/nologin`, `GDM_VERSION`, `GDM_SEAT_ID`,
   `XDG_CONFIG_HOME`/`XDG_STATE_HOME` under `/var/lib/gdm/<seat>/` (kept
   across boots so a11y settings persist), `DCONF_PROFILE=gdm`,
   `GVFS_DISABLE_FUSE=1`, `GIO_USE_VFS=local`, `RUNNING_UNDER_GDM=true`,
   `XDG_DATA_DIRS=/usr/share/gdm/greeter:<system dirs>` and
   `GDM_SUPPORTED_SESSION_TYPES` (`wayland:x11`, colon separated).
4. gnome-session's leader starts `gnome-session@gnome-login.target`
   (`gnome-login.session`: `Kiosk=true`). GDM installs the drop-in
   `/usr/lib/systemd/user/gnome-session@gnome-login.target.d/gnome-login.session.conf`:
   `Requires=gnome-session-basic-services.target` and
   `Requires=org.gnome.Shell@gdm.service`. The basic services are the
   settings daemon plugins A11ySettings, Keyboard, MediaKeys, Power, Rfkill,
   Sharing, Smartcard and UsbProtection.
5. `org.gnome.Shell@.service` runs `gnome-shell --mode=%i` as `Type=notify`,
   `Before=gnome-session-initialized.target`, `OnFailure=` the session
   shutdown. GNOME Shell signals `READY=1`, calls GDM's
   `Manager.RegisterSession` at startup and `RegisterDisplay` once the login
   screen is up (`js/ui/main.js`, `js/misc/loginManager.js`).

### Integration point (chosen)

Replace the vendor drop-in by name in `/etc`:
`/etc/systemd/user/gnome-session@gnome-login.target.d/gnome-login.session.conf`
with `Requires=gnome-session-basic-services.target` and
`Requires=tuna-greeter.service`. Drop-ins of the same name mask each other
along the unit search path, first directory wins (systemd.unit(5); checked
with a probe unit), and dependency lists cannot be emptied by another
drop-in, so a same-name replacement is the only override that removes the
shell. It keeps everything else of GDM's design: the `gnome-greeter`
session, gnome-session's leader and `gnome-login` target, the settings
daemon plugins, and GDM's own restart of a failed greeter.

Why `/etc` and not a vendor directory: the same name under
`/usr/lib/systemd/user` is GDM's own file (a package conflict).
`/usr/share/systemd/user` (`$XDG_DATA_DIRS/systemd/user`) precedes
`/usr/lib/systemd/user` and would override it, but the package would then
switch the login screen of every system it is installed on, including the
stock-GNOME reference fixtures (`vm-lane/Containerfile.reference`), the
preview image and Ubuntu installs of the `.deb`. So every package format
ships the replacement inactive, as
`/usr/share/tuna-desktop/greeter/gnome-login.session.conf` (source
`share/greeter/`), beside `/usr/lib/systemd/user/tuna-greeter.service`
(`share/systemd/user/`) and `/usr/bin/tuna-greeter`. TunaOS images enable
it: tunaOS's `tuna-greeter` hook (vendored in `vm-lane/tunaos/`) copies it
to `/etc` after checking that it equals GDM's drop-in with only the shell
requirement replaced, and replaces the old `tuna-gdm-theme` GNOME Shell
stylesheet hook. GDM 48 and older (Debian trixie) start the shell through
`session.conf` instead and keep GNOME Shell's greeter.

Rejected:

- Overriding `org.gnome.Shell@gdm.service`'s `ExecStart=`: the unit keeps
  GNOME Shell's name, `AssertEnvironment` and `ExecStopPost`, and confuses
  every reader.
- Masking `org.gnome.Shell@gdm.service`: a masked `Requires=` fails the
  target, and the greeter never starts.
- A different `gnome-greeter.desktop`: the file belongs to the `gdm`
  package (package conflicts) and the session name is compiled into GDM.

`tuna-greeter.service` (`share/systemd/user/tuna-greeter.service`):

```ini
[Unit]
Description=Tuna Desktop login screen
OnFailure=gnome-session-shutdown.target
OnFailureJobMode=replace-irreversibly
CollectMode=inactive-or-failed
RefuseManualStart=on
RefuseManualStop=on
After=gnome-session-manager.target
Requisite=gnome-session-initialized.target
PartOf=gnome-session-initialized.target
Before=gnome-session-initialized.target
AssertEnvironment=XDG_SESSION_TYPE=wayland
AssertEnvironment=RUNNING_UNDER_GDM=true

[Service]
Slice=session.slice
Type=simple
ExecStart=/usr/bin/tuna-compositor --greeter
ExecStopPost=-systemctl --user unset-environment WAYLAND_DISPLAY DISPLAY
Restart=no
TimeoutStopSec=5
OOMScoreAdjust=-1000
```

`AssertEnvironment=RUNNING_UNDER_GDM=true` keeps the greeter out of user
sessions (for instance, if GDM falls back to `gnome-login` when an
account's saved desktop was removed and `FallbackSession` was not set).
GDM sets that variable only for its greeter and initial-setup sessions.
A failed assertion does not trigger the service's own `OnFailure=`;
instead, the drop-in `share/greeter/gnome-login.session.conf` makes
`gnome-session@gnome-login.target` `Requires=tuna-greeter.service`, so
the failure propagates to the target, whose
`OnFailure=gnome-session-shutdown.target` ends the mistaken session at
once. GDM does not retry the automatic login, and the user lands on the
real greeter. `tuna-initial-setup.service` carries the same
`AssertEnvironment` guards. `tuna-compositor --greeter` writes
`READY=1` to `NOTIFY_SOCKET` once, when the greeter's layer first maps
(`G-GREETER-READY`), but the unit is `Type=simple`, so systemd does not
wait for it: units ordered after the greeter start once it is launched,
not once the login screen is up.

### GNOME Initial Setup (#1430, #1442)

GDM starts GNOME Initial Setup on a system with no account, as its own
gnome-session session run by the `gnome-initial-setup` user, which polkit
lets create accounts. gnome-initial-setup 51 installs
`/usr/lib/systemd/user/gnome-session@gnome-initial-setup.target.d/gnome-initial-setup.conf`
requiring `org.gnome.Shell@initial-setup.service` and `gnome-initial-setup.service`.
An image without GNOME Shell replaces that drop-in by name in `/etc` with
`share/initial-setup/gnome-initial-setup.conf` (installed inactive as
`/usr/share/tuna-desktop/initial-setup/gnome-initial-setup.conf`). The
replacement needs `tuna-initial-setup.service` instead, which runs
`tuna-compositor --initial-setup`. gnome-session starts gnome-initial-setup
itself as an ordinary window.

The compositor applies the login screen's restrictions: no lock, overview,
Super, hot corner or shell gestures. It also refuses a `ToggleOverview` from
its client. It supervises `tuna-greeter` with `TUNA_GREETER_MODE=initial-setup`,
and the greeter then draws only the panel of GNOME Shell's `initial-setup`
mode (`crates/greeter/src/initial_setup.rs`). A full shell would give the privileged user a launcher and
a terminal, which GNOME's mode does not give.

gnome-initial-setup does the login itself: it opens a GDM channel when it
starts, and "Start Using" verifies the new account's password there and
calls `StartSessionWhenReady`. The panel opens no channel. It does call
`RegisterSession` and `RegisterDisplay` when it maps, as GNOME Shell does in
every mode. Without the registration, GDM 51 marks the initial-setup display
failed when it reaps it ("Session never registered") and starts a login
screen over the new user's session, which asks for the password again
(#3586).

The panel follows gnome-initial-setup 51.1's
[`data/initial-setup.json`](https://gitlab.gnome.org/GNOME/gnome-initial-setup/-/blob/51.1/data/initial-setup.json).
gnome-shell 51.1 loads that file over its `restrictive` mode
([`js/ui/sessionMode.js`](https://gitlab.gnome.org/GNOME/gnome-shell/-/blob/51.1/js/ui/sessionMode.js)
`_loadMode`):

```json
{ "hasWindows": true, "components": ["networkAgent"],
  "panel": { "left": [], "center": [], "right": ["a11y", "keyboard", "quickSettings"] } }
```

So the panel has no Activities and no clock. At the right it has the
accessibility indicator, the keyboard indicator and quick settings, in that
order. The `restrictive` mode gives no overview, run dialog, workspaces,
notifications or window menus, and `allowSettings` is false. Thus the menus
have no Accessibility Settings and no Settings button.
gnome-initial-setup's dconf defaults set `always-show-universal-access-status`,
`disable-lock-screen`, `disable-log-out` and `disable-user-switching`.

Tuna's panel is a layer surface across the top, `PANEL_HEIGHT` (32 px)
tall. The compositor keeps that strip out of maximized windows, so the
gnome-initial-setup window fills the screen below the panel. The panel
takes the keyboard only on a click, and gnome-initial-setup keeps the focus
otherwise. It uses the login screen's chrome with no prompt:

- **Accessibility:** the login screen's menu of ten toggles, behind
  `ATIndicator`'s panel icon (`accessibility-menu-symbolic`). The indicator
  shows while `always-show-universal-access-status` is set or a toggle is
  on, as `_syncMenuVisibility` does. The effects are the login screen's.
  Screen Reader starts the compositor's trusted Orca. Zoom, Visual Alerts
  and the keyboard aids go to the compositor. High Contrast and Large Text
  restyle the panel and set their keys. gnome-initial-setup is a GTK
  application and follows those keys itself.
- **Keyboard:** the login screen's input-source indicator.
- **System:** the login screen's quick settings: battery, network and
  logind's power actions on hardware. Restart… and Power Off… open the
  end-session dialog on a full-screen layer of its own.
- **Super+Alt+S** (gsd-media-keys' `screenreader`, every action mode)
  flips `screen-reader-enabled`. The greeter asks the compositor for that
  grab in both of its modes. Thus the login screen has the key too.

Nothing in the greeter starts a program: the crate test
`nothing_in_the_greeter_starts_a_program` rejects every process or
application launch API in its sources. G-INITIAL-SETUP-NO-LAUNCH checks a
live session (see Proof).

If the panel's restart budget runs out, the session continues. The
compositor does not end the session, and does not cover gnome-initial-setup
with its "shell absent" overlay. At the login screen, an exhausted greeter
still ends the session so that GDM restarts it.

GNOME's `initial-setup` mode keeps the shell's on-screen keyboard
(`keyboard.js` `KeyboardManager`), which types into gnome-initial-setup
(#1503). The panel does the same with the shell's session keyboard
(`tuna_osk::session::SessionKeyboard`): `screen-keyboard-enabled` (the
menu's Screen Keyboard) or touch-mode auto-show enables it, it opens on
the compositor's input-method focus (`OnScreenKeyboard`), and its keys
type into gnome-initial-setup's fields, password fields included, through
the compositor (`OskInput`), as a layer surface that never takes the
keyboard. The login screen's keyboard types only into its own prompt.

Other greeters: no other greeter in the wild uses GDM's greeter API (LightDM
and greetd greeters speak their own daemons); GDM's only other client of
the same session-file seam is `gnome-initial-setup`
(`gnome-initial-setup.desktop`, its own `gnome-session` session).

## The greeter D-Bus API

### Opening the channel

`org.gnome.DisplayManager` on the **system** bus,
`/org/gnome/DisplayManager/Manager`, interface
`org.gnome.DisplayManager.Manager`:

| Method | |
|---|---|
| `OpenSession() → s address` | Only from a process of the display's greeter session and only from its `allowed_user` uid; refused once a user session runs on the display ("Can only be called before user is logged in"). |
| `OpenReauthenticationChannel(s user) → s address` | The unlock dialog's channel, and the login screen's for user switching: from a login screen GDM grants it only for a user whose session runs (`gdm_session_start_reauthentication` on that session) and answers `AccessDenied` otherwise ("Login screen only allowed to open reauthentication channels for running sessions"). A conversation verified there makes GDM activate the user's session (`switch_to_compatible_user_session`) and close the channel. |
| `RegisterSession()`, `RegisterDisplay()` | The greeter is up; GDM ends plymouth. |

The address is a `GDBusServer` per `GdmSession`
(`gdm_dbus_setup_private_server`): `unix:dir=/run/gdm/dbus` (mode 0711), the
socket made 0666, EXTERNAL authentication, and `allow_user_function`
accepts only the session's `allowed_user`. There is no
`GDM_GREETER_DBUS_ADDRESS` variable: libgdm always asks `OpenSession`. The
client connects peer to peer (`G_DBUS_CONNECTION_FLAGS_AUTHENTICATION_CLIENT`,
no message bus, no bus names) and uses the object
`/org/gnome/DisplayManager/Session`.

### `org.gnome.DisplayManager.UserVerifier`

| Member | |
|---|---|
| `EnableExtensions(as)` | Export `UserVerifier.ChoiceList` (`SelectChoice(s service, s choice)`, signal `ChoiceQuery(s service, s prompt, a{ss} list)`) and/or `UserVerifier.CustomJSON` (`Reply`, `ReportError`, signal `Request(s service, s protocol, u version, s json)`, used for web login and passkeys). Unknown names are ignored. |
| `BeginVerification(s service)` / `BeginVerificationForUser(s service, s user)` | Start a PAM conversation. GDM 51 refuses services with `/`, not starting with `gdm-`, or daemon-only (`gdm-autologin`, `gdm-launch-environment`). The reply waits until the worker started. |
| `AnswerQuery(s service, s answer)` | Answer the outstanding `InfoQuery`/`SecretInfoQuery`. |
| `Cancel()` | Replies at once; GDM's manager then resets the session from an idle (`queue_session_reset`): `Reset` is emitted, every conversation stops at once with no `ConversationStopped` for a worker still running (`stop_all_conversations` drops its child watch), and the selected session and user are forgotten. A begin GDM takes before that reset is lost to it, so the greeter sends nothing after a `Cancel` until its `Reset`, and the `Reset` ends every begin on the channel. On a re-authentication channel the cancel closes the channel instead. |
| signals `ConversationStarted(s)`, `ConversationStopped(s)`, `ReauthenticationStarted(i)` | |
| signals `Info(s service, s text)`, `Problem(s service, s text)` | PAM_TEXT_INFO / PAM_ERROR_MSG and GDM's own failure text. |
| signals `InfoQuery(s service, s query)`, `SecretInfoQuery(s service, s query)` | PAM_PROMPT_ECHO_ON / OFF. |
| signal `Reset()` | |
| signal `ServiceUnavailable(s service, s message)` | Service missing or `PAM_MAXTRIES`; followed by `VerificationFailed`. |
| signals `VerificationFailed(s)`, `VerificationComplete(s)` | Failure is `Problem` (or `ServiceUnavailable`) + `VerificationFailed` + `ConversationStopped`. In login mode `VerificationComplete` comes after the PAM session opened. |

Services gnome-shell 51 uses: `gdm-password`, `gdm-fingerprint`,
`gdm-smartcard` (`authServicesLegacy.js`), or `gdm-switchable-auth` for SSSD
switchable auth (`authServicesSSSDSwitchable.js`, `enable-switchable-authentication`).
GDM 51.0: fingerprint no longer logs in, it only re-authenticates.

### `org.gnome.DisplayManager.Greeter`

| Member | |
|---|---|
| `SelectSession(s id)` | The session desktop file id; GDM 51.beta rejects path traversal. Refused once the session runs. |
| `SelectUser(s)`, `BeginAutoLogin(s)` (only the configured autologin user since 51.beta), `GetTimedLoginDetails() → (b, s, i)`, `StopConflictingSession()` | |
| `StartSessionWhenReady(s service, b start)` | After `SessionOpened`: start the opened session. |
| signals `SelectedUserChanged(s)`, `DefaultLanguageNameChanged(s)`, `DefaultSessionNameChanged(s)` (the user's saved session, else GDM's fallback; TunaOS sets `FallbackSession=tuna`), `TimedLoginRequested(s, i)`, `SessionOpened(s service, s session_id)`, `Reauthenticated(s)` | |

GDM 51 has no `RemoteGreeter` or `Chooser` interface any more (XDMCP is
gone); remote logins use `RemoteDisplayFactory` on the manager.

### How gnome-shell 51 drives it

`loginDialog.js` makes a `Gdm.Client`, enables both extensions, lists users
from `AccountsService.UserManager` (loaded, not system, not locked;
`user-added`/`-removed`/`-changed` keep it current), and on a click begins
`AuthPrompt.begin({userName})`. `authServices.js` starts every enabled
service with `BeginVerificationForUser`; `authPrompt.js` turns queries into
the entry (hidden for secret), `Info`/`Problem` into the queued message
(48 ms per character, at least 2 s, × `GDM_MESSAGE_TIME_MULTIPLIER`), and on
`VerificationFailed` counts failures against `allowed-failures` (default 3):
below it the prompt soft-resets for the same user, at it the dialog returns
to the user list. "Not listed?" asks "Username" itself and then begins for
that name. The session menu ("Login Options" → "Session Type") lists
`Gdm.get_session_ids()` and calls `SelectSession`; `DefaultSessionNameChanged`
moves its active item. `SessionOpened` → (conflicting-session check through
logind) → fade out → `StartSessionWhenReady(service, true)`.

## Login flows (gnome-shell 51.1, GDM 51.1.1)

What `userVerifier.js` (`ShellUserVerifier`), `authServices*.js`,
`authPrompt.js` and `loginDialog.js` do, and what the greeter does (sources
fetched at the tags; gnome-shell 51 has no `util.js` verifier any more, it
moved to `userVerifier.js` and the auth services):

- **Channels.** Every begin for a named user first asks
  `OpenReauthenticationChannel(user)` (`_getUserVerifierProxies`); on
  `AccessDenied` the conversation runs on the greeter's own channel.
  libgdm enables the ChoiceList and CustomJSON extensions on each channel
  it makes a UserVerifier proxy for, and asks `GetTimedLoginDetails` when it
  makes the Greeter proxy (GDM answers with `TimedLoginRequested`).
- **Auth services and mechanisms.** `AuthServicesSSSDSwitchable` comes
  first while `enable-switchable-authentication` is set (GDM's default):
  it begins `gdm-switchable-auth` and waits for SSSD's CustomJSON
  `auth-mechanisms` request (`{"authSelection": {"mechanisms": {…},
  "priority": […]}}`). A failed begin (the PAM service is missing: Arch's GDM
  ships no `gdm-switchable-auth`; GDM answers
  `SessionWorker.Error.ServiceUnavailable`, then `ServiceUnavailable`,
  `VerificationFailed`, `ConversationStopped`), or plain PAM messages before
  any JSON (pam_unix behind it), means `NOT_FOUND`: the roles cascade to
  `AuthServicesLegacy`, whose mechanisms are Password (`gdm-password`) and
  Smartcard (`gdm-smartcard`) as `enable-password-authentication` and
  `enable-smartcard-authentication` allow. Login Options' first section
  ("Login Options") lists the mechanisms; the selected one (else the first)
  is selected, which resets softly (`Cancel`, then the begin of its service).
  Only the selected service runs. A hard reset (back to the list) tries the
  switchable service again; a soft one keeps the selection.
- **Smartcard.** Smartcard is a mechanism like Password. gsd-smartcard's
  token insertion or removal (`smartcardManager.js` on the session bus)
  resets softly while Smartcard is selected, unless a PIN is being checked
  and a card is still in. GNOME 51 does not start `gdm-smartcard` on its own
  when a token appears (gnome-shell ≤ 46's `util.js` did); the greeter
  follows 51. With only Smartcard allowed and switchable auth off, no
  username is needed: the user list is skipped and `BeginVerification
  (gdm-smartcard)` lets the certificate name the user.
- **ChoiceList.** `ChoiceQuery(service, prompt, a{ss})` of the selected
  service shows as a titled list (`authList.js`); choosing answers
  `SelectChoice(service, key)`. It is a prompt step (Back from step 2
  soft-resets).
- **Web login (`eidp`) and SSSD's other mechanisms.** From SSSD's JSON the
  greeter draws GNOME's prompts locally and answers with a CustomJSON
  `Reply` (`{"authSelection": {"status": "Ok", "<id>": {…}}}`): password
  (`{"password"}`), smartcard certificates (one: its PIN; several: "Select
  Identity" then the PIN; none: "Insert Smartcard"; one with `usesKeypad`,
  which SSSD sends since 2.13.3 and gnome-shell reads after 51: its
  instruction alone, and the reply at once, as the reader takes the PIN),
  passkey (insert-key
  instruction, PIN with the attempts warning, touch instruction) and web
  login: the `initPrompt` button ("Log In"), then `webLogin.js`'s dialog
  (link prompt, a 150 px QR code of the URL, the URL without its scheme,
  "Login code: " and the code, Cancel and Done); Done replies `{}` and the
  dialog waits; `timeout` refreshes the mechanisms. `cancelRequested`'s
  steps back (dialog → button, PIN → certificate list, touch or waiting →
  soft reset) are the conversation's own; Back at the insert-key
  instruction or at a single PIN resets hard. The passkey reply carries
  the PIN with SSSD's `kerberos` and `cryptoChallenge`. GNOME 51 also
  restarts the passkey prompt when a FIDO2 token is plugged in or out
  (`fido2TokenManager.js`, udev `hidraw` with `ID_FIDO_TOKEN`); the greeter
  does not watch udev yet, so after the insert-key instruction the user
  goes Back and chooses again. A denied answer begins `gdm-switchable-auth`
  again with the same mechanism. `sssd_golden.rs` runs the requests SSSD and
  tuna-idbroker send (tuna-os/tuna-auth's golden files,
  `crates/greeter/tests/fixtures/authselection/`) through the prompt and
  compares its replies with the ones they accept.
- **Expired SSSD password.** SSSD reports expiry only as PAM text: with
  the password mechanism selected, `Info` "Password expired. Change your
  password now." shows and the following `SecretInfoQuery`s ("New
  Password", "Reenter new Password") are prompt steps answered with
  `AnswerQuery` on `gdm-switchable-auth`, not JSON (`_resettingPassword`).
- **Multi-step.** Any further `InfoQuery`/`SecretInfoQuery` (a 2FA code
  after the password) is the next prompt step of the shared AuthPrompt
  machine: the entry clears, shows the question (visible for `InfoQuery`)
  and Back returns to step 1 with a soft reset.
- **Timed login.** `TimedLoginRequested(user, delay)`: the user's row (or,
  with the user list disabled, the prompt) shows the countdown bar; over
  5 s the bar waits until nothing was touched for 5 s
  (`_TIMED_LOGIN_IDLE_THRESHOLD`), cancels an open prompt, then runs for the
  rest; any key or click starts it over; when it ends the greeter calls
  `BeginAutoLogin(user)` and starts `gdm-autologin`'s session on
  `SessionOpened`. Note GDM 51.1.1's `BeginAutoLogin` only admits the
  configured `AutomaticLogin` user (`gdm-session.c`), so timed login needs
  that user to be the automatic-login user as well.
- **Conflicting session.** On `SessionOpened(service, id)` logind's sessions
  are read; another graphical, active or online session of the same user
  opens "Session Already Running" (`conflictingSessionDialog.js`, with its
  four local/remote texts and the force-stop warning). Cancel resets (GDM's
  `Cancel` closes the opened session) back to the list; Force Stop calls
  `StopConflictingSession` and the session starts when logind removes the
  old one; after 60 s unanswered the dialog closes with "Login Attempt Timed
  Out" (a toast that, like GNOME's critical notification, stays until a user is chosen) and the prompt resets
  (GDM's `Cancel`) back to the list.
- **User switching.** The list rings users with a session (`logged-in`,
  libaccountsservice's count from logind; the row's accessible description
  is "Logged in"); a logged-in user's Login Options has no session type.
  Choosing one runs the conversation on the user's re-authentication
  channel; on success GDM switches to that session, no session opens and the
  greeter stays verified until its own logind session is active again,
  when the prompt resets (`_loginScreenSessionActivated`). Users whose
  session GDM does not manage (remote, or started elsewhere) get
  `AccessDenied`, log in on the greeter's channel and meet the conflicting
  session dialog.
- **Fingerprint: not applicable.** GDM 51.0 stopped logging in with
  fingerprint; it re-authenticates only. gnome-shell 51's login dialog makes
  its verifier with `reauthenticationOnly: false`, so
  `AuthServicesLegacy._connectFingerprintManager` never runs and Fingerprint
  is filtered out of the mechanisms, also on a user-switch re-authentication
  channel. The greeter matches: no `gdm-fingerprint` (the lock screen keeps
  its own fprintd path).
- **Desktop side (P-SY-12).** gnome-shell 51's `activateSwitchUser` locks
  and calls libgdm's `gdm_goto_login_session_sync`; GDM 51.1.1's
  `goto_login_session` (`common/gdm-common.c`) activates an existing
  `greeter`-class, non-closing `gdm-launch-environment` session on the seat
  with logind `ActivateSessionOnSeat`, and otherwise (on `seat0` only) calls
  `LocalDisplayFactory.CreateTransientDisplay`. `crates/shell-gtk/src/
  user_switch.rs` does the same calls in the same order; checked against
  51.1.1, no change needed.

## What GDM 51's login screen shows

- Background `#222226`, text `#fafafb` (`#lockDialogGroup`,
  `_login-lock.scss`), TunaOS tints it with the variant accent.
- Panel (`gdm` session mode): the clock in the middle; at the right the
  dwell-click, keyboard (input source) and quick-settings indicators
  (power, volume, network, a11y toggles); no activities, no overview.
- Centre: the user list (25em, 64px avatars, logged-in users ringed) and
  "Not listed?"; or the prompt (avatar 160px, name 20pt, Back, entry with
  the next arrow, caps-lock warning, message).
- Banner under the panel (`banner-message-enable`, `-text`, `-source`,
  `-path`), logo at the bottom (`logo`), bottom-right buttons: Login
  Options (auth mechanisms and session type) and the accessibility menu.
- Policy keys (`org.gnome.login-screen`): `disable-user-list`,
  `disable-restart-buttons`, `allowed-failures`, `enable-password-/
  fingerprint-/smartcard-/switchable-authentication`, banner and logo keys.
- Timed login, conflicting-session dialog, realmd login hint, web login.

## Architecture (this slice)

- `crates/compositor`: `--greeter` (`NestedSession::greeter`) and
  `--initial-setup` (the same, with `TUNA_GREETER_MODE=initial-setup` for
  the supervised greeter; see GNOME Initial Setup above). The
  supervised client is `tuna-greeter` (`TUNA_GREETER_BIN`, sibling, `PATH`)
  with the shell's restart budget; when the budget runs out the compositor
  exits non-zero so GDM's own greeter recovery restarts the login screen.
  No lock (idle, suspend and logind `Lock` are ignored: GDM's greeter dconf
  profile sets `org.gnome.desktop.lockdown disable-lock-screen`, so GNOME
  Shell's shield never locks the login screen), no overview or hot corner
  (`gdm` mode's `hasOverview`), no shell swipes, no startup
  overview, no user-settings upgrade. On DRM it imports `WAYLAND_DISPLAY` to
  systemd and D-Bus activation but starts no `tuna-session.target`, holds
  no leader FIFO and does not register with GDM: gnome-session leads, and
  the greeter registers itself. Outputs, input and the screen reader path
  are those of a user session. `READY=1` goes to `NOTIFY_SOCKET` once the
  greeter first maps.
- `crates/auth-prompt` (`tuna-auth-prompt`): the lock screen's GNOME
  AuthPrompt state machine and `PromptEntry` widget, moved out of
  `tuna-shell-gtk` so both screens share them. `Host::can_retry`
  (`_canRetry`) and `Effect::GiveUp` add the login screen's
  `allowed-failures`; the lock screen keeps the default (always retry).
- `crates/greeter` (`tuna-greeter`): `gdm.rs` (channel, signal parsing,
  calls; the session object's signals are subscribed through GDBus
  directly, because gio-rs 0.22's subscription aborts on the sender-less
  signals of a peer-to-peer channel), `channel.rs` (the greeter's channel
  and per-begin re-authentication channels, calls in order),
  `conversation.rs` (`ShellUserVerifier` and the auth services as the
  machine's `Host`: mechanisms, SSSD's JSON, ChoiceList; the JSON itself is
  parsed and answered by `crates/gdm/src/sssd.rs`, shared with the lock
  screen), `auth_ui.rs` (the choice list and web login's button and dialog
  with QR code, `choice_list.rs` and `web_login.rs` of `crates/auth-prompt`,
  shared with the lock screen),
  `timed_login.rs`,
  `conflict.rs`, `logind.rs`, `smartcard.rs` (gsd-smartcard tokens; in
  `crates/auth-prompt`, shared with the lock screen),
  `accounts.rs` (AccountsService list), `sessions.rs` (libgdm's session
  enumeration), `main.rs` (layer-shell window, pages, Login Options). The
  chrome around the prompt (`chrome.rs`): `input.rs` (input settings and
  the keyboard indicator),
  `quick.rs` and `power.rs` (quick settings, power menu, end-session
  dialog), `branding.rs` (banner and logo), `a11y.rs` (accessibility menu
  and its effects), `control.rs` (the compositor's control socket),
  `i18n.rs` (gnome-shell's catalogs). `initial_setup.rs` draws GNOME
  Initial Setup's panel from the same chrome. `build.rs` bundles the icons the
  greeter draws (the accessibility menu's, shared with the shell, and
  gnome-control-center's `org.gnome.Settings-accessibility-symbolic`).
- The AuthPrompt machine gained GNOME's non-entry steps (`Ask`: choice
  list, button, web login, answered through the same query sequence),
  `cancel_requested`, soft `restart`, and the entry area's visibility
  (`clear()` hides it until a question); of these the lock screen uses
  the choice list, the button and web login.
- `crates/osk` (`tuna-osk`): GNOME's on-screen keyboard, shared with the
  shell; the login screen uses its `PromptKeyboard`, which edits only the
  prompt, and GNOME Initial Setup's panel its `SessionKeyboard`, the
  shell's keyboard that types through the compositor. `tuna_shell_control::gsettings` (feature `gio`) and
  `tuna_magnifier::gsettings` (feature `gio`) read GNOME's input and
  magnifier settings for both the shell and the greeter.

## Services at the login screen

GNOME 51's login screen is `gnome-shell --mode=gdm` on Mutter. In
`--greeter` mode the compositor serves only what that has
(`crates/compositor/src/login_services.rs`); a refused service gets no bus
name and no object, and each refusal is logged once at startup
(`G-GREETER-SERVICES`).

| Service | Login screen | Why (GNOME 51 source) |
|---|---|---|
| `org.gnome.Mutter.DisplayConfig`, `IdleMonitor`, `ServiceChannel`, `ColorManager`, `org.freedesktop.a11y.Manager` (KeyboardMonitor) | served | Mutter 51.1 serves them in every mode |
| `org.gnome.Shell.Introspect`, `org.gnome.Shell.Screenshot` | served | gnome-shell keeps them, restricted to allowed callers (the compositor has equivalent caller checks) |
| `org.gnome.ScreenSaver` | served as GNOME's idle shield answers it: `GetActive`/`GetActiveTime` follow the shield, `SetActive(true)` activates it (curtain, beat, short fade, `ActiveChanged(true)`), `SetActive(false)` wakes the screen and deactivates it (`WakeUpScreen`, `ActiveChanged(false)`); `Lock` refused at once (`login_screen_saver.rs`; deviations below) | gnome-shell creates its screen shield in the `gdm` mode too (`main.js:237`, `LoginManager.canLock()`), and its activatable service forwards to the shield's `org.gnome.Shell.ScreenShield` (`shellDBus.js` `ScreenSaverDBus`), which wakes the screen on every `deactivate` (`screenShield.js` `_continueDeactivate`). Nothing owns `org.gnome.Shell` in Tuna's login session, so that service bails out and exits 0, and when it exits before its name request lands, dbus-broker keeps the activation pending (bus1/dbus-broker#209): gsd-power, gsd-usb-protection and xdg-desktop-portal-gtk's inhibit backend then waited 25 s, and the login screen with them |
| `org.gnome.Mutter.ScreenCast`, `RemoteDesktop`, `InputCapture` | refused | gnome-shell inhibits remote access in a mode without `allowScreencast` (`main.js`); the `gdm` mode has none |
| `org.gnome.SettingsDaemon.Color` | refused | GDM's login session starts no colour plugin |
| `org.gnome.SessionManager` | refused | gnome-session (`--session gnome-login`) owns it |
| `tuna-ibus-bridge` | not started | the login screen's sources are XKB layouts (deviation below) |

What the greeter itself reads, on the system bus unless noted:

| Service | For | GNOME 51 equivalent |
|---|---|---|
| GDM (`org.gnome.DisplayManager`), AccountsService | the user list and the conversations | `loginDialog.js`, libgdm |
| logind `CanSuspend`/`CanReboot`/`CanPowerOff`, `Suspend`/`Reboot`/`PowerOff` | the power menu and end-session dialog | `systemActions.js` through gnome-session |
| localed `X11Layout`/`X11Variant`/`X11Options` | the input sources | `keyboard.js` `InputSourceSystemSettings` |
| UPower `DisplayDevice` | the battery | `status/system.js` `PowerToggle` |
| NetworkManager | the network indicator and row | `status/network.js` |
| the compositor's control socket (`TUNA_CONTROL_SOCKET`) | `SetScreenReader`, `SetInputSettings`, `SwitchInputSource` | Mutter in-process |
| `$XDG_RUNTIME_DIR/tuna-magnifier.json` | Zoom | gnome-shell's magnifier in-process |

## The login screen's chrome

- **Panel** (`gdm` mode: `dwellClick`, `keyboard`, `quickSettings` at the
  right, the clock in the middle). The keyboard indicator ("Keyboard")
  shows the current source's short name, hides with fewer than two
  sources and lists them by their xkeyboard-config names; choosing one
  switches the compositor's layout. Quick settings ("System") show the
  battery (percentage and `battery-level-N` icon, the panel's power icon
  without a battery), the primary network connection
  (`network-offline-symbolic` when there is none), and the power
  button ("Power Off Menu": Suspend, Restart…, Power Off…).
  `disable-restart-buttons` hides all three, live, as `systemActions.js`
  does at the login screen. Restart… and Power Off… open
  `endSessionDialog.js`'s dialog: title, 60-second countdown (tens until
  the last ten), Cancel and the action, also taken when the count ends.
- **Accessibility menu** (the bottom-right group, after Login Options,
  `loginDialog.js` `A11yMenuButton`): two columns of GNOME's toggles in its
  order — High Contrast, Zoom, Large Text, Screen Reader, Screen Keyboard,
  Visual Alerts, Sticky Keys, Slow Keys, Bounce Keys, Mouse Keys — bound to
  their keys (the greeter user's, kept across boots by GDM). Their
  effects: Screen Reader → the compositor's trusted Orca
  (`SetScreenReader`); Zoom → the compositor's magnifier (the snapshot the
  shell also publishes); Screen Keyboard → the prompt's keyboard over the
  login screen; Large Text → `text-scaling-factor` 1.25 and the greeter's
  `gtk-xft-dpi`; High Contrast → the greeter's high-contrast style; Visual
  Alerts and the keyboard aids → the compositor (`SetInputSettings`).
- **Menu motion:** every menu, and the on-screen keyboard's popups, opens
  as GNOME's BoxPointer (`boxpointer.js`): it fades in, rises 6 px away from
  its arrow and grows from 96% over 150 ms, following `enable-animations`
  and `reduced-motion` live (`tuna_osk::boxpointer`, shared with the
  shell's menus). The menus also close as GNOME's (`BoxPointer.close`): GTK
  closes them at once, for focus and the accessible tree, and the
  compositor draws the last frame fading out, moving 6 px back toward the
  button and shrinking to 96% over 150 ms, under the same settings
  (`crates/compositor/src/menu_close.rs`). The extended-key popups of the
  login screen's on-screen keyboard close the same way, dropping toward
  their key, as GNOME's and the shell's session keyboard's do. Another menu
  taking over never makes that close fade-only (Reduced Motion still does).
  The prompt keyboard has no language menu.
- **Banner and logo** follow `org.gnome.login-screen` live: the banner
  shows `banner-message-text`, or with `banner-message-source` `file` the
  contents of `banner-message-path` (re-read when it changes); the logo is
  `logo` at its natural size at the bottom centre.
- **Accessible bounds:** the bottom button group is spaced by a 32px
  margin, not GNOME's padding. GTK 4.22 leaves a parent's CSS padding out
  of the accessible bounds of its children (`gtk_widget_accessible_get_bounds`
  is the widget's bounds in its parent, and AT-SPI adds these up), so screen
  readers and pointer tools would look 32px up and left of the buttons
  (G-GREETER-A11Y-MENU checks the reported right edge). The panel, user
  list, menus, end-session dialog and prompt entry are spaced the same way
  (GREETER-BOUNDS, [accessible bounds](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/accessible-bounds.md)).
- **Strings** are gnome-shell's msgids through gettext in gnome-shell's
  own domain (`i18n.rs`), so GNOME's catalogs translate them; the catalog
  dir is the first `XDG_DATA_DIRS` entry with a `gnome-shell.mo`.

### Deviations from GDM 51's login screen

- **Input sources:** GNOME's login screen uses localed's layouts only. The
  greeter uses the greeter user's `org.gnome.desktop.input-sources
  sources` when set and localed's otherwise, so a source chosen for the
  login screen stays across boots (GDM keeps the greeter user's
  settings). IBus engines are never used at the login screen (GNOME
  starts ibus-daemon there, but no IBus source is ever active).
- **Power:** GNOME asks gnome-session (`CanShutdown`, `Shutdown`, …), which
  asks logind; the greeter asks logind directly, with interactive
  authorization, as the login session has no inhibitors or other sessions
  of its own to show. Power actions exist on hardware only
  (`TUNA_SESSION_KIND=hardware`): a nested login screen's logind is the
  host's.
- **Quick settings:** the network row shows the primary connection only
  (no device toggles, Wi-Fi list or VPN); no volume, brightness,
  Bluetooth or dwell-click indicator yet.
- **Large Text and High Contrast** restyle the login screen itself (its
  own `gtk-xft-dpi` and high-contrast style); in GNOME, St and Mutter
  follow the keys globally. The login screen has no other clients.
- **Keyboard-toggled aids:** turning Sticky or Slow Keys on with the
  keyboard switches them in the compositor, but the greeter does not show
  GNOME's `kbdA11yDialog` or write the key back yet.
- **`org.gnome.ScreenSaver.Lock` fails at once.** GDM's dconf
  (`data/dconf/defaults/00-upstream-settings`) sets
  `org.gnome.desktop.lockdown disable-lock-screen`, so GNOME's shield
  `lock()` returns without showing a lock screen (`screenShield.js:667`)
  and `ScreenSaverDBus.LockAsync`, which replies on `lock-screen-shown`,
  never replies: gsd-power 51.1's synchronous `Lock` on lid close
  (`lock_screensaver`, `gsd-power-manager.c:1655`) waits out its D-Bus
  timeout. That is the 25 s stall class this service removes, so the
  compositor answers `NotSupported` at once instead, deliberately; the
  outcome (no lock at the login screen) is GNOME's.
- **Idle shield (#1382).** GNOME's login-screen shield fades to black on
  gnome-session presence idle (`screenShield.js` `_onStatusChanged`),
  cancelling the login dialog first (`_maybeCancelDialog`), and on
  `SetActive(true)` from inactive (which gsd-power sends on lid close with
  `lock-enabled` off, `gsd-power-manager.c:1646`): `ActiveChanged(true)`
  with `GetActiveTime` counting from the idle, on which gsd-power
  DPMS-blanks (`gsd-power-manager.c:2052`) through the compositor's
  existing `PowerSaveMode` path. `SetActive(true)` on an already-active
  shield is a no-op, as in GNOME (`_resetLockScreen` resets only a hidden
  shield). Input lifts the fade
  (`_onUserBecameActive`'s locked branch, `_isLocked` set by `showDialog`
  and never cleared at login): the shield stays active, the waking key
  reaching the focused login dialog while pointer and touch only lift the
  fade. Only `SetActive(false)` deactivates (`_continueDeactivate`'s
  greeter branch: `WakeUpScreen`, `ActiveChanged(false)`), and resume
  wakes an active shield. The fades follow the greeter user's motion
  policy (GNOME's `adjustAnimationTime`).

## Proof

`scripts/tuna-greeter-proof` (gtk-shell CI job, on the source build) runs
the real `tuna-compositor --greeter --screen-reader` nested on Xvfb with the
real `tuna-greeter`; GDM's daemon, AccountsService, logind (its sessions and
power calls), gsd-smartcard, localed (`us,de`), UPower (a 57 % battery) and
NetworkManager (wired) are `scripts/lib/tuna-gdm-mock.py` on a private
system bus (gsd-smartcard on the private session bus), serving the API
above with GDM 51.1.1's signal order and failure text, and a control
interface (`org.tuna.Proof.GdmMock`) the proof uses to insert the card or
the passkey (and touch it), install `gdm-switchable-auth`, set timed login,
add and delete users, end a user's sessions and close GDM's channels.
GDM 51.1.1's own `org.gnome.login-screen` schema (`scripts/lib`,
unmodified) is installed for the greeter, its keys are set with
`gsettings` on the keyfile backend, and the login screen runs as on
hardware (`TUNA_SESSION_KIND=hardware`, the mock's logind). Users are
chosen and passwords typed with real X11 keys, and the result is read back
through AT-SPI, the mock's call log, Orca's speech (speech-dispatcher's
generic module writing `spoken.log`, as `scripts/tuna-orca-speech-proof`)
and the compositor's state; `A-1-user-list.png`, `C-1-prompt.png`,
`F-0-chrome.png` and `P-1-policy.png` are the review shots against GNOME
51's login dialog, with `F-2-code.png`, `G-2-conflict.png`,
`G-3-timeout.png`, `H-1-insert.png`, `H-2-choice.png`, `I-2-web-login.png`,
`P-2-pin.png`, `P-3-touch.png`, `S-1-identity.png`, `X-2-new.png`,
`J-1-policy.png`, `K-1-timed.png` and `L-1-prompt-timed.png` for the flows.
Gates: `G-GREETER-READY`, `-USER-LIST`, `-NO-SHELL`, `-SERVICES`, `-IDLE-SHIELD`, `-LOGO`,
`-INPUT-SOURCE`, `-A11Y-MENU`, `-MENU-MOTION`, `-LARGE-TEXT`, `-OSK`, `-POWER`,
`-NOT-LISTED`, `-GIVE-UP`, `-SESSION`, `-WRONG-PASSWORD`, `-PASSWORD`,
`-START`, `-MULTISTEP`, `-SWITCH-RETURN`, `-CONFLICT`,
`-CONFLICT-TIMEOUT`, `-SMARTCARD`, `-CHOICE-LIST`, `-WEB-LOGIN`,
`-PASSKEY`, `-SSSD-SMARTCARD`, `-PASSWORD-EXPIRED`, `-POLICY-AUTH`,
`-TIMED-LOGIN`, `-TIMED-LOGIN-PROMPT`, `-SUPERVISION`. A second login
screen on the same mock then starts with `org.gnome.login-screen` set:
`G-GREETER-POLICY`, `-CAPS-LOCK`, `-LIVE-USERS`, `-RECONNECT`.
Last, `G-GREETER-I18N` starts a third login screen in `de_DE.UTF-8`
(built with `localedef` into a private `LOCPATH`, as the runners generate
only `C.UTF-8`, which ignores catalogs) with a fixture German
`gnome-shell.mo` that `msgfmt` compiles into the greeter's data dir, and
reads the translated "Not listed?" and "Accessibility" back through AT-SPI
(`G-1-i18n.png`); then `G-GREETER-HYGIENE`. `G-GREETER-ORCA` needs Orca 50
or later: the compositor starts Orca without `DISPLAY`, where Ubuntu
24.04's Orca 46 dies. The default run skips it and says so;
`scripts/tuna-greeter-proof --orca-only` (`G-GREETER-READY`, then
`G-GREETER-ORCA`) runs in the orca-speech CI job on its Orca 50, and the
parity ledger reads both jobs' assertions. The journey CI job runs the
default proof against the installed `.deb`'s own binaries
(`TUNA_PROOF_BIN_DIR=/usr/bin`, artifacts under `journey-artifacts/greeter`),
and the parity ledger requires the source and installed runs' gates to
pass. `scripts/ci-select-lanes` selects gtk-shell, journey and orca-speech
for the proof and its fixtures, and the core lanes plus orca-speech for
`crates/greeter` and the compositor's `login_services.rs`. Nested only: no
real GDM, PAM, SSSD, card reader, passkey, identity provider,
gnome-session or DRM. `scripts/check-deb-clean-install` (journey; unit
suite `scripts/lib/deb-clean-install-tests.py`) and arch-package's
installed smoke check the packaged layout: `tuna-greeter` runs
(`--version`) beside the compositor, the unit and the inactive drop-in are
installed, and no drop-in is installed at GDM's `/etc/systemd/user` path.

`scripts/tuna-initial-setup-proof` (gtk-shell CI job) runs `tuna-compositor
--initial-setup --screen-reader` and the real `tuna-greeter` nested in the
same way, with a GTK 4 window as gnome-initial-setup. G-INITIAL-SETUP
checks that `tuna-greeter` is the only client and that Super, the hot corner
and Super+L do nothing. The proof runs `scripts/lib/tuna-gdm-mock.py
--manager-only` on a private system bus, and G-INITIAL-SETUP-LOGIN requires
exactly one `RegisterSession`, one `RegisterDisplay` and no other GDM manager
call. It does not exercise gnome-initial-setup's real login hand-off under
GDM. G-INITIAL-SETUP-PANEL checks the panel's position,
the maximized window below it, its three buttons in GNOME's order, and the
indicator's visibility rule. G-INITIAL-SETUP-A11Y toggles each effect through
AT-SPI and presses Super+Alt+S with the window focused.
G-INITIAL-SETUP-OSK (#1503) clicks into a GTK 4 entry with Screen Keyboard
off (no keyboard), turns Screen Keyboard on from the menu, clicks into the
entry again and checks the session keyboard (`tuna-osk`) opens across the
bottom without taking the focus, that its keys type into the entry and
into a `GtkPasswordEntry`, and that turning the key off closes it.

G-INITIAL-SETUP-NO-LAUNCH opens every menu and presses Alt+F2, Super+A,
Super+S, Super+V, Ctrl+Alt+T and Super+Return. After that, no
process may start and no window or layer may map. No menu may offer
Activities, Settings, Lock, Log Out, Switch User or a text entry. The
orca-speech job runs `--orca-only` (G-INITIAL-SETUP-ORCA). There, Screen
Reader in the panel's menu starts Orca 50, which says "Screen reader on.".
Super+Alt+S then stops it and starts it again.

## Security model

- The greeter runs as GDM's dynamic greeter user and holds no secret beyond
  relaying an answer: the answer (password, code, PIN, or SSSD's JSON reply
  carrying one) goes straight from the entry to `AnswerQuery` or
  `CustomJSON.Reply` on GDM's channel, the entry is cleared, `Call`'s
  `Debug` redacts both and no trace prints them. PAM runs in GDM's session
  worker as root; the greeter never sees a PAM handle or a password hash.
- Only the greeter session's uid may `OpenSession` or connect to the
  channel (GDM's checks); a re-authentication channel is GDM's to grant,
  for a running session only. Only GDM's allowed `gdm-*` services start;
  the greeter asks for `gdm-password`, `gdm-smartcard` and
  `gdm-switchable-auth`, never `gdm-autologin` (GDM runs it after
  `BeginAutoLogin`, which it admits for the configured user only).
- `SelectSession` ids come from the session files GDM itself would accept;
  GDM validates them again (51.beta).
- The compositor admits layer-shell only to its supervised child, so no
  other client can draw over the login screen.

## Lifecycle

- Start: GDM → `gnome-session --session gnome-login` →
  `gnome-session@gnome-login.target` → `tuna-greeter.service` →
  `tuna-compositor --greeter` → supervised `tuna-greeter` → `OpenSession`,
  user list, `RegisterSession`/`RegisterDisplay`.
- Greeter crash: the compositor's overlay covers the screen and restarts
  it with backoff; the new process asks GDM for the channel again. Budget
  spent: the compositor exits non-zero, the unit fails, gnome-session shuts
  down, GDM sees the greeter session end and restarts the display (GDM's
  own limits apply; text consoles remain).
- GDM channel closed: the greeter asks for a new channel at once, then
  every second until it gets one; the begin owed a result is denied and the
  prompt begins again on the new channel (`G-GREETER-RECONNECT`). If
  `OpenSession` fails with `AccessDenied` (a non-greeter session), the
  greeter exits non-zero at once without retrying (`G-GREETER-ACCESS-DENIED`).
- Unoffered default session: if `DefaultSessionNameChanged` names a
  session not offered in Login Options (e.g. a removed desktop or
  `gnome-greeter`), the greeter selects `tuna` (or the sole offered session)
  via `SelectSession` (`G-GREETER-FALLBACK-SESSION`).
- Login: `VerificationComplete` → `SessionOpened` →
  `StartSessionWhenReady`; GDM starts the user session and stops the greeter
  session (SIGTERM to its process group).

## Parity checklist against GDM 51

| Area | GDM 51 | Tuna greeter now | Gate |
|---|---|---|---|
| User list from AccountsService, filtered like `UserList.addUser`, with avatars | yes | yes (`IconFile` avatars, live add/remove) | G-GREETER-USER-LIST, G-GREETER-LIVE-USERS; cargo: `a_readable_avatar_file_is_the_users_image`, `only_added_and_deleted_users_change_the_list` |
| Password through `gdm-password`, GNOME's prompt and messages | yes | yes (shared AuthPrompt machine) | G-GREETER-PASSWORD; cargo: `conversation::tests::*`, `gdm::tests::*` |
| Wrong password: GDM's problem shown, retry, `allowed-failures` back to the list | yes | yes | G-GREETER-WRONG-PASSWORD, G-GREETER-GIVE-UP, G-GREETER-POLICY; cargo: `a_host_done_trying_gives_up_once_the_problem_is_read`, `failure_then_stop_is_one_denied_result_and_counts` |
| "Not listed?" username entry | yes | yes | G-GREETER-NOT-LISTED; cargo: `a_typed_username_is_trimmed_and_matched_to_the_list` |
| Caps-lock warning under a secret question ("Caps lock is on") | yes | yes | G-GREETER-CAPS-LOCK; cargo: `the_caps_lock_warning_belongs_to_secret_questions` |
| Session type in Login Options, `DefaultSessionNameChanged` | yes | yes (re-selected after GDM resets; falls back to `tuna` when announced default is unoffered) | G-GREETER-SESSION, G-GREETER-FALLBACK-SESSION; cargo: `sessions::tests::*`, `unoffered_default_session_falls_back_to_tuna` |
| `StartSessionWhenReady` after `SessionOpened` | yes | yes (at once: GNOME's `AuthPrompt.finish` waits for queued messages first) | G-GREETER-START; cargo: `only_session_opened_starts_a_session_after_verification` |
| GDM's channel closes: reconnect, owed results denied | yes | yes (and `AccessDenied` on the first `OpenSession` exits without retrying; a later reconnect retries) | G-GREETER-RECONNECT, G-GREETER-ACCESS-DENIED; cargo: `wire_failures_and_disconnects_deny_what_is_owed`, `a_first_connect_denied_by_gdm_gives_up_but_a_reconnect_retries` |
| No overview, lock or panel layers; greeter supervised | yes (`gdm` mode) | yes | G-GREETER-NO-SHELL, G-GREETER-SUPERVISION; cargo: `the_login_screen_never_locks_and_has_no_overview`, `ready_is_sent_once_when_the_greeter_first_maps`, `greeter_flag_makes_a_login_screen_session`, `help_documents_greeter_mode`, `a_spent_greeter_budget_fails_the_unit` |
| Register session/display with GDM | yes | yes (the greeter; the compositor only publishes the display) | G-GREETER-READY (mock GDM); cargo: `the_greeter_publishes_only_its_display`; V-GDM-LOGIN once packaged |
| Banner (text and file), logo, `disable-restart-buttons` | yes | yes, read at start and followed live | G-GREETER-POLICY (at start), G-GREETER-LOGO, G-GREETER-POWER (live); cargo: `the_banner_shows_gnomes_text_or_file`, `the_logo_shows_only_when_named`, `disable_restart_buttons_hides_every_action_and_the_button` |
| `disable-user-list` | yes | read at start | G-GREETER-POLICY; cargo: `login_screen_keys_make_the_policy` |
| Wiggle, fades | yes | no | — |
| Idle shield: fade to black on presence idle, `ActiveChanged`, DPMS blank via gsd-power, wake on input | yes | yes (#1382): the prompt cancels on idle, the long fade goes active with `GetActiveTime` counting, input lifts the fade with the shield staying active (the waking key reaches the dialog), `SetActive(false)` wakes and deactivates | G-GREETER-IDLE-SHIELD, G-GREETER-SERVICES; cargo: `presence_idle_fades_to_black_then_activates`, `input_lifts_the_black_and_the_shield_stays_active`, `presence_idle_and_set_active_drive_the_bus`, `set_active_false_wakes_and_deactivates`, `the_login_screen_takes_the_name_and_refuses_a_lock` |
| Fingerprint | re-auth only in 51; not on the login dialog | not offered (as GNOME) | not applicable; see Login flows |
| Smartcard (`gdm-smartcard`, gsd-smartcard insertion, PIN) | yes | yes | G-GREETER-SMARTCARD; cargo: `smartcard_changes_restart_only_the_smartcard_mechanism`, `tokens_report_insertions_like_smartcard_manager` |
| Authentication policy keys (`enable-password-/smartcard-/switchable-authentication`, `allowed-failures`) | yes | yes (followed live) | G-GREETER-POLICY-AUTH; cargo: `password_policy_leaves_smartcard_without_a_username`, `the_schemas_defaults_are_the_default_policy`, `allowed_failures_leaves_at_least_one_try`, `failures_allow_one_try_and_mistyped_keys_read_as_zero`, `a_reset_lands_on_the_list_the_question_or_no_user` |
| ChoiceList | yes | yes | G-GREETER-CHOICE-LIST; cargo: `legacy_choice_lists_answer_with_select_choice` |
| Login Options' mechanisms (`_onMechanismsChanged`, `selectMechanism`) | yes | yes | G-GREETER-SMARTCARD, G-GREETER-POLICY-AUTH; cargo: `login_options_select_the_first_mechanism_and_start_it`, `no_mechanism_is_chosen_while_an_answer_is_checked` |
| Switchable auth, CustomJSON web login (`eidp`) | yes | yes | G-GREETER-WEB-LOGIN; cargo: `sssd_web_login_*`, `missing_switchable_service_cascades_to_password`, `plain_pam_on_the_switchable_service_is_not_sssd` |
| SSSD passkey (insert key, PIN with the attempts warning, touch) | yes | yes, but a FIDO2 token plugged in does not restart the prompt (no udev watch: Back and choose again) | G-GREETER-PASSKEY; cargo: `sssd_passkey_without_the_key_asks_for_it`, `sssd_passkey_pin_then_touch_replies_json`, `sssd_passkey_warns_only_of_its_last_three_attempts` |
| SSSD smartcard certificates ("Select Identity", PIN) | yes | yes | G-GREETER-SSSD-SMARTCARD; cargo: `sssd_smartcard_lists_certificates_then_asks_the_pin`, `golden_smartcards_ask_the_pin_and_name_the_certificate`, `a_keypad_*` |
| SSSD expired password (`_resettingPassword`) | yes | yes | G-GREETER-PASSWORD-EXPIRED; cargo: `an_expired_sssd_password_is_changed_through_pam_queries`, `only_the_password_mechanism_takes_the_expiry_notice` |
| Multi-step (2FA after the password, Back at step 2 soft-resets) | yes | yes | G-GREETER-MULTISTEP; cargo: `a_second_query_after_the_password_is_the_next_step` |
| Accessibility menu (bottom right, GNOME's ten toggles in order) and their effects: Orca, OSK, Zoom, Large Text, High Contrast, Visual Alerts, keyboard aids | yes | yes | G-GREETER-A11Y-MENU, G-GREETER-ORCA, G-GREETER-OSK, G-GREETER-LARGE-TEXT; cargo: `a11y::tests::*` (Screen Reader → `SetScreenReader`), `control::tests::*` (the control socket's frames and dial errors), `chrome::tests::*` (the prompt keyboard's focus and layout) |
| Super+Alt+S (gsd-media-keys' `screenreader`) | yes | yes (a compositor grab the greeter asks for) | G-INITIAL-SETUP-A11Y, G-INITIAL-SETUP-ORCA (the same code in initial-setup mode); cargo: `the_screen_reader_key_grabs_super_alt_s_in_every_mode`, `a_grabbed_accelerator_reaches_its_handler` |
| GNOME Initial Setup's session: the `initial-setup` mode's panel (accessibility, keyboard, quick settings), no launcher | yes | yes, with the session on-screen keyboard | G-INITIAL-SETUP, G-INITIAL-SETUP-LOGIN, G-INITIAL-SETUP-PANEL, G-INITIAL-SETUP-A11Y, G-INITIAL-SETUP-NO-LAUNCH, G-INITIAL-SETUP-OSK, G-INITIAL-SETUP-ORCA; cargo: `initial_setup::tests::*`, `the_on_screen_keyboard_hears_the_compositor_and_types_through_it`, `session::tests::*`, `initial_setup_supervises_the_greeter_as_a_panel_it_can_lose`, `a_session_without_an_overview_refuses_to_open_one` |
| Input sources before login (indicator, switching) | yes (localed) | yes (greeter user's sources, else localed's) | G-GREETER-INPUT-SOURCE; cargo: `input::tests::*`, `the_keyboard_follows_the_current_input_source` |
| Quick settings: battery, network, Suspend/Restart…/Power Off…, end-session dialog | yes | yes (hardware only; primary connection only; no volume) | G-GREETER-POWER; cargo: `power::tests::*` (`disable-restart-buttons`, `TUNA_SESSION_KIND`), `quick::tests::*` |
| Only the `gdm` mode's services | yes | yes | G-GREETER-SERVICES (every served and refused name); cargo: `login_services::tests::*` |
| Timed login (row countdown, key or click starts over; prompt countdown under `disable-user-list`) | yes | yes | G-GREETER-TIMED-LOGIN, G-GREETER-TIMED-LOGIN-PROMPT; cargo: `long_delays_wait_for_five_idle_seconds` |
| Conflicting session dialog | yes | yes (in-window dialog; the timeout notice is a toast) | G-GREETER-CONFLICT, G-GREETER-CONFLICT-TIMEOUT; cargo: `the_banner_names_who_and_where`, `an_unanswered_dialog_times_out_after_a_minute`, `a_closed_dialogs_timer_does_nothing`, `the_conflicting_sessions_end_starts_the_login_and_stops_the_timer` |
| User switching: logged-in ring, return to the running session | yes | yes | G-GREETER-SWITCH-RETURN; cargo: `access_denied_verifies_on_the_greeters_channel`, `a_replaced_reauthentication_channel_is_closed_but_never_the_greeters`, `a_closed_channel_is_the_greeters_or_a_users`, `begins_for_a_user_ask_for_the_users_channel_and_the_rest_follow`, `calls_go_out_one_at_a_time_in_order`, `begins_on_the_greeters_channel_select_the_session_again`, `access_denied_is_gdms_refusal_only`, `reauthentication_channels_are_opened_for_running_sessions_only`, `users_with_a_session_are_ringed`, `only_a_return_to_an_active_login_screen_starts_over` |
| Realmd login hint | yes | no | — |
| Translations (gnome-shell's catalogs and msgids) | yes | yes | G-GREETER-I18N (fixture catalog, `de_DE.UTF-8`); cargo: `i18n::tests::*` |
| Greeter on every variant, `org.gnome.Shell@gdm.service` gone | — | both packages ship it inactive beside the compositor; the VM lane's tunaOS layer enables it | `check-deb-clean-install` (journey), arch-package installed smoke, journey's installed-package greeter proof, V-GREETER-TUNA; V-GREETER-LIST, V-GDM-LOGIN, V-GDM-FALLBACK |
