const ENDPOINT = '/books';
let shelf = [];
let snackTimer;

function notify(text, kind = 'note') {
  const el = document.getElementById('snack');
  el.textContent = text;
  el.className = `snack ${kind}`;
  el.classList.remove('hidden');
  clearTimeout(snackTimer);
  snackTimer = setTimeout(() => el.classList.add('hidden'), 3400);
}

function toggleView(which) {
  ['spinner-wrap', 'vacant-wrap', 'grid-wrap'].forEach(id => {
    document.getElementById(id).classList.add('hidden');
  });
  document.getElementById(which).classList.remove('hidden');
}

async function loadShelf() {
  toggleView('spinner-wrap');
  try {
    const r = await fetch(ENDPOINT);
    if (!r.ok) throw new Error(r.status);
    shelf = await r.json();
    drawTable(shelf);
    refreshCounters(shelf);
  } catch {
    toggleView('vacant-wrap');
    notify('Could not connect to server.', 'fail');
  }
}

function refreshCounters(data) {
  document.getElementById('num-all').textContent = data.length;
  document.getElementById('num-avail').textContent = data.filter(v => v.availability === 'available').length;
  document.getElementById('num-borrow').textContent = data.filter(v => v.availability === 'borrowed').length;
}

function drawTable(rows) {
  const tbody = document.getElementById('shelf-body');
  tbody.innerHTML = '';
  if (!rows.length) { toggleView('vacant-wrap'); return; }
  toggleView('grid-wrap');
  rows.forEach(v => tbody.insertAdjacentHTML('beforeend', buildRow(v)));
}

function buildRow(v) {
  const pill = v.availability === 'available'
    ? `<span class="pill pill-avail">● Available</span>`
    : `<span class="pill pill-borrow">● Borrowed</span>`;

  const catCell = v.category ? safeText(v.category) : `<span style="color:var(--c-dim)">—</span>`;
  const opposite = v.availability === 'available' ? 'borrowed' : 'available';
  const dateStr = v.created_on ? new Date(v.created_on).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' }) : '—';
  const escaped = safeAttr(v.name);

  return `<tr id="row-${v.vid}">
    <td class="td-id">${v.vid}</td>
    <td class="td-title">${safeText(v.name)}</td>
    <td class="td-writer">${safeText(v.writer)}</td>
    <td class="td-cat">${catCell}</td>
    <td>${pill}</td>
    <td class="td-date">${dateStr}</td>
    <td class="row-actions">
      <button class="icon-btn toggle" title="Toggle to ${opposite}" onclick="flipStatus(${v.vid},'${v.availability}')">⇄</button>
      <button class="icon-btn edit" title="Edit" onclick="showDialog(${v.vid})">✎</button>
      <button class="icon-btn del" title="Delete" onclick="dropEntry(${v.vid},'${escaped}')">✕</button>
    </td>
  </tr>`;
}

document.getElementById('entry-form').addEventListener('submit', async e => {
  e.preventDefault();
  const btn = document.getElementById('submit-btn');
  btn.disabled = true;
  btn.textContent = 'Adding…';

  const body = {
    name: document.getElementById('inp-name').value.trim(),
    writer: document.getElementById('inp-writer').value.trim(),
    category: document.getElementById('inp-cat').value.trim() || null,
    availability: document.getElementById('inp-state').value,
  };

  try {
    const r = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!r.ok) throw new Error((await r.json()).detail || r.status);
    e.target.reset();
    notify(`"${body.name}" added to shelf.`, 'ok');
    loadShelf();
  } catch (err) {
    notify(String(err), 'fail');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Add to Shelf';
  }
});

async function flipStatus(vid, current) {
  const next = current === 'available' ? 'borrowed' : 'available';
  try {
    const r = await fetch(`${ENDPOINT}/${vid}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ availability: next }),
    });
    if (!r.ok) throw new Error(r.status);
    notify(`Status set to "${next}".`, 'note');
    loadShelf();
  } catch (err) {
    notify(String(err), 'fail');
  }
}

async function dropEntry(vid, name) {
  if (!confirm(`Remove "${name}" from the shelf?`)) return;
  try {
    const r = await fetch(`${ENDPOINT}/${vid}`, { method: 'DELETE' });
    if (!r.ok) throw new Error(r.status);
    notify(`"${name}" removed.`, 'ok');
    loadShelf();
  } catch (err) {
    notify(String(err), 'fail');
  }
}

function showDialog(vid) {
  const v = shelf.find(x => x.vid === vid);
  if (!v) return;
  document.getElementById('edit-vid').value = v.vid;
  document.getElementById('edit-name').value = v.name;
  document.getElementById('edit-writer').value = v.writer;
  document.getElementById('edit-cat').value = v.category || '';
  document.getElementById('edit-state').value = v.availability;
  document.getElementById('overlay').classList.remove('hidden');
}

function hideDialog() {
  document.getElementById('overlay').classList.add('hidden');
}

document.getElementById('overlay').addEventListener('click', e => {
  if (e.target === document.getElementById('overlay')) hideDialog();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') hideDialog(); });

document.getElementById('edit-form').addEventListener('submit', async e => {
  e.preventDefault();
  const btn = document.getElementById('save-btn');
  btn.disabled = true;
  btn.textContent = 'Saving…';

  const vid = Number(document.getElementById('edit-vid').value);
  const body = {
    name: document.getElementById('edit-name').value.trim(),
    writer: document.getElementById('edit-writer').value.trim(),
    category: document.getElementById('edit-cat').value.trim() || null,
    availability: document.getElementById('edit-state').value,
  };

  try {
    const r = await fetch(`${ENDPOINT}/${vid}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!r.ok) throw new Error((await r.json()).detail || r.status);
    hideDialog();
    notify(`"${body.name}" updated.`, 'ok');
    loadShelf();
  } catch (err) {
    notify(String(err), 'fail');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Save';
  }
});

function applyFilters() {
  const q = document.getElementById('qsearch').value.toLowerCase().trim();
  const st = document.getElementById('qstate').value;
  const result = shelf.filter(v => {
    const textMatch = !q || [v.name, v.writer, v.category || ''].some(s => s.toLowerCase().includes(q));
    const stateMatch = !st || v.availability === st;
    return textMatch && stateMatch;
  });
  drawTable(result);
}

function safeText(str) {
  const d = document.createElement('div');
  d.appendChild(document.createTextNode(str));
  return d.innerHTML;
}

function safeAttr(str) {
  return str.replace(/'/g, "\\'").replace(/"/g, '&quot;');
}

loadShelf();
