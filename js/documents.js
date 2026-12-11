import { db } from './db.js';
import { $, esc, fmt } from './utils.js';

const KINDS = [['invoice', 'Invoice'], ['photo', 'Photo'], ['video', 'Video'], ['other', 'Other']];
const bucket = () => db.storage.from('client-media');

export async function documentsTab(c, el) {
  const { data } = await db.from('documents').select('*').eq('client_id', c.id).order('created_at', { ascending: false });
  const rows = await Promise.all((data || []).map(async d => ({ ...d, url: (await bucket().createSignedUrl(d.file_path, 3600)).data?.signedUrl })));
  el.innerHTML = `<div class="card"><table><tr><th>Document</th><th>Type</th><th>Sent</th><th></th></tr>
    ${rows.map(d => `<tr><td><a href="${d.url}" target="_blank">${esc(d.title)}</a><div class="mute">${esc(d.note)}</div></td><td>${esc(d.kind)}</td><td>${fmt(d.created_at)}</td>
      <td><button class="d rm" data-id="${d.id}" data-path="${esc(d.file_path)}">Delete</button></td></tr>`).join('') || '<tr><td colspan="4" class="mute">Nothing sent yet.</td></tr>'}</table></div>
    <h2>Send a document</h2><div class="card"><div class="row"><label>Title<input id="dt" placeholder="Invoice, December"></label>
    <label>Type<select id="dk">${KINDS.map(k => `<option value="${k[0]}">${k[1]}</option>`).join('')}</select></label></div>
    <label>Note (optional)<input id="dn"></label><label>File<input type="file" id="df"></label>
    <button class="p" id="send">Send to ${esc(c.name)}</button> <span id="msg" class="mute"></span></div>`;
  el.querySelectorAll('.rm').forEach(b => b.onclick = async () => {
    if (!confirm('Delete this document?')) return;
    await bucket().remove([b.dataset.path]);
    await db.from('documents').delete().eq('id', b.dataset.id);
    documentsTab(c, el);
  });
  $('#send').onclick = async () => {
    const f = $('#df').files[0], msg = $('#msg');
    if (!f) { msg.textContent = 'Choose a file first.'; return; }
    if (f.size > 50 * 1024 * 1024) { msg.textContent = 'File is too large (maximum 50 MB).'; return; }
    msg.textContent = 'Uploading…';
    const path = `${c.id}/from-pt/${Date.now()}-${f.name.replace(/[^\w.-]/g, '_')}`;
    const up = await bucket().upload(path, f);
    if (up.error) { msg.textContent = 'Upload failed: ' + up.error.message; return; }
    const ins = await db.from('documents').insert({ client_id: c.id, title: $('#dt').value.trim() || f.name, kind: $('#dk').value, file_path: path, note: $('#dn').value });
    if (ins.error) { msg.textContent = 'Could not save: ' + ins.error.message; return; }
    documentsTab(c, el);
  };
}
