export const $ = s => document.querySelector(s);
export const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export const fmt = d => d ? new Date(d).toLocaleDateString() : '';
export const state = { view: 'clients', client: null, tab: 'overview' };

export function toast(msg, bad) {
  let t = document.querySelector('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
  t.textContent = msg; t.className = bad ? 'bad' : ''; t.style.opacity = 1;
  clearTimeout(toast.timer); toast.timer = setTimeout(() => { t.style.opacity = 0; }, bad ? 5000 : 1500);
}
