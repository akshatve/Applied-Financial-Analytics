"""Linear trend with prediction intervals."""

from dataclasses import dataclass

import numpy as np
import pandas as pd
from scipy import stats

from financial_analytics.config import FORECAST_YEARS, INTERVAL_LEVEL

MIN_OBSERVATIONS = 3


@dataclass(frozen=True)
class Trend:
    slope: float
    r2: float
    t_stat: float
    p_value: float
    n: int
    forecast_years: list[int]
    forecast: list[float]
    lower: list[float]
    upper: list[float]


def fit_trend(
    series: pd.Series, steps: int = FORECAST_YEARS, level: float = INTERVAL_LEVEL
) -> Trend | None:
    """Fit ``value = intercept + slope * year`` by ordinary least squares and extrapolate.

    The interval is a prediction interval: it covers a single future value, so it includes both
    the uncertainty in the fitted line and the scatter around it:

        t * s * sqrt(1 + 1/n + (x* - mean(x))^2 / Sxx)

    Returns None when there are fewer than three observations.
    """
    values = series.dropna()
    n = len(values)
    if n < MIN_OBSERVATIONS:
        return None

    x = values.index.to_numpy(dtype=float)
    y = values.to_numpy(dtype=float)
    fit = stats.linregress(x, y)

    residuals = y - (fit.intercept + fit.slope * x)
    s = np.sqrt(np.sum(residuals**2) / (n - 2))
    sxx = np.sum((x - x.mean()) ** 2)

    future = series.index[-1] + np.arange(1, steps + 1)
    forecast = fit.intercept + fit.slope * future
    t_critical = stats.t.ppf((1 + level) / 2, df=n - 2)
    half_width = t_critical * s * np.sqrt(1 + 1 / n + (future - x.mean()) ** 2 / sxx)

    return Trend(
        slope=float(fit.slope),
        r2=float(fit.rvalue**2),
        t_stat=float(fit.slope / fit.stderr) if fit.stderr else 0.0,
        p_value=float(fit.pvalue),
        n=n,
        forecast_years=[int(year) for year in future],
        forecast=forecast.tolist(),
        lower=(forecast - half_width).tolist(),
        upper=(forecast + half_width).tolist(),
    )
