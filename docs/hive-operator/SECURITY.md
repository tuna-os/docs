---
sidebar_position: 3
title: "Security"
---

## Reporting a vulnerability

Do not open a public GitHub issue for a security vulnerability.

Report it privately through GitHub's private vulnerability reporting: open the repository's **Security** tab, choose **Advisories**, then **Report a vulnerability**.

Include the affected version or commit, the impact, and steps or a proof of concept to reproduce it, if you have them.

## Scope

hive-operator runs Kubernetes controllers with cluster-level access and manages fleet credentials and release scheduling. Report findings in the operator code, its manifests, and the published images (`ghcr.io/tuna-os/hive-operator` and `ghcr.io/tuna-os/hive-operator/hive-usage`). See [DESIGN.md](https://github.com/tuna-os/hive-operator/blob/main/DESIGN.md) for the security model of each controller.

Out of scope:

- Vulnerabilities in upstream Kubernetes, client-go, or the Go standard library. Report those to their maintainers.
- Issues in the Hive fleet infrastructure unless the operator is the attack vector.
