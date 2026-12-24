// Ordinary least squares with prediction intervals. Mirrors regression.py, so uploaded files get
// the same results as the Python pipeline (checked in tests/test_browser_parity.py).

const FORECAST_YEARS = 3;
const INTERVAL_LEVEL = 0.9;

function logGamma(x) {
  const coefficients = [
    76.18009172947146, -86.50532032941677, 24.01409824083091,
    -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5,
  ];
  const base = x + 5.5 - (x + 0.5) * Math.log(x + 5.5);
  const series = coefficients.reduce((sum, c, i) => sum + c / (x + 1 + i), 1.000000000190015);
  return -base + Math.log((2.5066282746310005 * series) / x);
}

// Regularised incomplete beta function, by continued fraction (Lentz's method).
function incompleteBeta(x, a, b) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  if (x > (a + 1) / (a + b + 2)) return 1 - incompleteBeta(1 - x, b, a);

  const front = Math.exp(
    logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x),
  );
  const guard = (value) => (Math.abs(value) < 1e-300 ? 1e-300 : value);
  let c = 1;
  let d = 1 / guard(1 - ((a + b) * x) / (a + 1));
  let result = d;
  for (let m = 1; m <= 300; m += 1) {
    const even = (m * (b - m) * x) / ((a + 2 * m - 1) * (a + 2 * m));
    d = 1 / guard(1 + even * d);
    c = guard(1 + even / c);
    result *= d * c;
    const odd = (-(a + m) * (a + b + m) * x) / ((a + 2 * m) * (a + 2 * m + 1));
    d = 1 / guard(1 + odd * d);
    c = guard(1 + odd / c);
    result *= d * c;
    if (Math.abs(d * c - 1) < 1e-14) break;
  }
  return (front * result) / a;
}

// Two-sided p-value of Student's t distribution.
function tTestPValue(t, df) {
  return incompleteBeta(df / (df + t * t), df / 2, 0.5);
}

// Critical t value for a two-sided interval, found by bisection.
function tCritical(level, df) {
  let low = 0;
  let high = 1000;
  for (let i = 0; i < 100; i += 1) {
    const middle = (low + high) / 2;
    if (tTestPValue(middle, df) > 1 - level) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

function growthRate(points) {
  if (points.length < 2) return null;
  const [firstYear, first] = points[0];
  const [lastYear, last] = points[points.length - 1];
  return first > 0 && last > 0 ? (last / first) ** (1 / (lastYear - firstYear)) - 1 : null;
}

function fitTrend(years, values) {
  const points = years.map((year, i) => [year, values[i]]).filter(([, value]) => value != null);
  const n = points.length;
  if (n < 3) return null;

  const mean = (numbers) => numbers.reduce((sum, value) => sum + value, 0) / n;
  const xMean = mean(points.map(([x]) => x));
  const yMean = mean(points.map(([, y]) => y));
  const sum = (f) => points.reduce((total, [x, y]) => total + f(x - xMean, y - yMean), 0);
  const sxx = sum((dx) => dx * dx);
  const syy = sum((dx, dy) => dy * dy);
  const slope = sum((dx, dy) => dx * dy) / sxx;
  const residual = sum((dx, dy) => (dy - slope * dx) ** 2);
  const s = Math.sqrt(residual / (n - 2));
  const standardError = s / Math.sqrt(sxx);
  const tStat = standardError ? slope / standardError : 0;

  const forecastYears = Array.from({ length: FORECAST_YEARS }, (_, i) => years[years.length - 1] + i + 1);
  const forecast = forecastYears.map((year) => yMean + slope * (year - xMean));
  const critical = tCritical(INTERVAL_LEVEL, n - 2);
  const halfWidth = forecastYears.map(
    (year) => critical * s * Math.sqrt(1 + 1 / n + (year - xMean) ** 2 / sxx),
  );

  return {
    slope,
    r2: syy ? 1 - residual / syy : 0,
    t_stat: tStat,
    p_value: standardError ? tTestPValue(tStat, n - 2) : 1,
    n,
    forecast_years: forecastYears,
    forecast,
    lower: forecast.map((value, i) => value - halfWidth[i]),
    upper: forecast.map((value, i) => value + halfWidth[i]),
    cagr: growthRate(points),
  };
}
