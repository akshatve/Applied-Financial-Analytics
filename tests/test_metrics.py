import pandas as pd
import pytest

from financial_analytics.metrics import cagr, safe_divide, year_over_year


def series(values, start=2020):
    return pd.Series(values, index=range(start, start + len(values)), dtype=float)


def test_division_by_zero_is_missing():
    result = safe_divide(series([1, 2]), series([0, 4]))
    assert pd.isna(result[2020])
    assert result[2021] == 0.5


def test_cagr_uses_elapsed_years_when_a_year_is_missing():
    assert cagr(series([100, None, 121])) == pytest.approx(0.10)


@pytest.mark.parametrize("values", [[100], [-5, 10], [10, -5]])
def test_cagr_is_undefined_without_two_positive_ends(values):
    assert cagr(series(values)) is None


def test_growth_from_a_loss_to_a_profit_is_positive():
    assert year_over_year(series([-10, 5])) == pytest.approx(1.5)


def test_growth_needs_the_previous_year():
    assert year_over_year(series([10, None, 20])) is None
