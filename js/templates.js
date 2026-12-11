import { db } from './db.js';
import { $, esc, fmt } from './utils.js';
import { mealEditor } from './meals.js';
import { planEditor } from './workouts.js';

const KINDS = {
  workout: { table: 'workout_plans', title: 'Workout templates', editor: planEditor, ph: 'Full body, 3 days' },
  meal: { table: 'meal_plans', title: 'Meal templates', editor: mealEditor, ph: 'Maintenance, 2500 kcal' },
};

export async function templatesView(kind) {
  const k = KINDS[kind], m = $('#main');
  const { data } = await db.from(k.table).select('*').eq('is_template', true).order('title');
  m.innerHTML = `<h1>${k.title}</h1><p class="mute">Build a template once, then assign a copy to any client from their page. Changes to a client's copy never affect the template.</p>
    <div class="card"><table><tr><th>Name</th><th>Created</th></tr>
    ${(data || []).map(p => `<tr class="click" data-id="${p.id}"><td>${esc(p.title)}</td><td>${fmt(p.created_at)}</td></tr>`).join('') || '<tr><td colspan="2" class="mute">No templates yet.</td></tr>'}</table></div>
    <div class="card"><label>New template<input id="tt" placeholder="${k.ph}"></label><button class="p" id="add">Create template</button></div>`;
  m.querySelectorAll('tr.click').forEach(r => r.onclick = () => k.editor(null, m, r.dataset.id));
  $('#add').onclick = async () => {
    const t = $('#tt').value.trim(); if (!t) return;
    const { data: p } = await db.from(k.table).insert({ title: t, is_template: true }).select().single();
    k.editor(null, m, p.id);
  };
}
