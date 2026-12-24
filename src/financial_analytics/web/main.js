// Page start-up and navigation.

function showPage(name) {
  document.querySelectorAll('.page').forEach((page) => page.classList.toggle('active', page.id === `page-${name}`));
  document.querySelectorAll('.page-tab').forEach((tab) => tab.classList.toggle('active', tab.dataset.page === name));
}

function showCompany(index) {
  document.querySelectorAll('.company-tab').forEach((tab, i) => tab.classList.toggle('active', i === index));
  renderDashboard(document.getElementById('company-dashboard'), COMPANIES[index], 'company');
}

async function handleUpload(event) {
  event.preventDefault();
  const error = document.getElementById('upload-error');
  error.textContent = '';
  try {
    const read = (type) => document.getElementById(`upload-${type}`).files[0].text();
    const [income, balance, cashflow] = await Promise.all(['income', 'balance', 'cashflow'].map(read));
    const name = document.getElementById('upload-name').value.trim() || 'Your company';
    const company = analyzeFiles({ income, balance, cashflow }, name);
    renderDashboard(document.getElementById('upload-dashboard'), company, 'upload');
  } catch (problem) {
    error.textContent = `Could not analyse these files. ${problem.message}`;
  }
}

document.querySelectorAll('.page-tab').forEach((tab) => tab.addEventListener('click', () => showPage(tab.dataset.page)));
document.getElementById('upload-form').addEventListener('submit', handleUpload);

COMPANIES.forEach((company, index) => {
  const tab = document.createElement('button');
  tab.className = 'company-tab';
  tab.textContent = company.name;
  tab.addEventListener('click', () => showCompany(index));
  document.getElementById('company-tabs').append(tab);
});
if (COMPANIES.length) showCompany(0);
