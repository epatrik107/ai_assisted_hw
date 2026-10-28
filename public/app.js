// Frontend of the finance tracker. Plain JavaScript, no framework.
// All business rules are enforced by the backend; this file only shows data and errors.

const $ = (id) => document.getElementById(id);

const state = {
  token: localStorage.getItem('token'),
  authMode: 'login', // or 'register'
  categories: [],
  editingId: null, // id of the transaction being edited, or null when adding
};

// ---------- helpers ----------

// Calls the REST API. Returns the parsed JSON body, or throws an Error with the
// server's message (and field errors) when the response is not 2xx.
async function api(method, path, body) {
  const headers = { 'Content-Type': 'application/json' };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  const res = await fetch(`/api${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = res.status === 204 ? null : await res.json().catch(() => null);

  if (res.status === 401 && path !== '/auth/login') {
    showAuth();
  }
  if (!res.ok) {
    const error = new Error(data?.error || `Request failed (${res.status})`);
    error.status = res.status;
    error.fields = data?.fields || {};
    throw error;
  }
  return data;
}

// "1234567.50" -> "1,234,567.50"
function money(text) {
  return text.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function centsToText(cents) {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  return money(`${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`);
}

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  Object.assign(node, props);
  for (const child of children) node.append(child);
  return node;
}

// ---------- login / register ----------

function showAuth() {
  state.token = null;
  localStorage.removeItem('token');
  $('app-view').hidden = true;
  $('auth-view').hidden = false;
}

function setAuthMode(mode) {
  state.authMode = mode;
  $('tab-login').classList.toggle('active', mode === 'login');
  $('tab-register').classList.toggle('active', mode === 'register');
  $('auth-submit').textContent = mode === 'login' ? 'Log in' : 'Create account';
  $('auth-hint').hidden = mode === 'login';
  $('auth-password').autocomplete = mode === 'login' ? 'current-password' : 'new-password';
  $('auth-error').textContent = '';
}

$('tab-login').addEventListener('click', () => setAuthMode('login'));
$('tab-register').addEventListener('click', () => setAuthMode('register'));

$('auth-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  $('auth-error').textContent = '';
  try {
    const data = await api('POST', `/auth/${state.authMode}`, {
      email: $('auth-email').value,
      password: $('auth-password').value,
    });
    state.token = data.token;
    localStorage.setItem('token', data.token);
    $('auth-password').value = '';
    await showApp(data.user);
  } catch (err) {
    $('auth-error').textContent = err.message;
  }
});

$('logout').addEventListener('click', async () => {
  try {
    await api('POST', '/auth/logout');
  } finally {
    showAuth();
  }
});

async function showApp(user) {
  $('user-email').textContent = user.email;
  $('auth-view').hidden = true;
  $('app-view').hidden = false;
  if (!$('month').value) $('month').value = today().slice(0, 7);
  resetTxForm();
  await loadCategories();
  await Promise.all([loadDashboard(), loadTransactions()]);
}

// ---------- dashboard (AC3, AC4) ----------

async function loadDashboard() {
  const month = $('month').value;
  if (!month) return;
  const stats = await api('GET', `/stats?month=${month}`);

  $('stat-income').textContent = money(stats.income);
  $('stat-expense').textContent = money(stats.expense);
  $('stat-balance').textContent = money(stats.balance);
  $('stat-balance').className = stats.balanceCents < 0 ? 'expense' : '';

  const budget = stats.budget;
  $('budget-error').textContent = '';
  $('budget-amount').value = budget ? budget.amount : '';
  $('budget-remove').hidden = !budget;
  $('budget-progress').hidden = !budget;
  $('budget-warning').hidden = !(budget && budget.reached);
  if (budget) {
    const percent = Math.min(100, (stats.expenseCents / budget.amountCents) * 100);
    $('budget-bar').style.width = `${percent}%`;
    $('budget-progress').classList.toggle('reached', budget.reached);
    $('budget-text').textContent =
      `Spent ${money(stats.expense)} of ${money(budget.amount)} (${Math.round((stats.expenseCents / budget.amountCents) * 100)}%).`;
  } else {
    $('budget-text').textContent = 'No budget set for this month.';
  }

  drawChart(stats.byCategory.filter((c) => c.expenseCents > 0));
}

// Horizontal bar per category, longest bar = biggest expense.
function drawChart(rows) {
  const chart = $('chart');
  chart.replaceChildren();
  if (rows.length === 0) {
    chart.append(el('p', { className: 'muted', textContent: 'No expenses in this month.' }));
    return;
  }
  const max = Math.max(...rows.map((r) => r.expenseCents));
  for (const row of rows) {
    const bar = el('div', { className: 'bar' });
    bar.style.width = `${(row.expenseCents / max) * 100}%`;
    chart.append(el('div', { className: 'chart-row' }, [
      el('span', { className: 'chart-label', textContent: row.name, title: row.name }),
      el('div', { className: 'bar-track' }, [bar]),
      el('span', { className: 'num', textContent: centsToText(row.expenseCents) }),
    ]));
  }
}

$('month').addEventListener('change', () => loadDashboard());

$('budget-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  $('budget-error').textContent = '';
  try {
    await api('PUT', `/budgets/${$('month').value}`, { amount: $('budget-amount').value });
    await loadDashboard();
  } catch (err) {
    $('budget-error').textContent = err.message;
  }
});

$('budget-remove').addEventListener('click', async () => {
  await api('DELETE', `/budgets/${$('month').value}`);
  await loadDashboard();
});

// ---------- categories (AC8) ----------

async function loadCategories() {
  state.categories = await api('GET', '/categories');
  renderCategoryOptions();
  renderCategoryList();
}

function renderCategoryOptions() {
  const txSelect = $('tx-category');
  const filterSelect = $('filter-category');
  const txValue = txSelect.value;
  const filterValue = filterSelect.value;

  txSelect.replaceChildren(el('option', { value: '', textContent: 'Choose a category' }));
  filterSelect.replaceChildren(el('option', { value: '', textContent: 'All categories' }));
  for (const c of state.categories) {
    txSelect.append(el('option', { value: c.id, textContent: c.name }));
    filterSelect.append(el('option', { value: c.id, textContent: c.name }));
  }
  txSelect.value = txValue;
  filterSelect.value = filterValue;
}

function renderCategoryList() {
  const list = $('cat-list');
  list.replaceChildren();
  for (const category of state.categories) {
    const rename = el('button', { type: 'button', className: 'small ghost', textContent: 'Rename' });
    const remove = el('button', { type: 'button', className: 'small ghost', textContent: 'Delete' });
    const item = el('li', {}, [el('span', { textContent: category.name }), rename, remove]);
    rename.addEventListener('click', () => startRename(item, category));
    remove.addEventListener('click', () => deleteCategory(category));
    list.append(item);
  }
}

function startRename(item, category) {
  const input = el('input', { value: category.name, maxLength: 50 });
  const save = el('button', { type: 'button', className: 'small', textContent: 'Save' });
  const cancel = el('button', { type: 'button', className: 'small ghost', textContent: 'Cancel' });
  item.replaceChildren(input, save, cancel);
  input.focus();

  save.addEventListener('click', async () => {
    $('cat-error').textContent = '';
    try {
      await api('PUT', `/categories/${category.id}`, { name: input.value });
      await refreshAll();
    } catch (err) {
      $('cat-error').textContent = err.message;
    }
  });
  cancel.addEventListener('click', () => renderCategoryList());
}

async function deleteCategory(category) {
  $('cat-error').textContent = '';
  if (!confirm(`Delete category "${category.name}"?`)) return;
  try {
    await api('DELETE', `/categories/${category.id}`);
    await loadCategories();
  } catch (err) {
    $('cat-error').textContent = err.message;
  }
}

$('cat-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  $('cat-error').textContent = '';
  try {
    await api('POST', '/categories', { name: $('cat-name').value });
    $('cat-name').value = '';
    await loadCategories();
  } catch (err) {
    $('cat-error').textContent = err.message;
  }
});

// ---------- transactions (AC1, AC2, AC5) ----------

function filterQuery() {
  const params = new URLSearchParams();
  if ($('filter-from').value) params.set('from', $('filter-from').value);
  if ($('filter-to').value) params.set('to', $('filter-to').value);
  if ($('filter-category').value) params.set('categoryId', $('filter-category').value);
  const query = params.toString();
  return query ? `?${query}` : '';
}

async function loadTransactions() {
  $('filter-error').textContent = '';
  let transactions;
  try {
    transactions = await api('GET', `/transactions${filterQuery()}`);
  } catch (err) {
    $('filter-error').textContent = err.message;
    return;
  }

  const body = $('tx-list');
  body.replaceChildren();
  $('tx-empty').hidden = transactions.length > 0;
  for (const tx of transactions) {
    const sign = tx.type === 'income' ? '+' : '-';
    const edit = el('button', { type: 'button', className: 'small ghost', textContent: 'Edit' });
    const remove = el('button', { type: 'button', className: 'small ghost', textContent: 'Delete' });
    edit.addEventListener('click', () => startEdit(tx));
    remove.addEventListener('click', () => deleteTransaction(tx));
    body.append(el('tr', {}, [
      el('td', { textContent: tx.date }),
      el('td', { textContent: tx.categoryName }),
      el('td', { textContent: tx.note }),
      el('td', { className: `num ${tx.type}`, textContent: `${sign}${money(tx.amount)}` }),
      el('td', { className: 'actions' }, [edit, remove]),
    ]));
  }
}

function clearFieldErrors() {
  $('tx-error').textContent = '';
  for (const p of document.querySelectorAll('#tx-form [data-field]')) p.textContent = '';
  for (const input of document.querySelectorAll('#tx-form [aria-invalid]')) input.removeAttribute('aria-invalid');
}

function showFieldErrors(fields) {
  const inputs = { amount: 'tx-amount', date: 'tx-date', categoryId: 'tx-category', note: 'tx-note' };
  for (const [field, message] of Object.entries(fields)) {
    const p = document.querySelector(`#tx-form [data-field="${field}"]`);
    if (p) p.textContent = message;
    if (inputs[field]) $(inputs[field]).setAttribute('aria-invalid', 'true');
  }
}

function resetTxForm() {
  state.editingId = null;
  clearFieldErrors();
  $('tx-form').reset();
  $('tx-date').value = today();
  $('form-title').textContent = 'Add transaction';
  $('tx-submit').textContent = 'Add';
  $('tx-cancel').hidden = true;
}

function startEdit(tx) {
  clearFieldErrors();
  state.editingId = tx.id;
  document.querySelector(`#tx-form input[name="type"][value="${tx.type}"]`).checked = true;
  $('tx-amount').value = tx.amount;
  $('tx-date').value = tx.date;
  $('tx-category').value = tx.categoryId;
  $('tx-note').value = tx.note;
  $('form-title').textContent = 'Edit transaction';
  $('tx-submit').textContent = 'Save changes';
  $('tx-cancel').hidden = false;
  $('tx-form').scrollIntoView({ behavior: 'smooth' });
}

async function deleteTransaction(tx) {
  if (!confirm(`Delete ${tx.type} of ${money(tx.amount)} on ${tx.date}?`)) return;
  await api('DELETE', `/transactions/${tx.id}`);
  if (state.editingId === tx.id) resetTxForm();
  await Promise.all([loadDashboard(), loadTransactions()]);
}

$('tx-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  clearFieldErrors();
  const checkedType = document.querySelector('#tx-form input[name="type"]:checked');
  const body = {
    type: checkedType ? checkedType.value : undefined,
    amount: $('tx-amount').value,
    date: $('tx-date').value,
    categoryId: $('tx-category').value,
    note: $('tx-note').value,
  };
  try {
    if (state.editingId) {
      await api('PUT', `/transactions/${state.editingId}`, body);
    } else {
      await api('POST', '/transactions', body);
    }
    resetTxForm();
    await Promise.all([loadDashboard(), loadTransactions()]);
  } catch (err) {
    $('tx-error').textContent = err.message;
    showFieldErrors(err.fields);
  }
});

$('tx-cancel').addEventListener('click', () => resetTxForm());

$('filter-form').addEventListener('submit', (event) => {
  event.preventDefault();
  loadTransactions();
});

$('filter-clear').addEventListener('click', () => {
  $('filter-form').reset();
  loadTransactions();
});

async function refreshAll() {
  await loadCategories();
  await Promise.all([loadDashboard(), loadTransactions()]);
}

// ---------- start ----------

async function start() {
  setAuthMode('login');
  if (!state.token) return showAuth();
  try {
    const { user } = await api('GET', '/auth/me');
    await showApp(user);
  } catch {
    showAuth();
  }
}

start();
