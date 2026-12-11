import { db } from './db.js';
import { $, esc, fmt } from './utils.js';
import { templatesView } from './templates.js';

export async function workoutsTab(c, el) {
  const [{ data }, { data: tpl }] = await Promise.all([
    db.from('workout_plans').select('*').eq('client_id', c.id).order('created_at', { ascending: false }),
    db.from('workout_plans').select('id,title').eq('is_template', true).order('title')]);
  el.innerHTML = `<div class="card"><table><tr><th>Plan</th><th>Created</th></tr>
    ${(data || []).map(p => `<tr class="click" data-id="${p.id}"><td>${esc(p.title)}</td><td>${fmt(p.created_at)}</td></tr>`).join('') || '<tr><td colspan="2" class="mute">No workout plans yet. Create the first one below.</td></tr>'}</table></div>
    <h2>Assign from template</h2><div class="card">${tpl?.length ? `<label>Template<select id="tp">${tpl.map(t => `<option value="${t.id}">${esc(t.title)}</option>`).join('')}</select></label><button class="p" id="asg">Assign a copy to ${esc(c.name)}</button>` : '<span class="mute">No templates yet. Create one on the Templates page.</span>'}</div>
    <h2>New workout plan</h2><div class="card"><label>Title<input id="pt" placeholder="Strength block, weeks 1-4"></label><button class="p" id="add">Create plan</button></div>`;
  el.querySelectorAll('tr.click').forEach(r => r.onclick = () => planEditor(c, el, r.dataset.id));
  if ($('#asg')) $('#asg').onclick = async () => {
    const { data: nid, error } = await db.rpc('copy_workout_plan', { p_source: $('#tp').value, p_client: c.id, p_template: false });
    error ? alert('Could not assign: ' + error.message) : planEditor(c, el, nid);
  };
  $('#add').onclick = async () => {
    const t = $('#pt').value.trim(); if (!t) return;
    const { data: p } = await db.from('workout_plans').insert({ client_id: c.id, title: t }).select().single();
    planEditor(c, el, p.id);
  };
}

export async function planEditor(c, el, planId) {
  const [{ data: plan }, { data: days }, { data: ex }] = await Promise.all([
    db.from('workout_plans').select('*').eq('id', planId).single(),
    db.from('workout_days').select('*, workout_items(*)').eq('plan_id', planId).order('position'),
    db.from('exercises').select('id,name').order('name')]);
  const exName = Object.fromEntries((ex || []).map(e => [e.id, e.name]));
  const opts = (ex || []).map(e => `<option value="${e.id}">${esc(e.name)}</option>`).join('');
  const again = () => planEditor(c, el, planId);
  el.innerHTML = `<button class="s" id="pb">Back</button> ${plan.is_template ? '' : '<button class="s" id="st">Save as template</button>'} <button class="d" id="pd">Delete plan</button>
    <h2>${plan.is_template ? 'Template: ' : ''}${esc(plan.title)}</h2>${ex?.length ? '' : '<p class="err">Add exercises in the Exercises page first, then come back.</p>'}
    ${(days || []).map(d => { const its = (d.workout_items || []).sort((a, b) => a.position - b.position); return `<div class="card" data-day="${d.id}">
      <b>${esc(d.name)}</b> <button class="s dup">Duplicate day</button> <button class="d dd">Delete day</button>
      <table><tr><th>Exercise</th><th>Sets</th><th>Reps</th><th>Rest (s)</th><th>Notes</th><th></th></tr>
      ${its.map(i => `<tr><td>${esc(exName[i.exercise_id])}</td><td>${i.sets ?? ''}</td><td>${esc(i.reps)}</td><td>${i.rest_seconds ?? ''}</td><td>${esc(i.notes)}</td><td><button class="d di" data-i="${i.id}">Remove</button></td></tr>`).join('')}</table>
      <div class="row" style="margin-top:12px"><label>Exercise<select class="x">${opts}</select></label><label>Sets<input class="s1" type="number"></label><label>Reps<input class="r1" placeholder="8-12"></label><label>Rest (s)<input class="t1" type="number"></label><label>Notes<input class="n1"></label></div>
      <button class="p ai" data-n="${its.length}">Add exercise</button></div>`; }).join('') || '<p class="mute">No days yet. Add the first one below, for example Day A.</p>'}
    <div class="card"><label>New day name<input id="dn" placeholder="Day A: upper body"></label><button class="p" id="ad">Add day</button></div>`;
  const back = () => c ? workoutsTab(c, el) : templatesView('workout');
  $('#pb').onclick = back;
  $('#pd').onclick = async () => { if (confirm('Delete this whole plan?')) { await db.from('workout_plans').delete().eq('id', planId); back(); } };
  if ($('#st')) $('#st').onclick = async () => {
    const t = prompt('Template name:', plan.title); if (!t) return;
    const { error } = await db.rpc('copy_workout_plan', { p_source: planId, p_client: null, p_template: true, p_title: t });
    alert(error ? 'Could not save: ' + error.message : 'Saved. Find it on the Templates page.');
  };
  $('#ad').onclick = async () => { const n = $('#dn').value.trim(); if (!n) return; await db.from('workout_days').insert({ plan_id: planId, name: n, position: days.length }); again(); };
  el.querySelectorAll('.dd').forEach(b => b.onclick = async () => { if (confirm('Delete this day?')) { await db.from('workout_days').delete().eq('id', b.closest('.card').dataset.day); again(); } });
  el.querySelectorAll('.dup').forEach(b => b.onclick = async () => {
    const d = days.find(x => x.id === b.closest('.card').dataset.day);
    const { data: nd } = await db.from('workout_days').insert({ plan_id: planId, name: d.name + ' (copy)', position: days.length }).select().single();
    const items = (d.workout_items || []).map(({ id, day_id, ...r }) => ({ ...r, day_id: nd.id }));
    if (items.length) await db.from('workout_items').insert(items);
    again();
  });
  el.querySelectorAll('.di').forEach(b => b.onclick = async () => { await db.from('workout_items').delete().eq('id', b.dataset.i); again(); });
  el.querySelectorAll('.ai').forEach(b => b.onclick = async () => {
    const k = b.closest('.card'), q = s => k.querySelector(s).value; if (!q('.x')) return;
    await db.from('workout_items').insert({ day_id: k.dataset.day, exercise_id: q('.x'), sets: q('.s1') || null, reps: q('.r1'), rest_seconds: q('.t1') || null, notes: q('.n1'), position: +b.dataset.n });
    again();
  });
}
