"""The upload page repeats the analysis in JavaScript, so both versions must agree."""

import json
import shutil
import subprocess
from importlib.resources import files
from pathlib import Path

import pytest

from financial_analytics.analysis import analyze_company
from financial_analytics.config import STATEMENTS
from financial_analytics.loader import load_company

DATA = Path(__file__).parents[1] / "data"

RUNNER = """
const fs = require('fs');
const [folder] = process.argv.slice(2);
const read = (name) => fs.readFileSync(`${folder}/${name}.csv`, 'utf8');
const inputs = Object.fromEntries(%s.map((name) => [name, read(name)]));
console.log(JSON.stringify(analyzeFiles(inputs, 'test')));
"""


def assert_same_numbers(actual, expected, label=""):
    """Compare values, requiring missing ones (None) to be missing in both."""
    assert actual.keys() == expected.keys()
    for key, value in expected.items():
        if value is None:
            assert actual[key] is None, f"{label} {key}"
        else:
            assert actual[key] == pytest.approx(value, rel=1e-6, abs=1e-9), f"{label} {key}"


@pytest.mark.skipif(shutil.which("node") is None, reason="Node.js is not installed")
@pytest.mark.parametrize("ticker", ["AAPL", "META", "TSM"])
def test_javascript_matches_python(ticker, tmp_path):
    web = files("financial_analytics") / "web"
    scripts = [
        (web / name).read_text(encoding="utf-8")
        for name in ("format.js", "stats.js", "dashboard.js", "upload.js")
    ]
    program = tmp_path / "run.js"
    program.write_text("\n".join([*scripts, RUNNER % json.dumps(STATEMENTS)]), encoding="utf-8")
    output = subprocess.run(
        ["node", str(program), str(DATA / ticker)], capture_output=True, text=True, check=True
    )
    browser = json.loads(output.stdout)
    python = analyze_company(load_company(DATA / ticker))

    assert browser["years"] == python["years"]
    assert browser["currency"] == python["currency"]
    assert_same_numbers(browser["latest"], python["latest"])
    assert_same_numbers(browser["growth"], python["growth"])
    for column, values in python["series"].items():
        assert_same_numbers(dict(enumerate(browser["series"][column])), dict(enumerate(values)))
    for metric, expected in python["trends"].items():
        for field, value in expected.items():
            actual = browser["trends"][metric][field]
            if isinstance(value, list):
                actual, value = dict(enumerate(actual)), dict(enumerate(value))
            else:
                actual, value = {field: actual}, {field: value}
            assert_same_numbers(actual, value, metric)
