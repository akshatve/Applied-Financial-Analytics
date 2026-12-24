// Number formatting. Missing values are always shown as a dash, never as zero.

const MISSING = '–';

function formatMoney(value, symbol) {
  if (value == null) return MISSING;
  const units = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']];
  const size = Math.abs(value);
  const [scale, suffix] = units.find(([limit]) => size >= limit) ?? [1, ''];
  const sign = value < 0 ? '-' : '';
  return `${sign}${symbol}${(size / scale).toFixed(suffix ? 1 : 0)}${suffix}`;
}

function formatPercent(value) {
  return value == null ? MISSING : `${(value * 100).toFixed(1)}%`;
}

function formatRatio(value) {
  return value == null ? MISSING : `${value.toFixed(2)}x`;
}

function formatPValue(value) {
  return value < 0.001 ? '< 0.001' : value.toFixed(3);
}

function escapeHtml(text) {
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(text).replace(/[&<>"']/g, (character) => entities[character]);
}
