"""Checks on the included companies and the generated page."""

import hashlib
import json
from pathlib import Path

import pytest

from financial_analytics.analysis import analyze_company
from financial_analytics.cli import main
from financial_analytics.config import STATEMENTS
from financial_analytics.loader import load_companies
from financial_analytics.report import render_dashboard

DATA = Path(__file__).parents[1] / "data"


@pytest.fixture(scope="module")
def results():
    return {r["ticker"]: r for r in map(analyze_company, load_companies(DATA))}


def test_every_company_has_its_own_data():
    """Guards against one company's files being saved in another company's folder."""
    for statement in STATEMENTS:
        paths = list(DATA.glob(f"*/{statement}.csv"))
        assert len({hashlib.sha256(p.read_bytes()).digest() for p in paths}) == len(paths)


def test_balance_sheets_balance():
    for company in load_companies(DATA):
        s = company.statements
        gap = (s["total_assets"] - s["total_liabilities"] - s["equity"]).abs() / s["total_assets"]
        assert gap.iloc[-1] < 0.01, company.ticker


def test_meta_free_cash_flow_margin_uses_matching_years(results):
    latest = results["META"]["latest"]
    assert latest["fcf_margin"] == pytest.approx(latest["free_cash_flow"] / latest["revenue"])
    assert latest["fcf_margin"] == pytest.approx(0.229, abs=0.001)


def test_tsmc_is_labelled_in_taiwan_dollars(results):
    assert results["TSM"]["currency"] == "NT$"


def test_page_is_complete_and_script_safe(results):
    page = render_dashboard([results["AAPL"] | {"name": "</script><script>alert(1)"}])
    assert "{{" not in page
    assert "</script><script>alert(1)" not in page


def test_command_line_writes_the_dashboard(tmp_path, capsys):
    output = tmp_path / "out" / "index.html"
    assert main(["--data", str(DATA), "--output", str(output)]) == 0
    assert "NVIDIA" in output.read_text(encoding="utf-8")
    assert main(["--data", str(tmp_path / "none"), "--output", str(output)]) == 1
    assert "error:" in capsys.readouterr().err


def test_published_dashboard_is_up_to_date(results):
    page = (DATA.parent / "docs" / "index.html").read_text(encoding="utf-8")
    start = page.index("const COMPANIES = ") + len("const COMPANIES = ")
    published, _ = json.JSONDecoder().raw_decode(page, start)
    assert [c["ticker"] for c in published] == list(results)
    for company in published:
        for metric, value in results[company["ticker"]]["latest"].items():
            assert company["latest"][metric] == (value if value is None else pytest.approx(value))
