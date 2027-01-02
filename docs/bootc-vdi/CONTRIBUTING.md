---
sidebar_position: 2
title: "Contributing"
---

## Quickstart

You need git and the Go version in [`go.mod`](https://github.com/tuna-os/bootc-vdi/blob/main/go.mod). No cluster is needed for this:

```sh
git clone https://github.com/tuna-os/bootc-vdi
cd bootc-vdi
go test ./...
go build -o corral-bootc-vdi ./cmd/corral-bootc-vdi
./corral-bootc-vdi --help
```

`scripts/kind.sh` makes a whole cluster with desktops on one Linux machine with KVM.
The top of the script says what it needs. [docs/design.md](https://github.com/tuna-os/bootc-vdi/blob/main/docs/design.md) says how
the parts work together, and why. What the cluster gets is in [`deploy/`](https://github.com/tuna-os/bootc-vdi/blob/main/deploy).

## Before you open a pull request

- [ ] These pass. `ci` runs the same:

  ```sh
  gofmt -l .                # prints nothing
  go mod tidy -diff
  go vet ./...
  go test -race ./...
  shellcheck scripts/*.sh client/*.sh client/rootfs/usr/bin/corral-client
  scripts/next-release-test.sh
  ```

- [ ] A change of what the program does has a test that fails without the change.
- [ ] A change of the controller, or of what a cluster gets from it, has a check in
      `scripts/kind.sh`. The `kind` workflow runs that. It takes one to two hours, and a
      new push to the branch begins it anew.
- [ ] A new right in `deploy/` is as narrow as it can be, and the pull request says why
      it is needed. `install` shows the rights to the admin.
- [ ] The README, `docs/` and the help of the command say what is new.
- [ ] The pull request says what was not tested.

## Workflows

- Actions from others have a full commit, with the version beside it.
- What we publish (`release` and `pages`) uses no cache. The other workflows do.
- The browser demo on the showcase page is Corral at the commit in
  `.github/workflows/pages.yml`. The cluster test has its own, `CORRAL_COMMIT` in
  `Containerfile.follow`, which the release uses too.

## Security

Do not write about a weakness in a public issue. Use **Report a vulnerability** in the
Security tab.
