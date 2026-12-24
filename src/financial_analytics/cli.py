"""Command line: analyse every company in a folder and write the dashboard."""

import argparse
import sys
from pathlib import Path

from financial_analytics.analysis import analyze_company
from financial_analytics.loader import StatementError, load_companies
from financial_analytics.report import render_dashboard


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="financial-analytics", description=__doc__)
    parser.add_argument("--data", type=Path, default=Path("data"), help="folder of companies")
    parser.add_argument("--output", type=Path, default=Path("docs/index.html"), help="HTML file")
    args = parser.parse_args(argv)

    try:
        companies = load_companies(args.data)
    except StatementError as error:
        print(f"error: {error}", file=sys.stderr)
        return 1

    analyses = [analyze_company(company) for company in companies]
    for result in analyses:
        trend = result["trends"]["revenue"]
        fit = f"revenue trend R² {trend['r2']:.3f}" if trend else "too few years for a trend"
        print(f"{result['ticker']:<6}{len(result['years'])} years, {fit}")

    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(render_dashboard(analyses), encoding="utf-8")
    print(f"Dashboard written to {args.output}")
    return 0
