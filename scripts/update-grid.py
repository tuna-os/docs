#!/usr/bin/env python3
"""Set the grid cells of src/data/experience.ts from image-installer stage records.

Reads completed runs of tuna-os/tunaOS .github/workflows/image-installer.yml,
takes for each grid cell (<row id>:<desktop>) the newest run job
`e2e (<row id>:<desktop>)` that left a stage record, reads that record from
the job's `image-installer-<row id>-<desktop>` artifact and writes the state.

Which runs count:
  - event `schedule` or `workflow_dispatch`, head branch `main`, in
    tuna-os/tunaOS itself. Pull request runs and runs of other branches
    (tmp/*, test/*) are diagnosis and are never read. A dispatch from main
    counts with any `publish` value: publishing does not change the test.
  - the job conclusion is success, failure or timed_out. A cancelled or
    skipped job is not a result.
  - the artifact holds e2e/evidence/<lane>-stages.json. A job that stopped
    before stage 1 (for example the medium build failed) has no record: it is
    not installer evidence, and the next older run is read.
  - results.json names the lanes that were asked for. A run that asked for
    one lane only (boot=usb or boot=cdrom) is a diagnosis run and is skipped,
    so it can not demote a cell. A record with no results.json counts as a
    two-lane run.
  - only runs newer than every run id already in the cell. A hand-entered
    newer run is never replaced by an older one, and a cell with no newer
    run keeps its state, runs and note. Artifacts expire after 7 days; an
    expired artifact is skipped, never read as a failure, and only runs of
    the last --days (14) are read.

State of a record (DESKTOP-STANDARD; never the job conclusion):
  proven   both lanes (usb, cdrom) have all 7 stage ids with status "pass"
           and code 0
  failing  a stage of a lane has status "fail"; the note names the stage
  partial  anything else: a stage "unverified" or "todo", a missing stage,
           a missing lane, or a non-zero code with no failed stage

A changed cell gets the one new run id. A proven cell drops its note. A
partial or failing cell gets a note made from the record, plus any sentence
of the old note that says "under diagnosis". AS_OF moves to today only when
a cell changes, so a run with no new result leaves the file byte-identical.

Sibling repositories (SIBLING_REPOS) call the same workflow from their own
Actions with workflow_call, so their rows read both: the <row>:<desktop> jobs
of tunaOS runs and of the sibling's own runs (a called job is named
"<caller job> / e2e (<cell>)"). The newest usable run wins. A run of a
sibling repository is stored as "<owner>/<repo>:<run id>"; a tunaOS run as
its bare id. Run ids are unique across GitHub and grow with time, so the
"newer than the cell" threshold compares the id part. Athens has no
installer run.

Usage: scripts/update-grid.py [--file src/data/experience.ts] [--today DATE]
       [--report report.md] [--dry-run]
Auth: GITHUB_TOKEN or GH_TOKEN, else `gh auth token`. Stdlib only.
"""

import argparse
import datetime
import io
import json
import os
import re
import subprocess
import sys
import urllib.error
import urllib.request
import zipfile

API = "https://api.github.com"
REPO = "tuna-os/tunaOS"
# Grid row id -> the sibling repository that runs that row's cells itself.
SIBLING_REPOS = {
    "brussels": "tuna-os/brussels",
    "tromso": "tuna-os/tromso",
    "icefish": "tuna-os/icefish",
}
# "e2e (cell)" in a tunaOS run; "<caller job> / e2e (cell)" when a sibling
# repository calls the workflow.
JOB_RE = re.compile(r"(?:.+ / )?e2e \(([a-z0-9-]+:[a-z0-9-]+)\)")
RUN_REF_RE = re.compile(r"(?:[\w.-]+/[\w.-]+:)?\d+")


def run_ref(repo, rid):
    """How a run is stored in a cell: a bare id for tunaOS, owner/repo:id otherwise."""
    return str(rid) if repo == REPO else f"{repo}:{rid}"


def run_number(ref):
    """The run id of a stored run reference."""
    return int(str(ref).rsplit(":", 1)[-1])


def run_link(ref):
    """The Actions page of a stored run reference."""
    repo, _, rid = str(ref).rpartition(":")
    return f"https://github.com/{repo or REPO}/actions/runs/{rid}"
WORKFLOW = "image-installer.yml"
BRANCH = "main"
EVENTS = frozenset({"schedule", "workflow_dispatch"})
JOB_CONCLUSIONS = frozenset({"success", "failure", "timed_out"})
MAX_ARTIFACT_BYTES = 1 << 30

# scripts/installer-e2e/stages.py of tuna-os/tunaOS, in order; names as in
# STAGES of src/data/experience.ts.
STAGES = (
    ("live-boot", "Live boot"),
    ("installer-pages", "Pages"),
    ("install", "Install"),
    ("unlock", "Recovery key"),
    ("first-boot-setup", "First boot"),
    ("desktop-status", "Desktop"),
    ("switch-rollback", "Switch and roll back"),
)
STAGE_IDS = tuple(s for s, _ in STAGES)
LANES = ("usb", "cdrom")
LANE_LABEL = {"usb": "USB", "cdrom": "CD"}
RECORD_RE = re.compile(r"(?:^|/)e2e/evidence/(usb|cdrom|results)(?:-stages)?\.json$")


class AuthError(RuntimeError):
    """The token can not read the runs: a hard failure, never "no change"."""


class NoWorkflow(LookupError):
    """The API answered 404: the repository has no such workflow (yet)."""


# --- State of a record -------------------------------------------------------


def stage_statuses(record):
    """{stage id: status} of one lane record; a stage with no entry is "missing"."""
    seen = {}
    for stage in record.get("stages") or []:
        if isinstance(stage, dict) and stage.get("id") in STAGE_IDS:
            status = str(stage.get("status") or "missing")
            # A stage listed twice passes only when every entry passes.
            if seen.get(stage["id"], "pass") == "pass":
                seen[stage["id"]] = status
    return {sid: seen.get(sid, "missing") for sid in STAGE_IDS}


def _stage_words(numbers):
    """Stage 3 / Stages 1 and 2 / Stages 1 to 4."""
    if len(numbers) == 1:
        return f"Stage {numbers[0]}"
    if numbers == list(range(numbers[0], numbers[-1] + 1)):
        joiner = " and " if len(numbers) == 2 else " to "
        return f"Stages {numbers[0]}{joiner}{numbers[-1]}"
    return "Stages " + ", ".join(str(n) for n in numbers[:-1]) + f" and {numbers[-1]}"


def _lane_sentences(record):
    """Ordered sentence bodies for one lane, without the lane name."""
    if record is None:
        return [("lane", "There is no record")]
    statuses = stage_statuses(record)
    numbered = [(n, sid, statuses[sid]) for n, sid in enumerate(STAGE_IDS, 1)]
    out = []
    passed = [n for n, _, st in numbered if st == "pass"]
    if len(passed) == len(STAGE_IDS):
        out.append(("pass", "All 7 stages pass"))
    elif passed:
        verb = "passes" if len(passed) == 1 else "pass"
        out.append(("pass", f"{_stage_words(passed)} {verb}"))
    first_fail = next((n for n, _, st in numbered if st == "fail"), None)
    for n, _, st in numbered:
        if first_fail is not None and n > first_fail:
            break
        name = STAGES[n - 1][1]
        if st == "fail":
            out.append((f"s{n}", f"Stage {n} ({name}) fails"))
        elif st == "unverified":
            out.append((f"s{n}", f"Stage {n} ({name}) is not verified"))
    not_run = [
        n
        for n, _, st in numbered
        if st not in ("pass", "fail", "unverified") and (first_fail is None or n < first_fail)
    ]
    if not_run:
        out.append(("notrun", f"{_stage_words(not_run)} did not run"))
    if len(passed) == len(STAGES) and record.get("code") != 0:
        out.append(("code", "The test ended with an error"))
    return out


def evaluate(records):
    """(state, note) of the lane records {"usb": record|None, "cdrom": record|None}."""
    proven = all(
        records.get(lane) is not None
        and all(st == "pass" for st in stage_statuses(records[lane]).values())
        and records[lane].get("code") == 0
        for lane in LANES
    )
    if proven:
        return "proven", None
    failing = any(
        records.get(lane) is not None and "fail" in stage_statuses(records[lane]).values()
        for lane in LANES
    )
    # Merge equal sentences of the two lanes: "Stage 5 (First boot) fails on USB and CD."
    order, lanes_of = [], {}
    for lane in LANES:
        for key, body in _lane_sentences(records.get(lane)):
            ident = (key, body)
            if ident not in lanes_of:
                order.append(ident)
                lanes_of[ident] = []
            lanes_of[ident].append(LANE_LABEL[lane])
    sentences = []
    for ident in order:
        where = " and ".join(lanes_of[ident])
        sentences.append(f"{ident[1]} on {where}.")
    return ("failing" if failing else "partial"), " ".join(sentences)


def kept_sentences(note):
    """Sentences of a hand note that survive a newer run that is not proven."""
    if not note:
        return []
    parts = re.split(r"(?<=\.)\s+", note.strip())
    return [p for p in parts if "under diagnosis" in p]


def new_cell(state, note, run_id, old):
    if state == "proven":
        return {"state": "proven", "runs": [str(run_id)]}
    text = " ".join([note] + kept_sentences(old.get("note")))
    return {"state": state, "runs": [str(run_id)], "note": text}


# --- experience.ts -----------------------------------------------------------


def _scan_string(text, i):
    """Index after the quoted string that starts at text[i]."""
    quote = text[i]
    i += 1
    while i < len(text):
        if text[i] == "\\":
            i += 2
            continue
        if text[i] == quote:
            return i + 1
        i += 1
    raise ValueError("unterminated string")


def _match_brace(text, i):
    """Index of the brace that closes text[i] == '{'."""
    depth = 0
    while i < len(text):
        c = text[i]
        if c in "'\"`":
            i = _scan_string(text, i)
            continue
        if c in "{[":
            depth += 1
        elif c in "}]":
            depth -= 1
            if depth == 0:
                return i
        i += 1
    raise ValueError("unbalanced braces")


def _split_entries(body):
    """Top-level `key: value` entries of an object body, values verbatim."""
    entries, depth, start, i = [], 0, 0, 0
    while i < len(body):
        c = body[i]
        if c in "'\"`":
            i = _scan_string(body, i)
            continue
        if c in "{[":
            depth += 1
        elif c in "}]":
            depth -= 1
        elif c == "," and depth == 0:
            entries.append(body[start:i])
            start = i + 1
        i += 1
    entries.append(body[start:])
    out = []
    for entry in entries:
        if not entry.strip():
            continue
        key, sep, value = entry.strip().partition(":")
        if not sep or not re.fullmatch(r"[a-z]+", key.strip()):
            raise ValueError(f"cannot read cell entry {entry.strip()!r}")
        out.append((key.strip(), value.strip()))
    return out


def _unquote(s):
    return re.sub(r"\\(.)", r"\1", s)


def parse_cell(value):
    """The Cell of a value text: UNRUN, NONE or an object literal."""
    if value == "UNRUN":
        return {"state": "unrun"}
    if value == "NONE":
        return {"state": "none"}
    if not value.startswith("{"):
        raise ValueError(f"cannot read cell {value!r}")
    state = re.search(r"\bstate:\s*'(\w+)'", value)
    if not state:
        raise ValueError(f"cell has no state: {value!r}")
    cell = {"state": state.group(1)}
    runs = re.search(r"\bruns:\s*\[([^\]]*)\]", value)
    if runs:
        cell["runs"] = re.findall(r"'(" + RUN_REF_RE.pattern + r")'", runs.group(1))
    note = re.search(r"\bnote:\s*'((?:[^'\\]|\\.)*)'", value, re.S)
    if note:
        cell["note"] = _unquote(note.group(1))
    return cell


def _quote(s):
    return "'" + s.replace("\\", "\\\\").replace("'", "\\'") + "'"


def render_cell(cell, key, indent, width=120):
    parts = [f"state: {_quote(cell['state'])}"]
    if cell.get("runs"):
        parts.append("runs: [" + ", ".join(_quote(r) for r in cell["runs"]) + "]")
    if cell.get("note"):
        parts.append(f"note: {_quote(cell['note'])}")
    one = "{" + ", ".join(parts) + "}"
    if len(indent) + len(key) + 2 + len(one) + 1 <= width:
        return one
    inner = indent + "  "
    return "{\n" + "".join(f"{inner}{p},\n" for p in parts) + indent + "}"


def read_rows(text):
    """[(row id, cells start, cells end, indent, [(desktop, value text)])]."""
    rows = []
    for m in re.finditer(r"^(\s*)id: '([a-z0-9-]+)',$", text, re.M):
        cells = re.compile(r"^(\s*)cells: \{", re.M).search(text, m.end())
        if not cells:
            raise ValueError(f"row {m.group(2)} has no cells")
        open_at = cells.end() - 1
        close_at = _match_brace(text, open_at)
        entries = _split_entries(text[open_at + 1 : close_at])
        rows.append((m.group(2), open_at, close_at, cells.group(1), entries))
    if not rows:
        raise ValueError("no rows found")
    return rows


def grid_cells(text):
    """{"<row>:<desktop>": Cell} of every cell in the file."""
    return {
        f"{row}:{desk}": parse_cell(value)
        for row, _, _, _, entries in read_rows(text)
        for desk, value in entries
    }


def rewrite(text, updates, today):
    """The file with `updates` {"<row>:<desktop>": Cell} applied and AS_OF moved.

    Returns the text unchanged when no update differs from the file."""
    current = grid_cells(text)
    for name in updates:
        if name not in current:
            raise ValueError(f"cell {name} is not in the grid")
    changed = {n: c for n, c in updates.items() if c != current[n]}
    if not changed:
        return text
    rows = read_rows(text)
    # Back to front, so the offsets of earlier rows stay right.
    for row, open_at, close_at, indent, entries in reversed(rows):
        if not any(f"{row}:{d}" in changed for d, _ in entries):
            continue
        inner = indent + "  "
        lines = []
        for desk, value in entries:
            cell = changed.get(f"{row}:{desk}")
            if cell is not None:
                value = render_cell(cell, desk, inner)
            lines.append(f"{inner}{desk}: {value},\n")
        text = text[:open_at] + "{\n" + "".join(lines) + indent + text[close_at:]
    text, n = re.subn(r"^export const AS_OF = '[^']*';$", f"export const AS_OF = '{today}';", text, flags=re.M)
    if n != 1:
        raise ValueError("AS_OF not found")
    return text


# --- GitHub ------------------------------------------------------------------


class GitHub:
    def __init__(self, token):
        self.token = token

    def _open(self, url, accept="application/vnd.github+json"):
        req = urllib.request.Request(url, headers={"Accept": accept, "User-Agent": "tuna-os-docs-update-grid"})
        # Unredirected: the artifact zip redirects to blob storage, which
        # must not get the token.
        req.add_unredirected_header("Authorization", f"Bearer {self.token}")
        try:
            return urllib.request.urlopen(req, timeout=120)
        except urllib.error.HTTPError as err:
            if err.code in (401, 403):
                raise AuthError(f"{err.code} for {url}: {err.read()[:200]!r}") from err
            if err.code == 404:
                raise NoWorkflow(f"404 for {url}") from err
            raise

    def get_json(self, path):
        with self._open(f"{API}/{path}") as resp:
            return json.load(resp)

    def get_all(self, path, key):
        """Every item of a paged list endpoint (`path` has no page or per_page)."""
        items, page = [], 1
        while True:
            sep = "&" if "?" in path else "?"
            batch = self.get_json(f"{path}{sep}per_page=100&page={page}").get(key) or []
            items.extend(batch)
            if len(batch) < 100:
                return items
            page += 1

    def get_zip(self, url):
        """Bytes of an artifact zip, or None when it is gone."""
        try:
            with self._open(url) as resp:
                size = int(resp.headers.get("Content-Length") or 0)
                if size > MAX_ARTIFACT_BYTES:
                    return None
                data = resp.read(MAX_ARTIFACT_BYTES + 1)
                return None if len(data) > MAX_ARTIFACT_BYTES else data
        except urllib.error.HTTPError as err:
            if err.code in (404, 410):
                return None
            raise


def token():
    for name in ("GITHUB_TOKEN", "GH_TOKEN"):
        if os.environ.get(name):
            return os.environ[name]
    try:
        return subprocess.run(["gh", "auth", "token"], check=True, capture_output=True, text=True).stdout.strip()
    except (OSError, subprocess.CalledProcessError) as err:
        raise AuthError("no GITHUB_TOKEN, GH_TOKEN or gh login") from err


def records_from_zip(data):
    """({"usb": record|None, "cdrom": record|None}, requested lanes|None) of an artifact.

    Only the three JSON files are read, in memory; nothing is extracted."""
    found = {}
    with zipfile.ZipFile(io.BytesIO(data)) as zf:
        for info in zf.infolist():
            m = RECORD_RE.search(info.filename)
            if not m or info.file_size > (8 << 20):
                continue
            # The shortest path wins if an artifact holds two copies.
            prev = found.get(m.group(1))
            if prev is None or len(info.filename) < len(prev[0]):
                try:
                    found[m.group(1)] = (info.filename, json.loads(zf.read(info)))
                except ValueError:
                    continue
    lanes = None
    results = found.get("results", (None, None))[1]
    if isinstance(results, dict) and isinstance(results.get("boot"), dict):
        lanes = set(results["boot"])
    recs = {}
    for lane in LANES:
        rec = found.get(lane, (None, None))[1]
        recs[lane] = rec if isinstance(rec, dict) else None
    return recs, lanes


def runs_newest_first(gh, repo, max_pages, since):
    # Older runs have expired artifacts (retention 7 days), so reading them
    # only spends API calls.
    for page in range(1, max_pages + 1):
        data = gh.get_json(
            # No `status=completed` filter: GitHub's index for that filter
            # lags, and it left out main run 46891287166 hours after it
            # completed. The status is checked below instead.
            f"repos/{repo}/actions/workflows/{WORKFLOW}/runs?branch={BRANCH}"
            f"&created=%3E%3D{since}&per_page=100&page={page}"
        )
        runs = data.get("workflow_runs") or []
        for run in runs:
            if (
                run.get("status", "completed") == "completed"
                and run.get("event") in EVENTS
                and run.get("head_branch") == BRANCH
                and (run.get("head_repository") or {}).get("full_name", repo) == repo
            ):
                yield run
        if len(runs) < 100:
            return


def find_evidence(gh, repo, wanted, max_pages=5, log=print, since="2000-01-01"):
    """{cell: (run id, records)} of the newest usable run per cell.

    `wanted` is {cell: threshold}; a run is read only when its id is above
    the threshold (the largest run id already in that cell)."""
    found = {}
    pending = dict(wanted)
    for run in sorted(runs_newest_first(gh, repo, max_pages, since), key=lambda r: r["id"], reverse=True):
        rid = run["id"]
        pending = {c: t for c, t in pending.items() if rid > t}
        if not pending:
            break
        jobs = gh.get_all(f"repos/{repo}/actions/runs/{rid}/jobs", "jobs")
        hits = []
        for job in jobs:
            m = JOB_RE.fullmatch(job.get("name", ""))
            if m and m.group(1) in pending and job.get("status") == "completed":
                if job.get("conclusion") in JOB_CONCLUSIONS:
                    hits.append(m.group(1))
                else:
                    log(f"{m.group(1)}: run {rid} job {job.get('conclusion')}, skipped")
        if not hits:
            continue
        artifacts = gh.get_all(f"repos/{repo}/actions/runs/{rid}/artifacts", "artifacts")
        for cell in hits:
            name = "image-installer-" + cell.replace(":", "-")
            matching = sorted(
                (a for a in artifacts if a.get("name") == name and not a.get("expired")),
                key=lambda a: a.get("created_at") or "",
                reverse=True,
            )
            if not matching:
                log(f"{cell}: run {rid} has no unexpired {name}, skipped")
                continue
            data = gh.get_zip(matching[0]["archive_download_url"])
            if data is None:
                log(f"{cell}: run {rid} artifact gone, skipped")
                continue
            recs, lanes = records_from_zip(data)
            if all(r is None for r in recs.values()):
                log(f"{cell}: run {rid} has no stage record (stopped before stage 1), skipped")
                continue
            if lanes is not None and lanes != set(LANES):
                log(f"{cell}: run {rid} asked for lanes {sorted(lanes)} only (diagnosis), skipped")
                continue
            found[cell] = (rid, recs)
            pending.pop(cell, None)
    return found


# --- Main --------------------------------------------------------------------


def plan(text, evidence):
    """({cell: new Cell}, report rows) for the evidence found."""
    current = grid_cells(text)
    updates, report = {}, []
    for cell in sorted(evidence):
        rid, recs = evidence[cell]
        state, note = evaluate(recs)
        old = current[cell]
        cell_new = new_cell(state, note, rid, old)
        lanes = "; ".join(
            f"{LANE_LABEL[l]}: "
            + (
                " ".join(f"{n}={st}" for n, st in enumerate(stage_statuses(recs[l]).values(), 1))
                if recs[l] is not None
                else "no record"
            )
            for l in LANES
        )
        updates[cell] = cell_new
        report.append((cell, rid, lanes, old["state"], state, cell_new != old))
    return updates, report


def thresholds(text):
    out = {}
    for name, cell in grid_cells(text).items():
        if cell["state"] == "none":
            continue
        out[name] = max((run_number(r) for r in cell.get("runs") or []), default=0)
    return out


def find_all_evidence(gh, wanted, max_pages=5, log=print, since="2000-01-01"):
    """find_evidence over tunaOS and each sibling repository; the newest run per cell wins."""
    found = {cell: (run_ref(REPO, rid), recs) for cell, (rid, recs) in find_evidence(gh, REPO, wanted, max_pages, log, since).items()}
    for row, repo in SIBLING_REPOS.items():
        mine = {c: t for c, t in wanted.items() if c.partition(":")[0] == row}
        if not mine:
            continue
        try:
            evidence = find_evidence(gh, repo, mine, max_pages, log, since)
        except NoWorkflow:
            # A sibling row can be on the grid before its repository has an
            # installer workflow (icefish, docs#859). It has no runs yet, so
            # its cells keep what they show.
            log(f"{repo}: no {WORKFLOW}; its cells are unchanged")
            continue
        for cell, (rid, recs) in evidence.items():
            if cell not in found or rid > run_number(found[cell][0]):
                found[cell] = (run_ref(repo, rid), recs)
    return found


def report_markdown(report, run_url=None):
    lines = [
        "| Cell | Run | Stages | Was | Now |",
        "| --- | --- | --- | --- | --- |",
    ]
    for cell, rid, lanes, was, now, changed in report:
        mark = now if changed else f"{now} (no change)"
        lines.append(f"| {cell} | [{rid}]({run_link(rid)}) | {lanes} | {was} | {mark} |")
    if not report:
        lines.append("| (none) | | No newer run with a stage record | | |")
    return "\n".join(lines) + "\n"


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--file", default="src/data/experience.ts")
    parser.add_argument("--repo", default=REPO)
    parser.add_argument("--today", default=datetime.datetime.now(datetime.UTC).date().isoformat())
    parser.add_argument("--max-pages", type=int, default=5, help="pages of 100 runs to read")
    parser.add_argument("--days", type=int, default=14, help="read runs created in this many days")
    parser.add_argument("--report", default="", help="write a Markdown decision table here")
    parser.add_argument("--dry-run", action="store_true", help="print the table, write nothing")
    args = parser.parse_args(argv)
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", args.today):
        parser.error("--today must be YYYY-MM-DD")
    with open(args.file, encoding="utf-8") as handle:
        text = handle.read()
    try:
        gh = GitHub(token())
        since = (datetime.date.fromisoformat(args.today) - datetime.timedelta(days=args.days)).isoformat()
        log = lambda m: print(m, file=sys.stderr)  # noqa: E731
        if args.repo == REPO:
            evidence = find_all_evidence(gh, thresholds(text), args.max_pages, log=log, since=since)
        else:
            evidence = find_evidence(gh, args.repo, thresholds(text), args.max_pages, log=log, since=since)
    except AuthError as err:
        print(f"update-grid: cannot read {args.repo} runs: {err}", file=sys.stderr)
        return 2
    updates, report = plan(text, evidence)
    table = report_markdown(report)
    print(table)
    if args.report:
        with open(args.report, "w", encoding="utf-8") as handle:
            handle.write(table)
    new = rewrite(text, updates, args.today)
    if new != text and not args.dry_run:
        with open(args.file, "w", encoding="utf-8") as handle:
            handle.write(new)
    print("changed" if new != text else "unchanged", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
