const MAX_IMAGE_SIZE = 2 * 1024 * 1024;
const colors = ['yellow', 'blue', 'coral', 'green'];
const mode = document.body.dataset.mode;
const id = new URLSearchParams(location.search).get('id');
const notes = NoteStore.getNotes();
let note = notes.find((item) => item.id === id);
let blocks = note ? [...note.blocks] : [{ type: 'text', text: '' }];
let changed = false;
let insertionIndex = null;

const form = document.querySelector('#note-form');
const list = document.querySelector('#block-list');
const imageInput = document.querySelector('#block-image-input');
const status = document.querySelector('#save-status');
const fields = {
  icon: document.querySelector('#note-icon'), title: document.querySelector('#note-title'), category: document.querySelector('#note-category'),
  tags: document.querySelector('#note-tags'), summary: document.querySelector('#note-summary')
};

if (mode === 'edit' && !note) location.href = 'index.html';
if (note) {
  fields.icon.value = note.icon;
  fields.title.value = note.title;
  fields.category.value = note.category;
  fields.tags.value = note.tags.join(', ');
  fields.summary.value = note.summary;
  document.querySelector('#back-link').href = `note.html?id=${encodeURIComponent(note.id)}`;
} else {
  note = { id: '', icon: '✦', color: 'yellow', title: '', category: '', tags: [], summary: '', blocks: [], updatedAt: '' };
}

function setChanged() {
  changed = true;
  status.textContent = '編集中…';
}

function renderBlocks() {
  list.innerHTML = blocks.map((block, index) => {
    const actions = `<div class="inline-add"><button type="button" data-insert-text="${index + 1}">＋ テキスト</button><button type="button" data-insert-image="${index + 1}">＋ 画像</button></div>`;
    if (block.type === 'image') return `<section class="editor-block image-block"><img src="${block.dataUrl}" alt="${NoteStore.escapeHtml(block.name)}" /><p>${NoteStore.escapeHtml(block.name)}</p><button type="button" class="block-remove" data-remove="${index}">削除</button>${actions}</section>`;
    return `<section class="editor-block text-block"><textarea data-text="${index}" rows="6" placeholder="ここに文章を書きます">${NoteStore.escapeHtml(block.text)}</textarea><button type="button" class="block-remove" data-remove="${index}">削除</button>${actions}</section>`;
  }).join('');
}

function openImagePicker(index) {
  insertionIndex = index;
  imageInput.click();
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => resolve(reader.result));
    reader.addEventListener('error', reject);
    reader.readAsDataURL(file);
  });
}

renderBlocks();
form.addEventListener('input', setChanged);

document.querySelector('[data-add-text]').addEventListener('click', () => {
  blocks.push({ type: 'text', text: '' });
  renderBlocks();
  setChanged();
});
document.querySelector('[data-add-image]').addEventListener('click', () => openImagePicker(blocks.length));

list.addEventListener('input', (event) => {
  const index = event.target.dataset.text;
  if (index === undefined) return;
  blocks[index].text = event.target.value;
  setChanged();
});
list.addEventListener('click', (event) => {
  const remove = event.target.closest('[data-remove]');
  const text = event.target.closest('[data-insert-text]');
  const image = event.target.closest('[data-insert-image]');
  if (remove) { blocks.splice(Number(remove.dataset.remove), 1); renderBlocks(); setChanged(); }
  if (text) { blocks.splice(Number(text.dataset.insertText), 0, { type: 'text', text: '' }); renderBlocks(); setChanged(); }
  if (image) openImagePicker(Number(image.dataset.insertImage));
});

imageInput.addEventListener('change', async () => {
  const files = [...imageInput.files];
  const oversized = files.find((file) => file.size > MAX_IMAGE_SIZE);
  if (oversized) { window.alert(`「${oversized.name}」は2MBを超えているため追加できません。`); imageInput.value = ''; return; }
  const images = await Promise.all(files.map(async (file) => ({ type: 'image', name: file.name, dataUrl: await fileToDataUrl(file) })));
  blocks.splice(insertionIndex ?? blocks.length, 0, ...images);
  imageInput.value = '';
  renderBlocks();
  setChanged();
});

document.querySelector('#save-button').addEventListener('click', async () => {
  if (!form.reportValidity()) return;
  const title = fields.title.value.trim();
  const noteId = note.id || `${Date.now()}-${title.toLowerCase().replace(/[^a-z0-9あ-んア-ン一-龠]+/g, '-').replace(/^-|-$/g, '') || 'memo'}`;
  const updated = { ...note, id: noteId, icon: fields.icon.value, color: note.color || colors[notes.length % colors.length], title, category: fields.category.value.trim() || '未分類', tags: fields.tags.value.split(',').map((tag) => tag.trim()).filter(Boolean), summary: fields.summary.value.trim(), blocks, updatedAt: new Date().toISOString() };
  const index = notes.findIndex((item) => item.id === noteId);
  if (index >= 0) notes[index] = updated; else notes.push(updated);
  try {
    const response = await fetch('/api/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated)
    });
    if (!response.ok) throw new Error('ファイルの作成に失敗しました。');
    NoteStore.saveNotes(notes);
    changed = false;
    location.href = `note.html?id=${encodeURIComponent(noteId)}`;
  } catch (error) {
    status.textContent = '保存できませんでした';
    window.alert('Node.jsサーバー経由で開いているか確認してください。\nターミナルで「npm start」を実行後、http://localhost:4173 を開いてください。');
  }
});

document.querySelector('#delete-button')?.addEventListener('click', async () => {
  if (!window.confirm(`「${note.title}」を削除しますか？\nこの操作は取り消せません。`)) return;
  try {
    const response = await fetch(`/api/notes/${encodeURIComponent(note.id)}`, { method: 'DELETE' });
    if (!response.ok) throw new Error('ファイルの削除に失敗しました。');
    NoteStore.saveNotes(notes.filter((item) => item.id !== note.id));
    changed = false;
    location.href = 'index.html';
  } catch (error) {
    window.alert('メモファイルを削除できませんでした。Node.jsサーバー経由で開いているか確認してください。');
  }
});

window.addEventListener('beforeunload', (event) => {
  if (!changed) return;
  event.preventDefault();
  event.returnValue = '';
});
