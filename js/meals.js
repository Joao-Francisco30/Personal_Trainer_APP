import { db } from './db.js';
import { $, esc, fmt } from './utils.js';
import { templatesView } from './templates.js';

export async function mealsTab(c, el) {
  const [{ data }, { data: tpl }] = await Promise.all([
    db.from('meal_plans').select('*').eq('client_id', c.id).order('created_at', { ascending: false }),
    db.from('meal_plans').select('id,title').eq('is_template', true).order('title')]);
  el.innerHTML = `<div class="card"><table><tr><th>Plan</th><th>Created</th></tr>
    ${(data || []).map(p => `<tr class="click" data-id="${p.id}"><td>${esc(p.title)}</td><td>${fmt(p.created_at)}</td></tr>`).join('') || '<tr><td colspan="2" class="mute">No meal plans yet. Create the first one below.</td></tr>'}</table></div>
    <h2>Assign from template</h2><div class="card">${tpl?.length ? `<label>Template<select id="tp">${tpl.map(t => `<option value="${t.id}">${esc(t.title)}</option>`).join('')}</select></label><button class="p" id="asg">Assign a copy to ${esc(c.name)}</button>` : '<span class="mute">No meal templates yet. Create one on the Templates page.</span>'}</div>
    <h2>New meal plan</h2><div class="card"><label>Title<input id="pt" placeholder="Cutting diet, 2000 kcal"></label><button class="p" id="add">Create plan</button></div>`;
  el.querySelectorAll('tr.click').forEach(r => r.onclick = () => mealEditor(c, el, r.dataset.id));
  if ($('#asg')) $('#asg').onclick = async () => {
    const { data: nid, error } = await db.rpc('copy_meal_plan', { p_source: $('#tp').value, p_client: c.id, p_template: false });
    error ? alert('Could not assign: ' + error.message) : mealEditor(c, el, nid);
  };
  $('#add').onclick = async () => {
    const t = $('#pt').value.trim(); if (!t) return;
    const { data: p } = await db.from('meal_plans').insert({ client_id: c.id, title: t }).select().single();
    mealEditor(c, el, p.id);
  };
}

export async function mealEditor(c, el, planId) {
  const [{ data: plan }, { data: meals }] = await Promise.all([
    db.from('meal_plans').select('*').eq('id', planId).single(),
    db.from('meals').select('*, meal_items(*)').eq('plan_id', planId).order('position')]);
  const again = () => mealEditor(c, el, planId);
  const num = v => v === '' ? null : +v;
  const mac = m => [m.calories != null && m.calories + ' kcal', m.protein_g != null && m.protein_g + 'g protein', m.carbs_g != null && m.carbs_g + 'g carbs', m.fat_g != null && m.fat_g + 'g fat'].filter(Boolean).join(' · ');
  const tot = ['calories', 'protein_g', 'carbs_g', 'fat_g'].reduce((o, k) => (o[k] = (meals || []).reduce((a, m) => a + (m[k] || 0), 0) || null, o), {});
  el.innerHTML = `<button class="s" id="pb">Back</button> ${plan.is_template ? '' : '<button class="s" id="st">Save as template</button>'} <button class="d" id="pd">Delete plan</button>
    <h2>${plan.is_template ? 'Template: ' : ''}${esc(plan.title)}</h2>${mac(tot) ? `<p class="mute">Plan total: ${mac(tot)}</p>` : ''}
    ${(meals || []).map(m => { const its = (m.meal_items || []).sort((a, b) => a.position - b.position); return `<div class="card" data-meal="${m.id}">
      <b>${esc(m.name)}</b> <span class="mute">${esc(m.time_of_day)} ${mac(m)}</span> <button class="s dupm">Duplicate</button> <button class="d dm">Delete meal</button>
      <table><tr><th>Food</th><th>Quantity</th><th>Notes</th><th></th></tr>
      ${its.map(i => `<tr><td>${esc(i.food)}</td><td>${esc(i.quantity)}</td><td>${esc(i.notes)}</td><td><button class="d dfi" data-i="${i.id}">Remove</button></td></tr>`).join('')}</table>
      <div class="row" style="margin-top:12px"><label>Food<input class="f1"></label><label>Quantity<input class="q1" placeholder="150 g"></label><label>Notes<input class="n1"></label></div>
      <button class="p af" data-n="${its.length}">Add food</button></div>`; }).join('') || '<p class="mute">No meals yet. Add the first one below, for example Breakfast.</p>'}
    <h2>Add meal</h2><div class="card"><div class="row"><label>Name<input id="mn" placeholder="Breakfast"></label><label>Time<input id="mt" placeholder="08:00"></label><label>Calories<input id="mk" type="number"></label><label>Protein (g)<input id="mp" type="number"></label><label>Carbs (g)<input id="mc" type="number"></label><label>Fat (g)<input id="mf" type="number"></label></div>
    <button class="p" id="am">Add meal</button></div>`;
  const back = () => c ? mealsTab(c, el) : templatesView('meal');
  $('#pb').onclick = back;
  $('#pd').onclick = async () => { if (confirm('Delete this whole plan?')) { await db.from('meal_plans').delete().eq('id', planId); back(); } };
  if ($('#st')) $('#st').onclick = async () => {
    const t = prompt('Template name:', plan.title); if (!t) return;
    const { error } = await db.rpc('copy_meal_plan', { p_source: planId, p_client: null, p_template: true, p_title: t });
    alert(error ? 'Could not save: ' + error.message : 'Saved. Find it on the Templates page.');
  };
  $('#am').onclick = async () => {
    const n = $('#mn').value.trim(); if (!n) return;
    await db.from('meals').insert({ plan_id: planId, name: n, time_of_day: $('#mt').value, calories: num($('#mk').value), protein_g: num($('#mp').value), carbs_g: num($('#mc').value), fat_g: num($('#mf').value), position: meals.length });
    again();
  };
  el.querySelectorAll('.dupm').forEach(b => b.onclick = async () => {
    const { meal_items, id, ...m } = meals.find(x => x.id === b.closest('.card').dataset.meal);
    const { data: nm } = await db.from('meals').insert({ ...m, name: m.name + ' (copy)', position: meals.length }).select().single();
    const items = (meal_items || []).map(({ id, meal_id, ...r }) => ({ ...r, meal_id: nm.id }));
    if (items.length) await db.from('meal_items').insert(items);
    again();
  });
  el.querySelectorAll('.dm').forEach(b => b.onclick = async () => { if (confirm('Delete this meal?')) { await db.from('meals').delete().eq('id', b.closest('.card').dataset.meal); again(); } });
  el.querySelectorAll('.dfi').forEach(b => b.onclick = async () => { await db.from('meal_items').delete().eq('id', b.dataset.i); again(); });
  el.querySelectorAll('.af').forEach(b => b.onclick = async () => {
    const k = b.closest('.card'), q = x => k.querySelector(x).value; if (!q('.f1').trim()) return;
    await db.from('meal_items').insert({ meal_id: k.dataset.meal, food: q('.f1'), quantity: q('.q1'), notes: q('.n1'), position: +b.dataset.n });
    again();
  });
}
