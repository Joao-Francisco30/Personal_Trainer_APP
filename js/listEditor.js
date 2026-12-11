import { db } from './db.js';
import { $, esc } from './utils.js';

export async function listEditor(table, title, fields, order = 'position') {
  const m = $('#main'); m.innerHTML = `<h1>${title}</h1><p class="mute">Loading…</p>`;
  const { data } = await db.from(table).select('*').order(order);
  const input = (f, v = '') => `<label>${f[1]}${f[2] === 'area' ? `<textarea rows="3" data-f="${f[0]}">${esc(v)}</textarea>` : `<input data-f="${f[0]}" value="${esc(v)}">`}</label>`;
  m.innerHTML = `<h1>${title}</h1>
    ${(data || []).map(r => `<div class="card" data-id="${r.id}">${fields.map(f => input(f, r[f[0]])).join('')}<button class="p sv">Save changes</button> <button class="d rm">Delete</button></div>`).join('') || '<p class="mute">Nothing here yet. Add the first entry below.</p>'}
    <h2>Add new</h2><div class="card" id="new">${fields.map(f => input(f)).join('')}<button class="p" id="add">Add</button></div>`;
  const read = el => Object.fromEntries([...el.querySelectorAll('[data-f]')].map(i => [i.dataset.f, i.value]));
  m.querySelectorAll('.sv').forEach(b => b.onclick = async () => { const c = b.closest('.card'); await db.from(table).update(read(c)).eq('id', c.dataset.id); b.textContent = 'Saved'; });
  m.querySelectorAll('.rm').forEach(b => b.onclick = async () => { if (confirm('Delete this entry?')) { await db.from(table).delete().eq('id', b.closest('.card').dataset.id); listEditor(table, title, fields, order); } });
  $('#add').onclick = async () => { const r = read($('#new')); if (!r[fields[0][0]].trim()) return; if (order === 'position') r.position = data?.length || 0; await db.from(table).insert(r); listEditor(table, title, fields, order); };
}
