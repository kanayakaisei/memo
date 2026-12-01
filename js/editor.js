const STORAGE_KEY = 'memo-garden-notes-v1';
const MAX_IMAGE_SIZE = 2 * 1024 * 1024;
const colors = ['yellow', 'blue', 'coral', 'green'];

const fallbackNotes = [
  { id: 'design-start', icon: '⚡', color: 'yellow', title: '設計の前に、最初に決めること', category: '開発', tags: ['設計', 'frontend'], summary: '目的・利用者・制約を最初に揃えるためのメモ', body: '## 結論\n作り始める前に「誰が、何を、なぜ使うか」を 1 枚にする。', images: [], updatedAt: '2026-11-28T09:00:00.000Z' },
  { id: 'css-grid', icon: '▦', color: 'blue', title: 'CSS Grid を自分の言葉で整理する', category: '学び', tags: ['CSS', 'layout'], summary: 'Flexbox との使い分けとレイアウトの考え方', body: '## 結論\n行と列を同時に設計したいときは Grid、ひとつの方向に並べるときは Flexbox。', images: [], updatedAt: '2026-11-24T09:00:00.000Z' },
  { id: 'project-retrospective', icon: '◌', color: 'coral', title: '週次ふりかえりで残したい 3 つのこと', category: 'プロジェクト', tags: ['チーム', 'ふりかえり'], summary: '次のアクションにつながる、短い記録の残し方', body: '## 事実\n完了したこと、起きたことを主観と分けて書く。', images: [], updatedAt: '2026-11-19T09:00:00.000Z' },
  { id: 'git-habit', icon: '⌘', color: 'green', title: '気持ちよく履歴を残す Git の習慣', category: '開発', tags: ['Git', 'GitHub'], summary: '未来の自分のためのコミットメッセージ', body: '## 結論\nコミットメッセージには、変更内容だけでなく「なぜ」を残す。', images: [], updatedAt: '2026-11-12T09:00:00.000Z' }
];

function getNotes() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) || JSON.stringify(fallbackNotes));
}

function saveNotes(notes) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => resolve(reader.result));
    reader.addEventListener('error', reject);
    reader.readAsDataURL(file);
  });
}

const queryId = new URLSearchParams(location.search).get('id');
const notes = getNotes();
let note = notes.find((item) => item.id === queryId);
let changed = false;
let images = [...(note?.images || [])];

const form = document.querySelector('#note-form');
const status = document.querySelector('#save-status');
const imageInput = document.querySelector('#note-images');
const imageGrid = document.querySelector('#image-grid');
const deleteButton = document.querySelector('#delete-button');
const fields = {
  icon: document.querySelector('#note-icon'), title: document.querySelector('#note-title'), category: document.querySelector('#note-category'),
  tags: document.querySelector('#note-tags'), summary: document.querySelector('#note-summary'), body: document.querySelector('#note-body')
};

function setChanged() {
  changed = true;
  status.textContent = '編集中…';
}

function renderImages() {
  imageGrid.innerHTML = images.length
    ? images.map((image, index) => `<figure class="image-item"><img src="${image.dataUrl}" alt="${image.name}" /><figcaption>${image.name}</figcaption><button type="button" class="remove-image" data-image-index="${index}" aria-label="${image.name} を削除">×</button></figure>`).join('')
    : '<p class="no-images">画像はまだ追加されていません。</p>';
}

if (note) {
  fields.icon.value = note.icon;
  fields.title.value = note.title;
  fields.category.value = note.category;
  fields.tags.value = note.tags.join(', ');
  fields.summary.value = note.summary;
  fields.body.value = note.body;
  document.title = `${note.title} | Memo Garden`;
  deleteButton.hidden = false;
} else {
  note = { id: '', icon: '✦', color: 'yellow', title: '', category: '', tags: [], summary: '', body: '', images: [], updatedAt: '' };
}

renderImages();
form.addEventListener('input', setChanged);

imageInput.addEventListener('change', async () => {
  const selectedFiles = [...imageInput.files];
  const oversized = selectedFiles.find((file) => file.size > MAX_IMAGE_SIZE);
  if (oversized) {
    window.alert(`「${oversized.name}」は2MBを超えているため追加できません。`);
    imageInput.value = '';
    return;
  }
  try {
    const addedImages = await Promise.all(selectedFiles.map(async (file) => ({ name: file.name, dataUrl: await fileToDataUrl(file) })));
    images.push(...addedImages);
    renderImages();
    setChanged();
  } catch {
    window.alert('画像を読み込めませんでした。別のファイルをお試しください。');
  }
  imageInput.value = '';
});

imageGrid.addEventListener('click', (event) => {
  const button = event.target.closest('[data-image-index]');
  if (!button) return;
  images.splice(Number(button.dataset.imageIndex), 1);
  renderImages();
  setChanged();
});

document.querySelector('#save-button').addEventListener('click', () => {
  if (!form.reportValidity()) return;
  const title = fields.title.value.trim();
  const id = note.id || `${Date.now()}-${title.toLowerCase().replace(/[^a-z0-9あ-んア-ン一-龠]+/g, '-').replace(/^-|-$/g, '') || 'memo'}`;
  const updated = {
    ...note, id, icon: fields.icon.value, color: note.color || colors[notes.length % colors.length], title,
    category: fields.category.value.trim() || '未分類', tags: fields.tags.value.split(',').map((tag) => tag.trim()).filter(Boolean),
    summary: fields.summary.value.trim(), body: fields.body.value.trim(), images, updatedAt: new Date().toISOString()
  };
  const index = notes.findIndex((item) => item.id === id);
  if (index >= 0) notes[index] = updated;
  else notes.push(updated);
  saveNotes(notes);
  changed = false;
  location.href = 'index.html';
});

deleteButton.addEventListener('click', () => {
  if (!window.confirm(`「${note.title}」を削除しますか？\nこの操作は取り消せません。`)) return;
  saveNotes(notes.filter((item) => item.id !== note.id));
  changed = false;
  location.href = 'index.html';
});

window.addEventListener('beforeunload', (event) => {
  if (!changed) return;
  event.preventDefault();
  event.returnValue = '';
});
