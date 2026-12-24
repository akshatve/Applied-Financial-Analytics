// Draws one company's dashboard. Used for both the included companies and uploaded files.

const METRIC_LABELS = [
  ['revenue', 'Revenue', 'money'],
  ['net_income', 'Net income', 'money'],
  ['ebitda', 'EBITDA', 'money'],
  ['free_cash_flow', 'Free cash flow', 'money'],
  ['gross_margin', 'Gross margin', 'percent'],
  ['operating_margin', 'Operating margin', 'percent'],
  ['net_margin', 'Net margin', 'percent'],
  ['roe', 'Return on equity', 'percent'],
  ['roa', 'Return on assets', 'percent'],
  ['debt_to_equity', 'Debt to equity', 'ratio'],
  ['current_ratio', 'Current ratio', 'ratio'],
];

const CURRENCY_NAMES = { $: 'US dollars', NT$: 'New Taiwan dollars' };

function growthNote(change) {
  if (change == null) return '';
  const direction = change >= 0 ? 'up' : 'down';
  return `<span class="${direction}">${change >= 0 ? '▲' : '▼'} ${formatPercent(Math.abs(change))}</span> on last year`;
}

function kpiCard(label, value, note) {
  return `<div class="card"><div class="label">${label}</div><div class="value">${value}</div><div class="note">${note}</div></div>`;
}

function chartCard(id, title, note) {
  return `<div class="card"><h3>${title}</h3><p class="note">${note}</p><div class="chart"><canvas id="${id}" role="img" aria-label="${title} chart"></canvas></div></div>`;
}

function renderDashboard(container, company, prefix) {
  const { latest, growth, trends, years } = company;
  const money = (value) => formatMoney(value, company.currency);
  const formats = { money, percent: formatPercent, ratio: formatRatio };
  const nextYear = years[years.length - 1] + 1;

  const forecastCards = METRIC_LABELS.slice(0, 4).map(([key, label]) => {
    const trend = trends[key];
    if (!trend) return kpiCard(`${label}, ${nextYear} trend`, MISSING, 'Too few years');
    const range = `${money(trend.lower[0])} to ${money(trend.upper[0])}`;
    return kpiCard(`${label}, ${nextYear} trend`, money(trend.forecast[0]), `${range} · R² ${trend.r2.toFixed(2)}`);
  });

  const rows = METRIC_LABELS.map(([key, label, kind]) => {
    const trend = trends[key];
    if (!trend) return `<tr><td>${label}</td><td colspan="7">Too few years</td></tr>`;
    const format = formats[kind];
    return `<tr>
      <td>${label}</td>
      <td class="${trend.slope >= 0 ? 'up' : 'down'}">${format(trend.slope)}</td>
      <td>${trend.r2.toFixed(3)}</td>
      <td>${trend.t_stat.toFixed(2)}</td>
      <td>${formatPValue(trend.p_value)}</td>
      <td>${format(trend.forecast[0])}</td>
      <td>${format(trend.lower[0])} to ${format(trend.upper[0])}</td>
      <td>${kind === 'money' ? formatPercent(trend.cagr) : MISSING}</td>
    </tr>`;
  });

  container.innerHTML = `
    <div class="company-title">
      <h1>${escapeHtml(company.name)}</h1>
      <p>Fiscal years ${years[0]} to ${years[years.length - 1]}, in ${escapeHtml(CURRENCY_NAMES[company.currency] ?? company.currency.trim())}</p>
    </div>
    <div class="grid grid-kpi">
      ${kpiCard('Revenue', money(latest.revenue), growthNote(growth.revenue))}
      ${kpiCard('Net income', money(latest.net_income), growthNote(growth.net_income))}
      ${kpiCard('Free cash flow', money(latest.free_cash_flow), growthNote(growth.free_cash_flow))}
      ${kpiCard('Gross margin', formatPercent(latest.gross_margin), `Operating ${formatPercent(latest.operating_margin)}`)}
      ${kpiCard('Return on equity', formatPercent(latest.roe), `On assets ${formatPercent(latest.roa)}`)}
      ${kpiCard('Debt to equity', formatRatio(latest.debt_to_equity), `Current ratio ${formatRatio(latest.current_ratio)}`)}
    </div>
    <div class="grid grid-forecast">${forecastCards.join('')}</div>

    <h2>Growth and profitability</h2>
    <div class="grid grid-two">
      ${chartCard(`${prefix}-revenue`, 'Revenue and net income', 'Dashed: linear trend. Shaded: 90% prediction interval.')}
      ${chartCard(`${prefix}-margins`, 'Margins', 'Share of revenue kept at each stage')}
    </div>
    <div class="grid grid-three">
      ${chartCard(`${prefix}-ebitda`, 'EBITDA', 'With linear trend')}
      ${chartCard(`${prefix}-returns`, 'Returns', 'Net income relative to equity and assets')}
      ${chartCard(`${prefix}-rd`, 'R&amp;D spending', 'Share of revenue')}
    </div>

    <h2>Cash flow and balance sheet</h2>
    <div class="grid grid-two">
      ${chartCard(`${prefix}-cash-flow`, 'Cash flow', 'Free cash flow is operating cash flow minus capital spending')}
      ${chartCard(`${prefix}-capital`, 'Capital structure', 'Assets are funded by liabilities and equity')}
    </div>
    <div class="grid grid-three">
      ${chartCard(`${prefix}-debt`, 'Debt to equity', 'Long-term debt divided by equity')}
      ${chartCard(`${prefix}-liquidity`, 'Current ratio', 'Current assets divided by current liabilities')}
      ${chartCard(`${prefix}-retained`, 'Retained earnings and cash', 'Year-end balances')}
    </div>

    <h2>Regression results</h2>
    <div class="card table-scroll">
      <table>
        <thead><tr>
          <th>Metric</th><th>Change per year</th><th>R²</th><th>t</th><th>p-value</th>
          <th>${nextYear} trend</th><th>90% prediction interval</th><th>CAGR</th>
        </tr></thead>
        <tbody>${rows.join('')}</tbody>
      </table>
    </div>`;

  drawCompanyCharts(company, prefix, money);
}

function drawCompanyCharts({ years, series, trends }, prefix, money) {
  const { cyan, violet, amber, green, red } = COLORS;
  const futureYears = Array.from({ length: FORECAST_YEARS }, (_, i) => `${years[years.length - 1] + i + 1}`);
  const extended = [...years.map(String), ...futureYears];
  const trend = (key, label, color, options) => trendDatasets(label, series[key], trends[key], color, options);

  drawChart(`${prefix}-revenue`, 'line', extended, [
    ...trend('revenue', 'Revenue', cyan),
    ...trend('net_income', 'Net income', amber),
  ], money);
  drawChart(`${prefix}-margins`, 'line', years, [
    line('Gross', series.gross_margin, cyan),
    line('Operating', series.operating_margin, violet),
    line('Net', series.net_margin, amber),
  ], formatPercent);
  drawChart(`${prefix}-ebitda`, 'line', extended, trend('ebitda', 'EBITDA', violet), money);
  drawChart(`${prefix}-returns`, 'line', years, [
    line('On equity', series.roe, cyan),
    line('On assets', series.roa, green),
  ], formatPercent);
  drawChart(`${prefix}-rd`, 'line', years, [line('R&D', series.rd_share, amber)], formatPercent);
  drawChart(`${prefix}-cash-flow`, 'bar', years, [
    bars('Operating', series.operating_cash_flow, cyan),
    bars('Capital spending', series.capex.map((value) => (value == null ? null : -value)), red),
    bars('Free', series.free_cash_flow, green),
  ], money);
  drawChart(`${prefix}-capital`, 'bar', years, [
    bars('Assets', series.total_assets, cyan),
    bars('Liabilities', series.total_liabilities, red),
    bars('Equity', series.equity, green),
  ], money);
  drawChart(`${prefix}-debt`, 'line', extended, trend('debt_to_equity', 'Debt to equity', amber), formatRatio);
  drawChart(`${prefix}-liquidity`, 'line', extended, trend('current_ratio', 'Current ratio', green), formatRatio);
  drawChart(`${prefix}-retained`, 'line', years, [
    line('Retained earnings', series.retained_earnings, violet),
    line('Cash', series.cash, green),
  ], money);
}
