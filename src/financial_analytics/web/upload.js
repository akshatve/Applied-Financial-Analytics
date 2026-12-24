// Runs the analysis in the browser. Mirrors loader.py, metrics.py and analysis.py.

const COLUMNS = {
  income: {
    revenue: ['totalRevenue', 'revenue'],
    gross_profit: ['grossProfit', 'gross_profit'],
    operating_income: ['operatingIncome', 'operating_income'],
    net_income: ['netIncome', 'net_income', 'netIncomeFromContinuingOperations'],
    ebitda: ['ebitda', 'EBITDA'],
    rd_expense: ['researchAndDevelopment', 'research_and_development'],
  },
  balance: {
    total_assets: ['totalAssets', 'total_assets'],
    total_liabilities: ['totalLiabilities', 'total_liabilities'],
    equity: ['totalShareholderEquity', 'stockholdersEquity'],
    long_term_debt: ['longTermDebtNoncurrent', 'longTermDebt', 'long_term_debt'],
    cash: ['cashAndCashEquivalentsAtCarryingValue', 'cashAndShortTermInvestments'],
    current_assets: ['totalCurrentAssets', 'current_assets'],
    current_liabilities: ['totalCurrentLiabilities', 'current_liabilities'],
    retained_earnings: ['retainedEarnings', 'retained_earnings'],
  },
  cashflow: {
    operating_cash_flow: ['operatingCashflow', 'netCashProvidedByOperatingActivities'],
    capex: ['capitalExpenditures', 'capital_expenditures'],
  },
};

const CURRENCY_SYMBOLS = { USD: '$', TWD: 'NT$' };

// Returns a map from fiscal year to that year's row.
function parseStatement(text, label) {
  const [header, ...lines] = text.trim().split(/\r?\n/);
  const cells = (row) => row.split(',').map((cell) => cell.trim().replace(/^"|"$/g, ''));
  const names = cells(header);
  if (!names.includes('fiscalDateEnding')) throw new Error(`${label}: no "fiscalDateEnding" column.`);

  const byYear = new Map();
  for (const row of lines) {
    const values = cells(row);
    const record = Object.fromEntries(names.map((name, i) => [name, values[i]]));
    const year = Number.parseInt(record.fiscalDateEnding, 10);
    if (!Number.isFinite(year)) continue;
    if (byYear.has(year)) throw new Error(`${label}: more than one row for ${year}. Use annual statements.`);
    byYear.set(year, record);
  }
  if (!byYear.size) throw new Error(`${label}: no dated rows.`);
  return byYear;
}

function toNumber(text) {
  if (text == null || text === '') return null;
  const value = Number(text);
  return Number.isFinite(value) ? value : null;
}

// The first alias that holds data, lined up with the income statement's years.
function readColumn(statement, aliases, years) {
  const column = aliases.find((alias) => [...statement.values()].some((row) => toNumber(row[alias]) != null));
  return years.map((year) => toNumber(statement.get(year)?.[column]));
}

function analyzeFiles(files, name) {
  const statements = {
    income: parseStatement(files.income, 'Income statement'),
    balance: parseStatement(files.balance, 'Balance sheet'),
    cashflow: parseStatement(files.cashflow, 'Cash flow'),
  };
  const years = [...statements.income.keys()].sort((a, b) => a - b);

  const series = {};
  for (const [statement, items] of Object.entries(COLUMNS)) {
    for (const [item, aliases] of Object.entries(items)) {
      series[item] = readColumn(statements[statement], aliases, years);
    }
  }

  const combine = (left, right, f) => series[left].map((value, i) => {
    const other = series[right][i];
    return value == null || other == null ? null : f(value, other);
  });
  const divide = (top, bottom) => combine(top, bottom, (a, b) => (b === 0 ? null : a / b));

  series.capex = series.capex.map((value) => (value == null ? null : Math.abs(value)));
  series.free_cash_flow = combine('operating_cash_flow', 'capex', (a, b) => a - b);
  series.gross_margin = divide('gross_profit', 'revenue');
  series.operating_margin = divide('operating_income', 'revenue');
  series.net_margin = divide('net_income', 'revenue');
  series.fcf_margin = divide('free_cash_flow', 'revenue');
  series.rd_share = divide('rd_expense', 'revenue');
  series.roa = divide('net_income', 'total_assets');
  series.roe = divide('net_income', 'equity');
  series.debt_to_equity = divide('long_term_debt', 'equity');
  series.current_ratio = divide('current_assets', 'current_liabilities');

  const last = years.length - 1;
  const growth = (key) => {
    const [previous, current] = [series[key][last - 1], series[key][last]];
    if (years[last - 1] !== years[last] - 1 || !previous || current == null) return null;
    return (current - previous) / Math.abs(previous);
  };
  const codes = years.map((year) => statements.income.get(year).reportedCurrency);
  const code = codes.filter((value) => /^[A-Z]{3}$/.test(value ?? '')).pop() ?? 'USD';

  return {
    name,
    currency: CURRENCY_SYMBOLS[code] ?? `${code} `,
    years,
    latest: Object.fromEntries(Object.entries(series).map(([key, values]) => [key, values[last]])),
    growth: Object.fromEntries(['revenue', 'net_income', 'free_cash_flow'].map((key) => [key, growth(key)])),
    series,
    trends: Object.fromEntries(METRIC_LABELS.map(([key]) => [key, fitTrend(years, series[key])])),
  };
}
