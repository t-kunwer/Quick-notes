const $ = (s) => document.querySelector(s);
const editor = $('#note-editor'), titleInput = $('#note-title'), bodyInput = $('#note-content');
const search = $('#search-input'), pinBtn = $('[data-action="toggle-pin"]');
const themeBtn = $('[data-action="toggle-theme"]');
const KEY = 'quicknotes';

const sample = (id, title, body, pinned = false) =>
  ({ id, title, body, pinned, updated: Date.now() - Number(id) * 86400000 });
const stored = localStorage.getItem(KEY);
let notes = stored ? JSON.parse(stored) : [
  sample('1', 'Project ideas', 'A habit tracker, a recipe box and a tiny budgeting tool.', true),
  sample('2', 'Meeting notes', 'Agree on the launch checklist and assign owners.'),
  sample('3', 'Reading list', 'Books and articles to get through this month.'),
];
let view = 'all', current = null;

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(notes));
    $('#save-status').textContent = 'Saved';
  } catch {
    $('#save-status').textContent = "Couldn't save";
  }
}

function card(note) {
  const li = document.createElement('li');
  li.innerHTML = `<article class="note-card">
    <header class="note-card-header">
      <h3 class="note-title"><button type="button" data-action="open-note"></button></h3>
      <span class="pin-indicator">📌 Pinned</span>
      <button type="button" class="icon-btn" data-action="note-options">⋯</button>
    </header>
    <p class="note-preview"></p>
    <footer>Edited <time></time></footer>
  </article>`;
  const title = note.title || 'Untitled note';
  const date = new Date(note.updated);
  li.firstChild.dataset.noteId = note.id;
  li.querySelector('[data-action="open-note"]').textContent = title;
  li.querySelector('.icon-btn').ariaLabel = `Open ${title}`;
  li.querySelector('.pin-indicator').hidden = !note.pinned;
  li.querySelector('.note-preview').textContent = note.body;
  li.querySelector('time').dateTime = date.toISOString();
  li.querySelector('time').textContent =
    date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  return li;
}

function render() {
  const query = search.value.trim().toLowerCase();
  const list = notes
    .filter((n) => view !== 'pinned' || n.pinned)
    .filter((n) => `${n.title} ${n.body}`.toLowerCase().includes(query))
    .sort((a, b) => (view === 'all' ? b.pinned - a.pinned : 0) || b.updated - a.updated);
  $('#notes-grid').replaceChildren(...list.map(card));
  $('#notes-count').textContent = `${list.length} ${list.length === 1 ? 'note' : 'notes'}`;
  $('#empty-state').hidden = notes.length > 0;
  $('.dashboard').hidden = notes.length === 0;
}

function showPin() {
  pinBtn.textContent = current.pinned ? 'Unpin' : 'Pin';
  pinBtn.ariaPressed = current.pinned;
}

// Throws away a new note that was never typed in
function discardEmpty() {
  if (current && !current.title && !current.body) {
    notes = notes.filter((n) => n !== current);
    save();
  }
}

function openNote(note) {
  discardEmpty();
  current = note;
  titleInput.value = note.title;
  bodyInput.value = note.body;
  $('#char-count').textContent = note.body.length;
  $('#save-status').textContent = 'Saved';
  showPin();
  editor.hidden = false;
  titleInput.focus();
  render();
}

function closeEditor() {
  discardEmpty();
  current = null;
  editor.hidden = true;
  render();
}

function newNote() {
  const note = { id: String(Date.now()), title: '', body: '', pinned: false, updated: Date.now() };
  notes.push(note);
  openNote(note);
}

function setTheme(light) {
  document.documentElement.classList.toggle('light', light);
  themeBtn.textContent = light ? 'Dark mode' : 'Light mode';
}

const actions = {
  'new-note': newNote,
  'close-editor': closeEditor,
  'toggle-pin': () => {
    current.pinned = !current.pinned;
    showPin();
    save();
    render();
  },
  'delete-note': () => {
    if (!confirm('Delete this note?')) return;
    notes = notes.filter((n) => n !== current);
    save();
    closeEditor();
  },
  'toggle-theme': () => {
    const light = !document.documentElement.classList.contains('light');
    setTheme(light);
    localStorage.setItem('quicknotes-theme', light ? 'light' : 'dark');
  },
  'open-settings': () => alert('Settings are coming soon.'),
};

document.addEventListener('click', (e) => {
  const button = e.target.closest('button');
  if (!button) return;
  const { action, view: nextView } = button.dataset;
  const id = button.closest('.note-card')?.dataset.noteId;
  if (id) return openNote(notes.find((n) => n.id === id));
  if (nextView) {
    view = nextView;
    document.querySelectorAll('[data-view]').forEach((b) => {
      b.classList.toggle('is-active', b === button);
      b.ariaCurrent = b === button ? 'page' : null;
    });
    $('#page-title').textContent = button.textContent;
    closeEditor();
  }
  actions[action]?.();
});

editor.addEventListener('input', () => {
  Object.assign(current, { title: titleInput.value, body: bodyInput.value, updated: Date.now() });
  $('#char-count').textContent = current.body.length;
  save();
  render();
});
search.addEventListener('input', render);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !editor.hidden) closeEditor();
});

themeBtn.removeAttribute('aria-pressed');
setTheme(localStorage.getItem('quicknotes-theme') === 'light');
render();