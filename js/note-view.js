const id = new URLSearchParams(location.search).get('id');
const note = NoteStore.getNotes().find((item) => item.id === id);
const view = document.querySelector('#note-view');

if (!note) {
  view.innerHTML = '<p class="missing-note">このメモは見つかりませんでした。<a href="index.html">ホームへ戻る</a></p>';
} else {
  document.title = `${note.title} | Memo Garden`;
  document.querySelector('#edit-link').href = `editor.html?id=${encodeURIComponent(note.id)}`;
  const blocks = note.blocks.map((block) => {
    if (block.type === 'image') return `<figure class="note-image"><img src="${block.dataUrl}" alt="${NoteStore.escapeHtml(block.name || 'メモ画像')}" /><figcaption>${NoteStore.escapeHtml(block.name || '')}</figcaption></figure>`;
    return `<section class="note-text">${NoteStore.escapeHtml(block.text || '').split('\n').map((line) => line.startsWith('## ') ? `<h2>${line.slice(3)}</h2>` : line.startsWith('### ') ? `<h3>${line.slice(4)}</h3>` : line ? `<p>${line}</p>` : '').join('')}</section>`;
  }).join('');
  view.innerHTML = `<div class="note-icon ${note.color}">${note.icon}</div><h1>${NoteStore.escapeHtml(note.title)}</h1><div class="note-meta"><span>${NoteStore.formatDate(note.updatedAt)}</span><span>${NoteStore.escapeHtml(note.category)}</span></div><div class="note-tags">${note.tags.map((tag) => `<span>${NoteStore.escapeHtml(tag)}</span>`).join('')}</div><p class="note-summary">${NoteStore.escapeHtml(note.summary || '')}</p><article class="note-blocks">${blocks || '<p class="empty-note">まだ本文はありません。</p>'}</article>`;
}
