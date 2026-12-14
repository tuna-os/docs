---
sidebar_position: 3
title: "Security"
---

## Reporting a vulnerability

Do not open a public GitHub issue for a security vulnerability.

Report it privately through GitHub's private vulnerability reporting: open the repository's **Security** tab, choose **Advisories**, then **Report a vulnerability**.

Do not report through public issues, pull requests, discussions, or bot threads.

Include the affected version or commit, the impact, and steps or a proof of concept to reproduce it, if you have them.

## Supported versions

Only the `main` branch and the latest published image receive security fixes.

## Response

We acknowledge reports within 7 days. Fixes and disclosure are coordinated through GitHub Security Advisories.

## Redact sensitive data

Before sending logs, manifests, or output, remove tokens and API keys, shared auth state, kubeconfigs, and provider usage data.

## Scope

hive-operator runs Kubernetes controllers that manage fleet credentials and release scheduling. In the hive namespaces, its permissions include pod exec, Secret reads, and ConfigMap, CronJob and Deployment writes. Outside those namespaces, it can read Nodes, read and update its own `hive.tunaos.org` resources, write events in `default`, and keep its leader-election lease in `hive-system`. [Where the operator has authority](https://github.com/tuna-os/hive-operator/blob/main/README.md#where-the-operator-has-authority) in the README explains how the grant is split across the manifests. [DESIGN.md](https://github.com/tuna-os/hive-operator/blob/main/DESIGN.md) explains why usage collection runs as a read-only sidecar without credentials.

Report findings in the operator code, its manifests, and the published images (`ghcr.io/tuna-os/hive-operator` and `ghcr.io/tuna-os/hive-operator/hive-usage`).

Out of scope:

- Vulnerabilities in upstream Kubernetes, client-go, or the Go standard library. Report those to their maintainers.
- Issues in the Hive fleet infrastructure unless the operator is the attack vector.
