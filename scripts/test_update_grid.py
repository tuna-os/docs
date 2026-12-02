"""Unit tests for update-grid.py with stage records from real image-installer runs.

The fixtures in fixtures/update-grid/ are the id and status of each stage of
real records (run id in the file name). The tests never pin note wording.
"""

import importlib.util
import io
import json
import re
import unittest
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("update_grid", HERE / "update-grid.py")
grid = importlib.util.module_from_spec(spec)
spec.loader.exec_module(grid)

FIXTURES = HERE / "fixtures" / "update-grid"
EXPERIENCE = HERE.parent / "src" / "data" / "experience.ts"


def fixture(name):
    data = json.loads((FIXTURES / f"{name}.json").read_text())
    return data["records"], data["lanes"]


def artifact_zip(records, lanes, prefix="e2e/evidence/"):
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as zf:
        for lane, rec in records.items():
            if rec is not None:
                zf.writestr(f"{prefix}{lane}-stages.json", json.dumps(rec))
        if lanes is not None:
            zf.writestr(f"{prefix}results.json", json.dumps({"boot": {l: 0 for l in lanes}}))
        zf.writestr("e2e/screenshots/usb-1-live-boot.png", b"png")
    return buf.getvalue()


SAMPLE = """\
export const AS_OF = '2026-11-30';

export const ROWS: Row[] = [
  {
    id: 'bonito',
    name: 'Bonito',
    to: '/docs/bonito',
    cells: {
      tuna: {state: 'proven', runs: ['46189487282']},
      kde: {state: 'proven', runs: ['45836370728'], note: 'Older run, it\\'s from an unmerged commit.'},
      niri: {
        state: 'partial',
        runs: ['46194175531', '46312029758'],
        note: 'Install stages pass with a proof build. The desktop is grey (stages 5 and 6); cause under diagnosis.',
      },
      xfce: UNRUN,
      pantheon: NONE,
    },
  },
  {
    id: 'yellowfin',
    name: 'Yellowfin',
    to: '/docs/yellowfin',
    cells: {tuna: UNRUN, gnome: UNRUN, pantheon: NONE},
  },
];
"""


class Evaluate(unittest.TestCase):
    def test_both_lanes_all_pass_is_proven(self):
        records, _ = fixture("46215623415-bonito-xfce")
        self.assertEqual(grid.evaluate(records), ("proven", None))

    def test_failed_stage_is_failing_and_named(self):
        records, _ = fixture("46204440391-brussels-xfce")
        state, note = grid.evaluate(records)
        self.assertEqual(state, "failing")
        self.assertRegex(note, r"\b5\b")
        self.assertIn("USB", note)
        self.assertIn("CD", note)

    def test_stage_seven_not_run_is_partial(self):
        records, _ = fixture("46285672565-brussels-xfce")
        state, note = grid.evaluate(records)
        self.assertEqual(state, "partial")
        self.assertRegex(note, r"\b7\b")

    def test_green_job_with_one_lane_is_not_proven(self):
        # Run 46693713745: job conclusion success, USB lane only.
        records, lanes = fixture("46693713745-albacore-gnome")
        self.assertEqual(lanes, ["usb"])
        self.assertEqual(grid.evaluate(records)[0], "partial")

    def test_nonzero_code_is_not_proven(self):
        records, _ = fixture("46215623415-bonito-xfce")
        records["cdrom"] = dict(records["cdrom"], code=1)
        self.assertNotEqual(grid.evaluate(records)[0], "proven")

    def test_missing_code_or_duplicate_failed_stage_is_not_proven(self):
        records, _ = fixture("46215623415-bonito-xfce")
        no_code = {k: v for k, v in records["usb"].items() if k != "code"}
        self.assertNotEqual(grid.evaluate(dict(records, usb=no_code))[0], "proven")
        twice = dict(records["cdrom"], stages=records["cdrom"]["stages"] + [{"id": "install", "status": "fail"}])
        self.assertEqual(grid.evaluate(dict(records, cdrom=twice))[0], "failing")

    def test_unverified_stage_is_partial(self):
        records, _ = fixture("46215623415-bonito-xfce")
        stages = [dict(s) for s in records["usb"]["stages"]]
        stages[3]["status"] = "unverified"
        records["usb"] = dict(records["usb"], stages=stages)
        state, note = grid.evaluate(records)
        self.assertEqual(state, "partial")
        self.assertRegex(note, r"\b4\b")

    def test_every_non_proven_state_has_a_note(self):
        for path in FIXTURES.glob("*.json"):
            state, note = grid.evaluate(json.loads(path.read_text())["records"])
            if state != "proven":
                self.assertTrue(note, path.name)


class Rewrite(unittest.TestCase):
    def test_no_update_is_byte_identical(self):
        self.assertEqual(grid.rewrite(SAMPLE, {}, "2026-12-01"), SAMPLE)
        same = {"bonito:tuna": {"state": "proven", "runs": ["46189487282"]}}
        self.assertEqual(grid.rewrite(SAMPLE, same, "2026-12-01"), SAMPLE)

    def test_real_file_round_trips(self):
        text = EXPERIENCE.read_text()
        cells = grid.grid_cells(text)
        self.assertGreater(len(cells), 40)
        self.assertEqual(grid.rewrite(text, dict(cells), "2099-01-01"), text)

    def test_proven_update_drops_note_and_moves_as_of(self):
        update = {"bonito:kde": {"state": "proven", "runs": ["46999999999"]}}
        out = grid.rewrite(SAMPLE, update, "2026-12-01")
        cells = grid.grid_cells(out)
        self.assertEqual(cells["bonito:kde"], update["bonito:kde"])
        self.assertIn("export const AS_OF = '2026-12-01';", out)
        before = grid.grid_cells(SAMPLE)
        for name in before:
            if name != "bonito:kde":
                self.assertEqual(cells[name], before[name], name)
        # The rows that did not change keep their text.
        self.assertEqual(out[out.index("id: 'yellowfin'") :], SAMPLE[SAMPLE.index("id: 'yellowfin'") :])

    def test_inline_row_and_quotes(self):
        update = {"yellowfin:gnome": {"state": "failing", "runs": ["46999999999"], "note": "It's stage 5."}}
        out = grid.rewrite(SAMPLE, update, "2026-12-01")
        self.assertEqual(grid.grid_cells(out)["yellowfin:gnome"], update["yellowfin:gnome"])
        self.assertEqual(grid.grid_cells(out)["yellowfin:tuna"], {"state": "unrun"})

    def test_idempotent(self):
        update = {"bonito:niri": {"state": "proven", "runs": ["46999999999"]}}
        once = grid.rewrite(SAMPLE, update, "2026-12-01")
        self.assertEqual(grid.rewrite(once, update, "2026-12-02"), once)

    def test_unknown_cell_fails(self):
        with self.assertRaises(ValueError):
            grid.rewrite(SAMPLE, {"bonito:gnome": {"state": "proven", "runs": ["1"]}}, "2026-12-01")

    def test_long_cell_breaks_into_lines(self):
        note = "Stages 1 to 3 pass on USB and CD. " * 4
        out = grid.rewrite(SAMPLE, {"bonito:xfce": {"state": "partial", "runs": ["1"], "note": note.strip()}}, "2026-12-01")
        self.assertIn("      xfce: {\n        state: 'partial',\n", out)
        self.assertEqual(grid.grid_cells(out)["bonito:xfce"]["note"], note.strip())


class Notes(unittest.TestCase):
    def test_diagnosis_kept_until_proven_and_never_stacked(self):
        old = grid.grid_cells(SAMPLE)["bonito:niri"]
        records, _ = fixture("46204440391-brussels-xfce")
        state, note = grid.evaluate(records)
        first = grid.new_cell(state, note, 46999999990, old)
        self.assertIn("under diagnosis", first["note"])
        self.assertNotIn("proof build", first["note"])
        second = grid.new_cell(state, note, 46999999991, first)
        self.assertEqual(second["note"], first["note"])
        proven = grid.new_cell("proven", None, 46999999992, second)
        self.assertNotIn("note", proven)


class FakeGitHub:
    def __init__(self, runs, jobs, artifacts, zips, deny=False):
        self.runs, self.jobs, self.artifacts, self.zips, self.deny = runs, jobs, artifacts, zips, deny
        self.downloads = []

    def get_json(self, path):
        if self.deny:
            raise grid.AuthError("403")
        if "/runs?" in path:
            return {"workflow_runs": self.runs}
        rid = int(re.search(r"runs/(\d+)/", path).group(1))
        page = int(re.search(r"[?&]page=(\d+)", path).group(1))
        key = "jobs" if "/jobs" in path else "artifacts"
        items = (self.jobs if key == "jobs" else self.artifacts).get(rid, [])
        return {key: items[(page - 1) * 100 : page * 100]}

    get_all = grid.GitHub.get_all

    def get_zip(self, url):
        self.downloads.append(url)
        return self.zips.get(url)


def run(rid, event="workflow_dispatch", branch="main"):
    return {"id": rid, "event": event, "head_branch": branch, "head_repository": {"full_name": grid.REPO}}


def job(cell, conclusion="success"):
    return {"name": f"e2e ({cell})", "status": "completed", "conclusion": conclusion}


def art(rid, cell, expired=False, created="2026-11-30T00:00:00Z"):
    name = "image-installer-" + cell.replace(":", "-")
    return {"name": name, "expired": expired, "created_at": created, "archive_download_url": f"zip/{rid}/{name}/{created}"}


class FindEvidence(unittest.TestCase):
    def setUp(self):
        self.proven = artifact_zip(*fixture("46215623415-bonito-xfce"))
        self.failing = artifact_zip(*fixture("46204440391-brussels-xfce"))
        self.usb_only = artifact_zip(*fixture("46693713745-albacore-gnome"))
        self.empty = artifact_zip({"usb": None, "cdrom": None}, None)

    def find(self, gh, wanted):
        return grid.find_evidence(gh, grid.REPO, wanted, log=lambda m: None)

    def test_only_main_dispatch_and_schedule(self):
        runs = [run(500, "pull_request"), run(400, branch="tmp/x"), run(300, "schedule"), run(200)]
        jobs = {r: [job("bonito:xfce")] for r in (500, 400, 300, 200)}
        arts = {r: [art(r, "bonito:xfce")] for r in (500, 400, 300, 200)}
        zips = {a["archive_download_url"]: self.proven for r in arts for a in arts[r]}
        found = self.find(FakeGitHub(runs, jobs, arts, zips), {"bonito:xfce": 0})
        self.assertEqual(found["bonito:xfce"][0], 300)

    def test_a_run_still_in_progress_is_not_read(self):
        runs = [dict(run(300), status="in_progress"), run(200)]
        jobs = {r: [job("bonito:xfce")] for r in (300, 200)}
        arts = {r: [art(r, "bonito:xfce")] for r in (300, 200)}
        zips = {a["archive_download_url"]: self.proven for r in arts for a in arts[r]}
        found = self.find(FakeGitHub(runs, jobs, arts, zips), {"bonito:xfce": 0})
        self.assertEqual(found["bonito:xfce"][0], 200)

    def test_the_runs_query_does_not_filter_on_status(self):
        seen = []

        class Recording(FakeGitHub):
            def get_json(self, path):
                seen.append(path)
                return super().get_json(path)

        list(grid.runs_newest_first(Recording([], {}, {}, {}), grid.REPO, 1, "2000-01-01"))
        self.assertNotIn("status=", seen[0])

    def test_never_older_than_the_cell(self):
        gh = FakeGitHub([run(200)], {200: [job("bonito:xfce")]}, {200: [art(200, "bonito:xfce")]}, {})
        self.assertEqual(self.find(gh, {"bonito:xfce": 250}), {})
        self.assertEqual(gh.downloads, [])

    def test_skips_no_record_one_lane_cancelled_and_expired(self):
        runs = [run(r) for r in (600, 500, 400, 300, 200)]
        jobs = {
            600: [job("bonito:xfce", "cancelled")],
            500: [job("bonito:xfce")],
            400: [job("bonito:xfce", "failure")],
            300: [job("bonito:xfce")],
            200: [job("bonito:xfce", "failure")],
        }
        arts = {
            600: [art(600, "bonito:xfce")],
            500: [art(500, "bonito:xfce", expired=True)],
            400: [art(400, "bonito:xfce")],
            300: [art(300, "bonito:xfce")],
            200: [art(200, "bonito:xfce")],
        }
        zips = {
            arts[600][0]["archive_download_url"]: self.proven,
            arts[400][0]["archive_download_url"]: self.empty,
            arts[300][0]["archive_download_url"]: self.usb_only,
            arts[200][0]["archive_download_url"]: self.failing,
        }
        found = self.find(FakeGitHub(runs, jobs, arts, zips), {"bonito:xfce": 0})
        rid, records = found["bonito:xfce"]
        self.assertEqual(rid, 200)
        self.assertEqual(grid.evaluate(records)[0], "failing")

    def test_artifact_on_a_later_page(self):
        # A nightly uploads an evidence and a receipt artifact per cell.
        arts = [art(200, f"bonito:x{i}") for i in range(150)] + [art(200, "bonito:xfce")]
        zips = {arts[-1]["archive_download_url"]: self.proven}
        found = self.find(FakeGitHub([run(200)], {200: [job("bonito:xfce")]}, {200: arts}, zips), {"bonito:xfce": 0})
        self.assertEqual(found["bonito:xfce"][0], 200)

    def test_flavor_suffix_jobs_are_not_cells(self):
        gh = FakeGitHub([run(200)], {200: [job("bonito:xfce-nvidia")]}, {200: [art(200, "bonito:xfce-nvidia")]}, {})
        self.assertEqual(self.find(gh, {"bonito:xfce": 0}), {})

    def test_newest_artifact_of_a_rerun(self):
        old, new = art(200, "bonito:xfce", created="2026-11-01T00:00:00Z"), art(200, "bonito:xfce", created="2026-11-02T00:00:00Z")
        zips = {old["archive_download_url"]: self.failing, new["archive_download_url"]: self.proven}
        found = self.find(FakeGitHub([run(200)], {200: [job("bonito:xfce")]}, {200: [old, new]}, zips), {"bonito:xfce": 0})
        self.assertEqual(grid.evaluate(found["bonito:xfce"][1])[0], "proven")

    def test_auth_failure_is_an_error(self):
        with self.assertRaises(grid.AuthError):
            self.find(FakeGitHub([], {}, {}, {}, deny=True), {"bonito:xfce": 0})

    def test_end_to_end_meets_the_site_tests(self):
        text = EXPERIENCE.read_text()
        wanted = grid.thresholds(text)
        self.assertNotIn("bonito:pantheon", wanted)
        rid = 99999999999
        cells = ["bonito:xfce", "brussels:xfce", "albacore:cosmic"]
        zips = {}
        arts = {rid: []}
        for cell, data in zip(cells, (self.failing, self.proven, self.failing)):
            a = art(rid, cell)
            arts[rid].append(a)
            zips[a["archive_download_url"]] = data
        gh = FakeGitHub([run(rid)], {rid: [job(c) for c in cells]}, arts, zips)
        updates, _ = grid.plan(text, self.find(gh, wanted))
        out = grid.rewrite(text, updates, "2026-12-01")
        again = grid.rewrite(out, updates, "2026-12-02")
        self.assertEqual(again, out)
        result = grid.grid_cells(out)
        self.assertEqual(result["brussels:xfce"], {"state": "proven", "runs": [str(rid)]})
        for name, cell in result.items():
            if cell["state"] in ("partial", "failing"):
                self.assertTrue(cell.get("note"), name)
            for r in cell.get("runs", []):
                self.assertRegex(r, r"^(tuna-os/[a-z0-9-]+:)?\d{10,12}$")


class MultiRepoGitHub:
    """One FakeGitHub per repository, picked by the API path."""

    def __init__(self, repos):
        self.repos = repos

    def _fake(self, path):
        repo = re.match(r"repos/([^/]+/[^/]+)/", path).group(1)
        return self.repos.get(repo, FakeGitHub([], {}, {}, {}))

    def get_json(self, path):
        return self._fake(path).get_json(path)

    def get_all(self, path, key):
        return grid.GitHub.get_all(self._fake(path), path, key)

    def get_zip(self, url):
        for fake in self.repos.values():
            if url in fake.zips:
                return fake.get_zip(url)
        return None


def sibling_run(repo, rid):
    return {"id": rid, "event": "workflow_dispatch", "head_branch": "main", "head_repository": {"full_name": repo}}


class SiblingRepositories(unittest.TestCase):
    """docs#859: a sibling that runs its cell from its own Actions shows on the grid."""

    def setUp(self):
        self.proven = artifact_zip(*fixture("46215623415-bonito-xfce"))
        self.failing = artifact_zip(*fixture("46204440391-brussels-xfce"))

    def sibling(self, rid, zip_data, name="image-installer / e2e (brussels:xfce)"):
        a = art(rid, "brussels:xfce")
        return FakeGitHub(
            [sibling_run("tuna-os/brussels", rid)],
            {rid: [{"name": name, "status": "completed", "conclusion": "success"}]},
            {rid: [a]},
            {a["archive_download_url"]: zip_data},
        )

    def tunaos(self, rid, zip_data):
        a = art(rid, "brussels:xfce")
        return FakeGitHub([run(rid)], {rid: [job("brussels:xfce")]}, {rid: [a]}, {a["archive_download_url"]: zip_data})

    def test_a_called_job_of_the_sibling_repository_is_read(self):
        gh = MultiRepoGitHub({"tuna-os/brussels": self.sibling(46700000001, self.proven)})
        found = grid.find_all_evidence(gh, {"brussels:xfce": 0}, log=lambda m: None)
        self.assertEqual(found["brussels:xfce"][0], "tuna-os/brussels:46700000001")

    def test_the_newest_run_wins_across_repositories(self):
        newer_sibling = MultiRepoGitHub(
            {"tuna-os/tunaOS": self.tunaos(46700000001, self.failing), "tuna-os/brussels": self.sibling(46700000002, self.proven)}
        )
        found = grid.find_all_evidence(newer_sibling, {"brussels:xfce": 0}, log=lambda m: None)
        self.assertEqual(found["brussels:xfce"][0], "tuna-os/brussels:46700000002")
        newer_tunaos = MultiRepoGitHub(
            {"tuna-os/tunaOS": self.tunaos(46700000003, self.failing), "tuna-os/brussels": self.sibling(46700000002, self.proven)}
        )
        found = grid.find_all_evidence(newer_tunaos, {"brussels:xfce": 0}, log=lambda m: None)
        self.assertEqual(found["brussels:xfce"][0], "46700000003")

    def test_a_sibling_without_the_workflow_changes_nothing(self):
        class NoWorkflowGitHub(MultiRepoGitHub):
            def get_json(self, path):
                if path.startswith("repos/tuna-os/brussels/"):
                    raise grid.NoWorkflow("404")
                return super().get_json(path)

        gh = NoWorkflowGitHub({})
        self.assertEqual(grid.find_all_evidence(gh, {"brussels:xfce": 0}, log=lambda m: None), {})

    def test_a_sibling_repository_only_fills_its_own_row(self):
        gh = MultiRepoGitHub({"tuna-os/brussels": self.sibling(46700000001, self.proven, "x / e2e (bonito:xfce)")})
        self.assertEqual(grid.find_all_evidence(gh, {"bonito:xfce": 0}, log=lambda m: None), {})

    def test_a_sibling_run_reference_round_trips_and_links(self):
        text = EXPERIENCE.read_text()
        gh = MultiRepoGitHub({"tuna-os/brussels": self.sibling(99999999999, self.proven)})
        updates, report = grid.plan(text, grid.find_all_evidence(gh, grid.thresholds(text), log=lambda m: None))
        out = grid.rewrite(text, updates, "2026-12-02")
        self.assertEqual(grid.grid_cells(out)["brussels:xfce"]["runs"], ["tuna-os/brussels:99999999999"])
        self.assertEqual(grid.thresholds(out)["brussels:xfce"], 99999999999)
        self.assertEqual(grid.rewrite(out, updates, "2026-12-03"), out)
        self.assertIn("https://github.com/tuna-os/brussels/actions/runs/99999999999", grid.report_markdown(report))
        self.assertEqual(grid.run_link("46285672565"), "https://github.com/tuna-os/tunaOS/actions/runs/46285672565")


if __name__ == "__main__":
    unittest.main()
