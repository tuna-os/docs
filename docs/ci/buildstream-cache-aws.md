---
sidebar_position: 8
title: "A shared BuildStream cache on AWS: is it worth it?"
---

Researched 2026-12-22 for tromso, brussels, ohio and athens.

**Answer: no shared cache server, and no S3 either.** One machine built all of
tromso in 28.5 minutes on AWS and 37 minutes on karnataka, using only the
element cache already in GHCR. The four repositories share little, and an AWS
cache read from GitHub's runners would cost more than the builds.

## Result on 2026-12-22

[`scripts/bst-one-machine.sh`](https://github.com/tuna-os/ci/blob/main/scripts/bst-one-machine.sh) built the whole
image from one tromso commit (`d21c3c56`). It published nothing.

| | Get the cache | Build | Total | Cost |
|---|---:|---:|---:|---:|
| AWS, 16 vCPUs, spot ([run 51050944513](https://github.com/tuna-os/ci/actions/runs/51050944513)) | 201 s | 1,497 s | **1,711 s** | $0.22 |
| karnataka, 12 CPUs, empty cache | 379 s | 1,844 s | **2,241 s** | none per job |
| karnataka again, cache kept, same commit | 3 s | 47 s | **71 s** | none per job |

- **Almost everything was already in GHCR:** 1,204 of 1,259 elements, 22 GB.
  Only 55 were not there. The 43.8 GB archive that each job fetches today is
  not needed.
- **Moving the cache was the slow part, not building.** In hosted
  [run 50939054285](https://github.com/tuna-os/tromso/actions/runs/50939054285)
  the core job spent 647 s fetching and 1,515 s saving. Chunk jobs fetched for
  498 to 1,279 s to build for 148 to 220 s.
- **karnataka coped.** Tasks were all blocked on its disk at most 6% of the
  time.

**Limits.** One sample each. Export, signing and scanning are not included. The
71 seconds is for an unchanged commit; a normal day's change takes longer. All
recent hosted runs we looked at failed, so there is no finished hosted run to
compare with, only 8 h 7 min in a run that failed.

**Next:** AWS runs tromso's build as one job; the hosted jobs stay as the
fallback ([tromso#748](https://github.com/tuna-os/tromso/pull/748)). Not
karnataka: its GitHub runners are unprivileged and have 4 CPUs, so this would
need a new privileged runner on the home server with a token that can publish.
That is too much risk to save about $0.22 a night. After tromso, look at one job
for all of brussels; today only its final image is on AWS.

## What the build logs show

127 build jobs from the last 14 runs or fewer of each repository, 2026-12-16 to
2026-12-22. Hours are the build time of each element added up, so they are more
than the time on the clock.

| Repository | Builds | Hours | Built again with the same cache key, in a later run |
|---|---:|---:|---:|
| brussels | 1,588 | 55 | 1,165 builds, 38.9 h |
| tromso | 1,278 | 45 | 498 builds, 10.7 h |
| ohio | 175 | 3 | 25 builds, 0.1 h |
| athens | none | none | Has no image build in CI yet |

- **The large waste was lost work, and it looks fixed.** Runs that stopped
  early did not save what they had built, so brussels built GCC up to 10 times.
  brussels#435, brussels#461 and bst-ci#240 save each element as it is built.
  The first full run after them (50960234787) built 172 elements and only 1
  was a repeat. One run is little evidence; count again in a week.
- **Sharing between repositories would save about 2%.** Only 41 of 3,041 builds
  (2.3 of 103 hours) had already been built by another of these repositories.
  They pin different versions of freedesktop-sdk: 26.08.4 in tromso and athens,
  26.08.6 in brussels, 25.08.16 in ohio. A different version gives different
  keys. What they do have in common mostly comes from the public caches of
  freedesktop-sdk, GNOME and Project Bluefin already.
- **tromso loses time moving its cache.** Its core job spends about 12 minutes
  fetching the cache and 26 saving it. Each of its chunk jobs then fetches it
  again, about 12 minutes of an average 28.

## Why not a server, or S3 read from GitHub's runners

- **AWS charges $0.09 per GB sent out.** tromso's core cache is 43.8 GB. A run
  can fetch it about 16 times (core, 4 overflow jobs, 10 chunks, final), which
  is about 700 GB or **$63 a run**. GHCR, used today, is free. Reading S3 from
  an AWS machine in the same region is also free.
- **The server BuildStream supports cannot use S3.** Its documentation names
  only [Buildbarn as tested](https://docs.buildstream.build/master/using_configuring_cache_server.html),
  and Buildbarn [removed its S3 storage](https://raw.githubusercontent.com/buildbarn/bb-storage/master/pkg/proto/configuration/blobstore/blobstore.proto).
  [bazel-remote](https://github.com/buchgr/bazel-remote) can use S3, but
  documents only part of the Fetch service of the Remote Asset API, and
  BuildStream needs Push to save. BuildGrid mentions S3 storage, but we found
  no BuildStream setup guide for it.
- **Spot does not suit it.** Buildbarn keeps the cache on its own disk. A spot
  machine that is reclaimed takes the server away in the middle of every build,
  and the disk has to be kept and attached again.

## The plan before the test

Kept for the reasoning. The test above replaced it: S3 was not needed.

One 16-CPU AWS machine builds all of tromso: no chunks, no overflow jobs, one
cache fetch and one save, both in S3 in us-east-2.

| | Today | Expected on AWS |
|---|---|---|
| Machines | up to 17 hosted jobs, each waiting in the queue | 1 |
| Cache moves | up to 16 fetches of 43.8 GB | 1 |
| Clock time | 8 h 7 min in run 50653833217, which failed | 28.5 min, without export |
| Cost | free | about $0.39 an hour, so $3 for 8 hours, plus about $1 a month for each 44 GB kept |

- **Spot is fine here** if each element is saved as it is built, as it is now. A
  reclaimed machine then loses only the elements it was building.
- **Keep GHCR** as the copy that hosted runs and other repositories read.
- **Keep it** if the run finishes in half the time of a hosted run of the same
  commit. Otherwise tromso stays as it is.
- brussels next if that works. ohio builds too little to gain. athens can start
  the same way once it has an image build.

## When to look at a server again

- The repositories agree on one freedesktop-sdk version, so that keys match, and
- their builds run on AWS, so that traffic is free.

Then Buildbarn on a small on-demand machine with a permanent disk is the
documented choice. Matching the version is worth trying first: it costs nothing.

## Method

Successful `build` lines in the job logs give element, key and time. A repeat is
the same element and key in a later run. Cache size: the layers of
`ghcr.io/tuna-os/tromso/cache-tromso-core:latest`. The number of fetches comes
from the number of jobs, not from measured traffic.
