# Applied Financial Analytics Using Data Science

**How can data science be used to analyse financial performance and identify what drives profitability?**

This project turns up to 20 years of company financial statements into an interactive dashboard of
ratios, regression trends and forecasts. It started as my Applied Financial Analytics project for DDSC.

![Python 3.10+](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)
![pandas](https://img.shields.io/badge/pandas-150458?logo=pandas&logoColor=white)
![SciPy](https://img.shields.io/badge/SciPy-8CAAE6?logo=scipy&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)

### [▶ Open the live dashboard](https://akshatve.github.io/Applied-Financial-Analytics/)

[![Dashboard showing Apple's key figures, revenue forecast and margins](docs/images/dashboard.png)](https://akshatve.github.io/Applied-Financial-Analytics/)

## What it does

- **Compares six companies** on growth, margins, returns, cash flow, debt and liquidity.
- **Fits a linear regression** to 11 metrics per company, with R², t-statistics and p-values.
- **Forecasts three years ahead** with 90% prediction intervals.
- **Analyses your own files.** Upload three CSVs and the same model runs in your browser, without a server.

## What I found

| Company | Latest revenue | Net margin | Return on equity | Revenue growth per year | Linear fit (R²) |
|---|---:|---:|---:|---:|---:|
| Apple | $416.2B | 26.9% | 151.9% | 17.5% | 0.97 |
| Alphabet | $403.0B | 32.8% | 31.8% | 21.1% | 0.88 |
| Keysight | $5.4B | 15.7% | 14.4% | 3.5% | 0.81 |
| Meta | $201.0B | 30.1% | 27.8% | 49.0% | 0.86 |
| NVIDIA | $130.5B | 55.8% | 91.9% | 23.5% | 0.42 |
| TSMC | NT$3.8T | 45.1% | 32.1% | 14.0% | 0.78 |

<sub>Latest fiscal year in the data: fiscal 2025 for every company, which ended in January 2025 for NVIDIA. Growth is the compound
annual rate since the first year in the data: 2006, or 2007 for Meta and 2011 for Keysight.</sub>

- **A straight line suits steady growth.** It explains 97% of the variation in Apple's revenue.
- **It fails when growth accelerates.** For NVIDIA it explains only 42%, and its 2026 trend of $51.7B is far
  below the $130.5B already reported for 2025.
- **A high return on equity can mislead.** Apple's 151.9% partly reflects a small equity base: its return on
  assets is 31.2%.

## How it works

```mermaid
flowchart LR
    A[Statement CSVs] --> B[loader.py<br>join by fiscal year]
    B --> C[metrics.py<br>financial ratios]
    C --> D[regression.py<br>trends and intervals]
    D --> E[analysis.py<br>company summary]
    E --> F[report.py<br>one HTML dashboard]
```

```text
├── data/                     One folder of statements per company
├── docs/index.html           The finished dashboard
├── src/financial_analytics/
│   ├── loader.py             Reads and joins the statements
│   ├── metrics.py            Ratios and growth rates
│   ├── regression.py         Linear trend and prediction intervals
│   ├── analysis.py           Combines results for each company
│   ├── report.py             Builds the dashboard
│   ├── cli.py                Command line
│   └── web/                  Dashboard page, styles and scripts
└── tests/                    28 automated tests
```

Each trend is an ordinary least squares fit of a metric against the fiscal year. The forecast range is a
**prediction interval**, so it allows for scatter around the line as well as uncertainty in the line itself:

$$\hat{y}_* \pm t_{0.95,\,n-2} \cdot s \sqrt{1 + \frac{1}{n} + \frac{(x_* - \bar{x})^2}{\sum (x_i - \bar{x})^2}}$$

## Run it

```bash
python -m venv .venv && source .venv/bin/activate
pip install -e ".[dev]"
financial-analytics     # rebuilds docs/index.html
pytest                  # runs the tests
```

To add a company, create `data/<TICKER>/` with `income.csv`, `balance.csv` and `cashflow.csv`, then run
`financial-analytics` again.

## Data quality

Financial data often goes wrong without any error message, so the tests check for problems found while building this:

- **Joining by row instead of year.** Meta's cash flow data starts two years after its income statement. Joining by
  position gave a free cash flow margin of 34.2% instead of 22.9%.
- **Columns that exist but are empty.** The loader skips them and uses the next matching column.
- **Duplicated files.** A test fails if two companies share the same statement file.
- **Mixed currencies.** TSMC is shown in New Taiwan dollars, not US dollars.
- **Two versions of the model.** Tests compare the JavaScript upload results with the Python results.

## Limitations

- Forecasts are straight-line extrapolations and have not been tested on unseen years.
- Annual data gives at most 20 points per company, and yearly results are not independent of each other.
  The p-values are therefore a guide, not proof.
- Trends describe what happened, not what caused it. This is not investment advice.

## Data source

The statements were exported from [Alpha Vantage](https://www.alphavantage.co/) and are included for educational,
non-commercial use. Their [terms of service](https://www.alphavantage.co/terms_of_service/) apply to the data.
