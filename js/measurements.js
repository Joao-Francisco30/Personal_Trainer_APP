import { db } from './db.js';
import { $, fmt } from './utils.js';

export const MF = [['weight_kg', 'Weight (kg)'], ['waist_cm', 'Waist'], ['hips_cm', 'Hips'], ['chest_cm', 'Chest'], ['arm_cm', 'Arm'], ['thigh_cm', 'Thigh']];

export async function measTab(c, el) {
  const { data } = await db.from('measurements').select('*').eq('client_id', c.id).order('measured_on', { ascending: false });
  el.innerHTML = `<div class="card" style="overflow-x:auto"><table><tr><th>Date</th>${MF.map(f => `<th>${f[1]}</th>`).join('')}</tr>
    ${(data || []).map(r => `<tr><td>${fmt(r.measured_on)}</td>${MF.map(f => `<td>${r[f[0]] ?? ''}</td>`).join('')}</tr>`).join('') || '<tr><td colspan="7" class="mute">No measurements yet. The client will add them from the phone app, or you can add one below.</td></tr>'}</table></div>
    <h2>Add measurement</h2><div class="card"><div class="row"><label>Date<input type="date" id="d" value="${new Date().toISOString().slice(0, 10)}"></label>
    ${MF.map(f => `<label>${f[1]}<input type="number" step="0.1" id="m_${f[0]}"></label>`).join('')}</div><button class="p" id="add">Add measurement</button></div>`;
  $('#add').onclick = async () => {
    const row = { client_id: c.id, measured_on: $('#d').value };
    MF.forEach(f => { const v = $('#m_' + f[0]).value; if (v) row[f[0]] = +v; });
    await db.from('measurements').insert(row); measTab(c, el);
  };
}
