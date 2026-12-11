import { db } from './db.js';
import { $, esc, fmt, state } from './utils.js';
import { render } from './main.js';
import { mealsTab } from './meals.js';
import { measTab } from './measurements.js';
import { uploadsTab } from './uploads.js';
import { documentsTab } from './documents.js';
import { workoutsTab } from './workouts.js';

export async function clientsView() {
  const m = $('#main'); m.innerHTML = '<h1>Clients</h1><p class="mute">Loading…</p>';
  const [{ data: cl }, { data: un }] = await Promise.all([
    db.from('clients').select('*').order('name'),
    db.from('media_uploads').select('client_id').eq('seen_by_pt', false)]);
  const unseen = {}; (un || []).forEach(u => unseen[u.client_id] = (unseen[u.client_id] || 0) + 1);
  m.innerHTML = `<h1>Clients</h1><input id="q" placeholder="Search clients…" style="margin-bottom:12px"><div class="card"><table><tr><th>Name</th><th>Goal</th><th>Started</th><th></th></tr>
    ${(cl || []).map(c => `<tr class="click" data-id="${c.id}"><td>${esc(c.name)}${c.active ? '' : ' <span class="mute">(archived)</span>'}${unseen[c.id] ? `<span class="dot">${unseen[c.id]} new</span>` : ''}</td><td>${esc(c.goal)}</td><td>${fmt(c.start_date)}</td><td></td></tr>`).join('') || '<tr><td colspan="4" class="mute">No clients yet. Add your first one below.</td></tr>'}
    </table></div>
    <h2>Add client</h2><div class="card"><div class="row"><label>Name<input id="n"></label><label>Email<input id="e"></label><label>Phone<input id="ph"></label></div>
    <label>Goal<input id="g"></label><button class="p" id="add">Add client</button></div>`;
  m.querySelectorAll('tr.click').forEach(r => r.onclick = () => { state.client = (cl || []).find(c => c.id === r.dataset.id); state.tab = 'overview'; render(); });
  $('#q').oninput = e => m.querySelectorAll('tr.click').forEach(r => r.hidden = !r.textContent.toLowerCase().includes(e.target.value.toLowerCase()));
  $('#add').onclick = async () => {
    if (!$('#n').value.trim()) return;
    await db.from('clients').insert({ name: $('#n').value, email: $('#e').value, phone: $('#ph').value, goal: $('#g').value });
    clientsView();
  };
}

export function clientView() {
  const c = state.client, m = $('#main');
  const tabs = [['overview', 'Overview'], ['workouts', 'Workouts'], ['meals', 'Meals'], ['measurements', 'Measurements'], ['documents', 'Documents'], ['uploads', 'Client uploads']];
  m.innerHTML = `<button class="s" id="back">Back to clients</button><h1 style="margin-top:14px">${esc(c.name)}</h1>
    <div class="tabs">${tabs.map(([k, l]) => `<button data-t="${k}" class="${state.tab === k ? 'on' : ''}">${l}</button>`).join('')}</div><div id="tab"></div>`;
  $('#back').onclick = () => { state.client = null; render(); };
  m.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { state.tab = b.dataset.t; clientView(); });
  ({ overview: overviewTab, workouts: workoutsTab, meals: mealsTab, measurements: measTab, uploads: uploadsTab, documents: documentsTab })[state.tab](c, $('#tab'));
}

export function overviewTab(c, el) {
  el.innerHTML = `<div class="card"><div class="row"><label>Name<input id="n" value="${esc(c.name)}"></label><label>Email<input id="e" value="${esc(c.email)}"></label><label>Phone<input id="ph" value="${esc(c.phone)}"></label></div>
    <label>Goal<input id="g" value="${esc(c.goal)}"></label><label>Private notes<textarea id="no" rows="4">${esc(c.notes)}</textarea></label>
    <label><input type="checkbox" id="ac" style="width:auto" ${c.active ? 'checked' : ''}> Active client</label>
    <button class="p" id="save">Save changes</button> <span id="ok" class="mute"></span></div>`;
  $('#save').onclick = async () => {
    const u = { name: $('#n').value, email: $('#e').value, phone: $('#ph').value, goal: $('#g').value, notes: $('#no').value, active: $('#ac').checked };
    const { error } = await db.from('clients').update(u).eq('id', c.id);
    if (!error) Object.assign(c, u);
    $('#ok').textContent = error ? 'Could not save.' : 'Saved.';
  };
}
