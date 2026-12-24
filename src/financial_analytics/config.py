"""Settings shared across the project."""

FORECAST_YEARS = 3
INTERVAL_LEVEL = 0.90

STATEMENTS = ("income", "balance", "cashflow")

COMPANY_NAMES = {
    "AAPL": "Apple",
    "GOOG": "Alphabet",
    "KEYS": "Keysight",
    "META": "Meta",
    "NVDA": "NVIDIA",
    "TSM": "TSMC",
}

CURRENCY_SYMBOLS = {"USD": "$", "TWD": "NT$"}

# Our name for each line item -> column names used by data providers, in order of preference.
COLUMN_ALIASES = {
    "income": {
        "revenue": ["totalRevenue", "revenue"],
        "gross_profit": ["grossProfit", "gross_profit"],
        "operating_income": ["operatingIncome", "operating_income"],
        "net_income": ["netIncome", "net_income", "netIncomeFromContinuingOperations"],
        "ebitda": ["ebitda", "EBITDA"],
        "rd_expense": ["researchAndDevelopment", "research_and_development"],
    },
    "balance": {
        "total_assets": ["totalAssets", "total_assets"],
        "total_liabilities": ["totalLiabilities", "total_liabilities"],
        "equity": ["totalShareholderEquity", "stockholdersEquity"],
        "long_term_debt": ["longTermDebtNoncurrent", "longTermDebt", "long_term_debt"],
        "cash": ["cashAndCashEquivalentsAtCarryingValue", "cashAndShortTermInvestments"],
        "current_assets": ["totalCurrentAssets", "current_assets"],
        "current_liabilities": ["totalCurrentLiabilities", "current_liabilities"],
        "retained_earnings": ["retainedEarnings", "retained_earnings"],
    },
    "cashflow": {
        "operating_cash_flow": ["operatingCashflow", "netCashProvidedByOperatingActivities"],
        "capex": ["capitalExpenditures", "capital_expenditures"],
    },
}
