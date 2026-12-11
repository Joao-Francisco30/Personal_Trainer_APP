import { db } from './db.js';
import { $, esc, state } from './utils.js';
import { clientView, clientsView } from './clients.js';
import { listEditor } from './listEditor.js';
import { exercisesView } from './exercises.js';
import { templatesView } from './templates.js';

const root = $('#root');

async function init() {
  const { data: { session } } = await db.auth.getSession();
  session ? shell() : loginView();
}

function loginView(msg = '') {
  root.innerHTML = `<div class="login"><h1>PT Dashboard</h1><div class="card">
    <label>Email<input id="em" type="email" autocomplete="username"></label>
    <label>Password<input id="pw" type="password" autocomplete="current-password"></label>
    <p class="err">${esc(msg)}</p><button class="p" id="go">Sign in</button></div></div>`;
  $('#go').onclick = async () => {
    const { error } = await db.auth.signInWithPassword({ email: $('#em').value, password: $('#pw').value });
    error ? loginView('Sign-in failed. Check your email and password.') : shell();
  };
}

function shell() {
  root.innerHTML = `<div class="app"><nav><b>PT Dashboard</b>
    <button data-v="clients">Clients</button><button data-v="wtemplates">Workout templates</button><button data-v="mtemplates">Meal templates</button><button data-v="exercises">Exercises</button><button data-v="faq">FAQ</button><button data-v="videos">Video links</button>
    <button class="out" id="out">Sign out</button></nav><main id="main"></main></div>`;
  document.querySelectorAll('nav [data-v]').forEach(b => b.onclick = () => { state.view = b.dataset.v; state.client = null; render(); });
  $('#out').onclick = async () => { await db.auth.signOut(); loginView(); };
  route(true);
}

export function render() {
  const h = '#' + state.view + (state.client ? '/' + state.client.id : '');
  if (location.hash !== h) location.hash = h;
  document.querySelectorAll('nav [data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === state.view));
  if (state.view === 'clients') return state.client ? clientView() : clientsView();
  if (state.view === 'wtemplates') return templatesView('workout');
  if (state.view === 'mtemplates') return templatesView('meal');
  if (state.view === 'exercises') return exercisesView();
  if (state.view === 'faq') return listEditor('faq', 'FAQ', [['question', 'Question'], ['answer', 'Answer', 'area']]);
  if (state.view === 'videos') return listEditor('video_links', 'Video links', [['title', 'Title'], ['url', 'YouTube URL'], ['description', 'Why it is useful', 'area']]);
}

// Browser back/forward and bookmarks: the address (#view or #clients/<id>) mirrors the current page
async function route(force) {
  const [v0, id = ''] = location.hash.slice(1).split('/');
  const v = v0 || 'clients';
  if (!force && v === state.view && id === (state.client?.id || '')) return;
  state.view = v; state.client = null; state.tab = 'overview';
  if (id) state.client = (await db.from('clients').select('*').eq('id', id).single()).data;
  render();
}
window.addEventListener('hashchange', () => route());

init();
