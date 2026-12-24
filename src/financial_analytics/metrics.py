"""Financial ratios calculated from the joined statements."""

import pandas as pd


def safe_divide(numerator: pd.Series, denominator: pd.Series) -> pd.Series:
    """Divide, giving NaN instead of infinity where the denominator is zero."""
    return numerator / denominator.where(denominator != 0)


def calculate_metrics(statements: pd.DataFrame) -> pd.DataFrame:
    """Return the statements with free cash flow and ratio columns added."""
    s = statements.copy()
    s["capex"] = s["capex"].abs()  # providers differ on the sign
    s["free_cash_flow"] = s["operating_cash_flow"] - s["capex"]

    s["gross_margin"] = safe_divide(s["gross_profit"], s["revenue"])
    s["operating_margin"] = safe_divide(s["operating_income"], s["revenue"])
    s["net_margin"] = safe_divide(s["net_income"], s["revenue"])
    s["fcf_margin"] = safe_divide(s["free_cash_flow"], s["revenue"])
    s["rd_share"] = safe_divide(s["rd_expense"], s["revenue"])

    s["roa"] = safe_divide(s["net_income"], s["total_assets"])
    s["roe"] = safe_divide(s["net_income"], s["equity"])
    s["debt_to_equity"] = safe_divide(s["long_term_debt"], s["equity"])
    s["current_ratio"] = safe_divide(s["current_assets"], s["current_liabilities"])
    return s


def year_over_year(series: pd.Series) -> float | None:
    """Change from the previous fiscal year to the latest one."""
    latest = series.index[-1]
    if latest - 1 not in series.index:
        return None
    previous, current = series[latest - 1], series[latest]
    if pd.isna(previous) or pd.isna(current) or previous == 0:
        return None
    return float((current - previous) / abs(previous))


def cagr(series: pd.Series) -> float | None:
    """Compound annual growth rate between the first and last reported years."""
    values = series.dropna()
    if len(values) < 2 or values.iloc[0] <= 0 or values.iloc[-1] <= 0:
        return None
    years = values.index[-1] - values.index[0]
    return float((values.iloc[-1] / values.iloc[0]) ** (1 / years) - 1)
