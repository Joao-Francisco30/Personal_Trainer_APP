import { db } from './db.js';
import { $, esc, fmt } from './utils.js';

export async function uploadsTab(c, el) {
  const { data } = await db.from('media_uploads').select('*').eq('client_id', c.id).order('created_at', { ascending: false });
  if (!data?.length) { el.innerHTML = '<p class="mute">No photos or videos yet. Uploads from this client will appear here.</p>'; return; }
  const items = await Promise.all(data.map(async u => ({ ...u, url: (await db.storage.from('client-media').createSignedUrl(u.file_path, 3600)).data?.signedUrl })));
  el.innerHTML = `<div class="grid">${items.map(u => `<div class="card">${u.kind === 'video' ? `<video src="${u.url}" controls></video>` : `<a href="${u.url}" target="_blank"><img src="${u.url}" alt=""></a>`}
    <div class="mute">${fmt(u.created_at)}${u.seen_by_pt ? '' : ' · new'}</div><div>${esc(u.note)}</div></div>`).join('')}</div>`;
  await db.from('media_uploads').update({ seen_by_pt: true }).eq('client_id', c.id).eq('seen_by_pt', false);
}
