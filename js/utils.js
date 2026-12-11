export const $ = s => document.querySelector(s);
export const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export const fmt = d => d ? new Date(d).toLocaleDateString() : '';
export const state = { view: 'clients', client: null, tab: 'overview' };
