import numpy as np
import pandas as pd
import pytest
from scipy import stats

from financial_analytics.regression import fit_trend


def series(values, start=2015):
    return pd.Series(values, index=range(start, start + len(values)), dtype=float)


def test_exact_line_is_recovered():
    trend = fit_trend(series([10, 12, 14, 16]))
    assert trend.slope == pytest.approx(2)
    assert trend.r2 == pytest.approx(1)
    assert trend.forecast_years == [2019, 2020, 2021]
    assert trend.forecast == pytest.approx([18, 20, 22])
    assert trend.lower == pytest.approx(trend.forecast)


def test_interval_matches_a_direct_matrix_calculation():
    y = np.array([3.0, 4.1, 4.9, 6.4, 6.8, 8.3])
    trend = fit_trend(series(y), steps=1)

    design = np.column_stack([np.ones(6), np.arange(6)])
    beta, *_ = np.linalg.lstsq(design, y, rcond=None)
    variance = np.sum((y - design @ beta) ** 2) / 4
    new = np.array([1, 6])
    spread = np.sqrt(variance * (1 + new @ np.linalg.inv(design.T @ design) @ new))
    half_width = stats.t.ppf(0.95, df=4) * spread

    assert trend.forecast[0] == pytest.approx(new @ beta)
    assert trend.upper[0] - trend.forecast[0] == pytest.approx(half_width)
    assert trend.forecast[0] - trend.lower[0] == pytest.approx(half_width)


def test_missing_years_keep_their_place_on_the_time_axis():
    trend = fit_trend(series([10, None, 14, 16]))
    assert trend.n == 3
    assert trend.slope == pytest.approx(2)


def test_too_few_years_gives_no_trend():
    assert fit_trend(series([1, 2])) is None
