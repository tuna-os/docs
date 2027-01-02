---
sidebar_position: 6
title: "Runner pool tuner"
---

ARC scales each runner set between 0 and `maxRunners`. `runner-tuner` (a user
timer on karnataka, every 2 minutes, [files](https://github.com/tuna-os/cluster/blob/main/docs/runner-tuner)) moves
`maxRunners` itself, by probing:

- a full pool on a healthy node gets one more runner;
- trouble (95% CPU, 85% memory, IO or memory pressure, under 100 GB free, or a
  runner pod evicted, out of memory or stuck Pending) takes it to one fewer than
  were running, and that limit is remembered;
- severe trouble halves it;
- trouble while no extra runners are busy is other load: step down, learn nothing;
- a remembered limit is retried after 30 minutes.

There is no per-pool ceiling. The `tuna-ci` ResourceQuota is the hard stop, and
no pool goes below 2. Lowering the limit does not kill running jobs, so other
load gets room only as jobs finish. bihar is probed over ssh.

`DRY_RUN=1 ~/bin/runner-tuner` prints its decision. Stop it with
`systemctl --user disable --now runner-tuner.timer`.

The runner sets' Flux layer is suspended. When it is adopted, Flux would reset
`maxRunners` to the value in `runner-sets.yaml`: remove that field or stop the
tuner first.
