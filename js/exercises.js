import { db } from './db.js';
import { $, esc } from './utils.js';

const F = [['name', 'Name'], ['muscle_group', 'Muscle group'], ['video_url', 'Demo video URL (optional)'], ['notes', 'Technique notes', 'area']];
const field = (f, v = '') => `<label>${f[1]}${f[2] === 'area' ? `<textarea rows="3" data-f="${f[0]}">${esc(v)}</textarea>` : `<input data-f="${f[0]}" value="${esc(v)}">`}</label>`;
const read = el => Object.fromEntries([...el.querySelectorAll('[data-f]')].map(i => [i.dataset.f, i.value]));

export async function exercisesView() {
  const m = $('#main');
  const { data } = await db.from('exercises').select('*').order('name');
  m.innerHTML = `<h1>Exercise library</h1><input id="q" placeholder="Search exercises…" style="margin-bottom:12px">
    <div class="card"><table><tr><th>Name</th><th>Muscle group</th></tr>
    ${(data || []).map(e => `<tr class="click" data-id="${e.id}"><td>${esc(e.name)}</td><td>${esc(e.muscle_group)}</td></tr>`).join('') || '<tr><td colspan="2" class="mute">No exercises yet.</td></tr>'}</table></div>
    <h2>Add exercise</h2><div class="card" id="new">${F.map(f => field(f)).join('')}<button class="p" id="add">Add exercise</button></div>`;
  $('#q').oninput = e => m.querySelectorAll('tr.click').forEach(r => r.hidden = !r.textContent.toLowerCase().includes(e.target.value.toLowerCase()));
  m.querySelectorAll('tr.click').forEach(r => r.onclick = () => exerciseEditor(data.find(e => e.id === r.dataset.id)));
  $('#add').onclick = async () => {
    const r = read($('#new')); if (!r.name.trim()) return;
    await db.from('exercises').insert(r); exercisesView();
  };
}

function exerciseEditor(e) {
  const m = $('#main');
  m.innerHTML = `<button class="s" id="back">Back</button> <button class="d" id="del">Delete exercise</button>
    <h1 style="margin-top:14px">${esc(e.name)}</h1><div class="card" id="ed">${F.map(f => field(f, e[f[0]])).join('')}<button class="p" id="save">Save changes</button></div>`;
  $('#back').onclick = exercisesView;
  $('#save').onclick = async () => {
    const { error } = await db.from('exercises').update(read($('#ed'))).eq('id', e.id);
    if (!error) exercisesView();
  };
  $('#del').onclick = async () => {
    if (!confirm('Delete this exercise?')) return;
    const { error } = await db.from('exercises').delete().eq('id', e.id);
    error ? alert("This exercise is used in a workout plan, so it can't be deleted. Remove it from the plans first.") : exercisesView();
  };
}
