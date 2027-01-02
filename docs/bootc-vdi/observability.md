---
sidebar_position: 5
title: "Watching the controller"
---

The controller answers at port 9090 of its Pod. `run --listen` changes the address,
and an empty one turns it off.

| Path | |
|---|---|
| `/healthz` | Fails when a round over the desktops did not end for 15 minutes. Kubernetes then starts the controller again, which is safe: it keeps nothing in memory that it needs |
| `/readyz` | Fails when it saw no desktops for 5 minutes in one of its namespaces, for example because Flight Control does not answer |
| `/metrics` | For Prometheus |

Two controllers run, on two machines if there are two. One works, and it renews the
Lease `bootc-vdi`. The other one waits: it is ready while it sees one that works, and
its only metric is `bootc_vdi_leader 0`. It takes over within seconds when the first one
ends, and within a minute when the machine of the first one dies.

There is no sign-in. Who can reach the Pod can read the names of your pools, and no
names of persons or desktops. Close the port with a NetworkPolicy if that is too much.

## Metrics

| Metric | Labels | |
|---|---|---|
| `bootc_vdi_desktops` | `namespace`, `pool`, `state` | Desktops, by the states of `corral bootc-vdi status` |
| `bootc_vdi_leader` | | 1 for the controller that works, 0 for one that waits |
| `bootc_vdi_rounds_total` | `namespace`, `result` | Looks at the desktops. `result` is `ok` or `error` |
| `bootc_vdi_last_report_timestamp_seconds` | `namespace` | When it last saw the desktops |
| `bootc_vdi_credential_end_timestamp_seconds` | `namespace`, `pool` | When the credential ends with which new desktops join |
| `bootc_vdi_devices_of_deleted_desktops` | `namespace` | What `corral bootc-vdi clean` would remove |

The Pod has the port name `metrics`. With the Prometheus Operator:

```yaml
apiVersion: monitoring.coreos.com/v1
kind: PodMonitor
metadata: {name: bootc-vdi, namespace: bootc-vdi}
spec:
  selector: {matchLabels: {app.kubernetes.io/name: bootc-vdi}}
  podMetricsEndpoints: [{port: metrics}]
```

## Alerts

```yaml
groups:
  - name: bootc-vdi
    rules:
      - alert: DesktopUpdateFailed
        expr: sum by (namespace, pool) (bootc_vdi_desktops{state="failed"}) > 0
        annotations: {summary: "An image did not start in pool {{ $labels.pool }}"}
      - alert: DesktopsNotWatched
        expr: time() - bootc_vdi_last_report_timestamp_seconds > 600 or absent(bootc_vdi_last_report_timestamp_seconds)
        for: 5m
        annotations: {summary: "bootc-vdi sees no desktops: they do not update"}
      - alert: DesktopCredentialEnds
        expr: bootc_vdi_credential_end_timestamp_seconds - time() < 14 * 86400
        annotations: {summary: "New desktops of pool {{ $labels.pool }} soon cannot join"}
```

The log has one JSON object for each line. Those with `"msg":"audit"` are
[what the controller changed](https://github.com/tuna-os/bootc-vdi/blob/main/docs/tenants.md#who-did-what).
