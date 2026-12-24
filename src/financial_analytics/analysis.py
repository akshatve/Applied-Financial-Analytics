"""Combine ratios and trends into the data the dashboard needs."""

from dataclasses import asdict
from typing import Any

import pandas as pd

from financial_analytics.config import CURRENCY_SYMBOLS
from financial_analytics.loader import Company
from financial_analytics.metrics import cagr, calculate_metrics, year_over_year
from financial_analytics.regression import fit_trend

TREND_METRICS = (
    "revenue",
    "net_income",
    "ebitda",
    "free_cash_flow",
    "gross_margin",
    "operating_margin",
    "net_margin",
    "roe",
    "roa",
    "debt_to_equity",
    "current_ratio",
)

GROWTH_METRICS = ("revenue", "net_income", "free_cash_flow")


def analyze_company(company: Company) -> dict[str, Any]:
    """Return a JSON-ready summary: latest values, growth, yearly series and trends."""
    metrics = calculate_metrics(company.statements)
    trends = {}
    for metric in TREND_METRICS:
        trend = fit_trend(metrics[metric])
        trends[metric] = asdict(trend) | {"cagr": cagr(metrics[metric])} if trend else None

    return {
        "ticker": company.ticker,
        "name": company.name,
        "currency": CURRENCY_SYMBOLS.get(company.currency, f"{company.currency} "),
        "years": [int(year) for year in metrics.index],
        "latest": {column: _number(metrics[column].iloc[-1]) for column in metrics},
        "growth": {metric: year_over_year(metrics[metric]) for metric in GROWTH_METRICS},
        "series": {column: [_number(v) for v in metrics[column]] for column in metrics},
        "trends": trends,
    }


def _number(value: float) -> float | None:
    return None if pd.isna(value) else float(value)
