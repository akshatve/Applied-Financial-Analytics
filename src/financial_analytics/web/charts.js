// Chart.js helpers. A solid line is reported data, a dashed line is the regression forecast and
// the shaded band is its 90% prediction interval.

const COLORS = {
  cyan: '#22d3ee',
  violet: '#a78bfa',
  amber: '#fbbf24',
  green: '#34d399',
  red: '#f87171',
};

const openCharts = new Map();

function drawChart(id, type, labels, datasets, format) {
  openCharts.get(id)?.destroy();
  const axis = { grid: { color: '#1c2637' }, ticks: { color: '#9aa8bd' } };
  openCharts.set(id, new Chart(document.getElementById(id), {
    type,
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      scales: { x: axis, y: { ...axis, ticks: { ...axis.ticks, callback: (value) => format(value) } } },
      plugins: {
        legend: {
          labels: { color: '#9aa8bd', usePointStyle: true, pointStyle: type === 'bar' ? 'rectRounded' : 'line', filter: (item) => !item.text.startsWith('Interval') },
        },
        tooltip: { callbacks: { label: (item) => `${item.dataset.label}: ${format(item.parsed.y)}` } },
      },
    },
  }));
}

// Datasets for one metric: reported values, then its forecast and interval if there is a trend.
function trendDatasets(label, values, trend, color, { band = true } = {}) {
  const reported = {
    label, data: values, borderColor: color, backgroundColor: color, borderWidth: 2, pointRadius: 2, tension: 0.25,
  };
  if (!trend) return [reported];

  const gap = Array(values.length - 1).fill(null);
  const latest = values[values.length - 1];
  const extend = (future, start) => [...gap, start, ...future];
  const forecast = {
    label: `${label} forecast`,
    data: extend(trend.forecast, latest),
    borderColor: color,
    backgroundColor: color,
    borderDash: [5, 4],
    borderWidth: 2,
    pointRadius: 2,
  };
  if (!band) return [reported, forecast];

  const edge = { borderWidth: 0, pointRadius: 0, pointHitRadius: 0, backgroundColor: `${color}26` };
  return [
    reported,
    forecast,
    { ...edge, label: 'Interval low', data: extend(trend.lower, null), fill: false },
    { ...edge, label: 'Interval high', data: extend(trend.upper, null), fill: '-1' },
  ];
}

function bars(label, values, color) {
  return { label, data: values, backgroundColor: `${color}b3`, borderRadius: 2 };
}

function line(label, values, color) {
  return { label, data: values, borderColor: color, backgroundColor: color, borderWidth: 2, pointRadius: 2, tension: 0.25 };
}
