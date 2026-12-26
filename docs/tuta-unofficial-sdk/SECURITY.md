---
sidebar_position: 3
title: "Security"
---

This SDK signs in to Tuta accounts and handles end-to-end encrypted mail. We
take security reports seriously. The shared process is the
[TunaOS security policy](https://github.com/tuna-os/.github/blob/main/SECURITY.md);
this page says what it means for this repository.

## Reporting a vulnerability

**Do not open a public issue or pull request for a security vulnerability.**
Use GitHub private vulnerability reporting on this repository:

1. Go to
   [Security advisories](https://github.com/tuna-os/tuta-unofficial-sdk/security/advisories/new)
   (**Security -> Report a vulnerability**).
2. Include the affected component (the `tuta-unofficial-sdk` crate,
   `tuta-helper`, the Android/JVM bindings, or a file in `sdk-patches/`), the
   affected version or commit, a minimal reproduction, the impact, and a
   suggested fix if you have one.
3. Keep the report open for follow-up questions until the finding is
   triaged.

The advisory is visible only to you and the maintainers.

We aim to acknowledge a report within 5 business days and to ship a fix
through the normal release pipeline. That is a target, not a guaranteed
response-time SLA. We prefer coordinated disclosure: give us a reasonable
window before publishing details.

## What must never go in a public issue

- Mail content, attachments, message bodies, subjects or recipient lists.
- Passwords, contact passwords, recovery keys, private or session keys, and
  wrapped key material.
- Session tokens, cookies, account identifiers, or anything captured from a
  real account.
- Exploit detail or a proof of concept for an unpatched finding.

Use synthetic values in anything public, including tests and fixtures.

## Scope

In scope: this repository's own code and the artifacts it builds, including
the Rust SDK crate, `tuta-helper`, the Kotlin bindings, our patches in
`sdk-patches/`, and the CI workflows.

Out of scope, and where those findings should go:

- **The Tuta SDK itself, Tuta's cryptography, the server or the account
  protocol.** This repository composes the official SDK and adds no
  cryptography of its own. Report these to Tuta through
  [https://github.com/tutao/tutanota/security](https://github.com/tutao/tutanota/security) (their
  [security policy](https://github.com/tutao/tutanota/security/policy));
  without a GitHub account, use the security-vulnerability topic on
  [https://tuta.com/support#security-vulnerability](https://tuta.com/support#security-vulnerability).
- **tutabridge**, whose `tutabridge-tuta` extensions and prepared SDK this
  repository pins. tutabridge has no documented private reporting route at
  the time of writing. Report the finding to its maintainer privately rather
  than in a public issue; if it also affects this SDK, open a private
  advisory here and we will help coordinate.
- **Third-party dependencies and build tools.** Report those to their own
  maintainers; a vulnerable dependency that this repository can fix by
  updating a pin is in scope here.

If you are not sure which layer a finding belongs to, report it privately
here. We would rather route it than have it disclosed in public.

## Automation note

Like the rest of TunaOS, this repository uses automated agents that open
issues and pull requests. Security findings should go through the private
channel above. Do not give an automated bot sensitive details in a public
issue.
