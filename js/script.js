const { getNotes, formatDate } = NoteStore;

function noteRow(note) {
  return `
    <a class="page-row" href="note.html?id=${encodeURIComponent(note.id)}" data-search="${[note.title, note.category, ...note.tags, note.summary, ...note.blocks.map((block) => block.text || '')].join(' ').replaceAll('"', '&quot;')}">
      <span class="page-icon ${note.color}">${note.icon}</span>
      <span class="page-row-main"><b>${note.title}</b><small>${note.summary || '概要はまだありません'}</small></span>
      <span class="page-date">${formatDate(note.updatedAt)}</span><span class="row-arrow">›</span>
    </a>`;
}

function renderHome() {
  const notes = getNotes().sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  document.querySelector('#page-list').innerHTML = notes.map(noteRow).join('');
  document.querySelector('#sidebar-pages').innerHTML = notes.slice(0, 7).map((note) => `<a class="nav-page" href="note.html?id=${encodeURIComponent(note.id)}"><span>${note.icon}</span>${note.title}</a>`).join('');
  document.querySelector('#note-count').textContent = `${notes.length} ページ`;
  return notes;
}

const notes = renderHome();
const sidebar = document.querySelector('#sidebar');
const toggle = document.querySelector('#sidebar-toggle');
const dialog = document.querySelector('#search-dialog');
const searchInput = document.querySelector('#search-input');
const results = document.querySelector('#search-results');

toggle?.addEventListener('click', () => sidebar.classList.toggle('is-open'));
document.querySelectorAll('[data-command="search"]').forEach((button) => button.addEventListener('click', () => {
  dialog.showModal();
  searchInput.focus();
}));
document.addEventListener('keydown', (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault(); dialog.showModal(); searchInput.focus();
  }
});
searchInput?.addEventListener('input', () => {
  const term = searchInput.value.trim().toLowerCase();
  const matches = notes.filter((note) => [note.title, note.category, ...note.tags, note.summary, ...note.blocks.map((block) => block.text || '')].join(' ').toLowerCase().includes(term));
  results.innerHTML = term && matches.length
    ? matches.map((note) => `<a href="note.html?id=${encodeURIComponent(note.id)}"><span>${note.icon}</span>${note.title}</a>`).join('')
    : `<p>${term ? '一致するページがありません' : 'ページ名・本文・タグから検索できます'}</p>`;
});
