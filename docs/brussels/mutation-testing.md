---
sidebar_position: 12
title: "Mutation testing of the plan and pull comparison"
---

`scripts/compare_plan_pulls.py` decides the `pulls-failed`,
`pulls-not-the-cause` and `inconclusive` verdicts of the cache diagnosis
(`cache-diagnosis.yml`, #460). A wrong operator in it gives a wrong
diagnosis and no test failure unless a test pins that decision. `mutmut`
changes one operator, constant or string at a time and runs the tests: a
change that no test notices is a surviving mutant, and it marks a decision
that the tests do not pin (#500).

This is a manual check. It is not a required CI check and no workflow runs it.

## Run it

```bash
python3 -m venv /tmp/mutmut-venv
/tmp/mutmut-venv/bin/pip install mutmut==3.10.0 pytest pyyaml hypothesis
/tmp/mutmut-venv/bin/mutmut run          # about 30 seconds
/tmp/mutmut-venv/bin/mutmut results      # the mutants that were not killed
/tmp/mutmut-venv/bin/mutmut show scripts.compare_plan_pulls.x_decide__mutmut_1
rm -rf mutants                           # mutmut writes its copy of the repo here
```

Run it from the repository root. The `[mutmut]` section of `setup.cfg`
limits the run to `scripts/compare_plan_pulls.py` and uses
`tests/pytest/test_cache_diagnosis.py` and `tests/pytest/test_fuzz_log_parsers.py`
as the tests. `mutants/` is ignored by git and by `ruff`.

The tests load the script under the module name `scripts.compare_plan_pulls`
and call `main()` in the same process. mutmut matches the code that a test
runs to a mutant by that name, so a test that runs the script in a
subprocess, or loads it under another name, shows every mutant as "no tests".
`test_command_line_runs_in_isolated_mode` is the one test that runs the
script as a command.

## Result

`mutmut results` lists no surviving mutant in `parse_log`, `collect`,
`decide`, `find`, `table` or the `listed` counter of `main`. These remain:

- `read_lines` and `main`: the `encoding="utf-8"` argument of `open`,
  `read_text` and `write_text` replaced by `None`, left out, or written
  `"UTF-8"`. The tests run with a UTF-8 locale, where these behave the
  same. Only a run under another locale would tell them apart.
- `clean`: three mutants that make the `while` loop never end (a `not` in
  its condition, or a changed search string). mutmut stops them at its
  timeout and reports them as `timeout`, which is a kill.
- `decide`: `missing = None` replaced by `missing = ""` is the same
  program, so the line has `# pragma: no mutate`.

When you change the script, run the command again and add a test for each
mutant that survives, instead of adding the mutant to this list.
