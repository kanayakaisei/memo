const http = require('http');
const fs = require('fs/promises');
const path = require('path');

const root = __dirname;
const port = Number(process.env.PORT || 4173);
const mimeTypes = { '.css': 'text/css; charset=utf-8', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml' };

function escapeHtml(value = '') {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function safeId(value) {
  if (!/^[a-z0-9あ-んア-ン一-龠-]+$/i.test(value || '')) throw new Error('メモIDが不正です。');
  return value;
}

function imageExtension(dataUrl) {
  const type = /^data:image\/([a-zA-Z0-9+.-]+);base64,/.exec(dataUrl)?.[1]?.toLowerCase();
  return ({ jpeg: 'jpg', png: 'png', gif: 'gif', webp: 'webp' })[type] || 'png';
}

async function writeNoteFiles(note) {
  const id = safeId(note.id);
  await Promise.all(['pages', 'notes', 'assets/images'].map((directory) => fs.mkdir(path.join(root, directory), { recursive: true })));
  const imageDirectory = path.join(root, 'assets/images');
  const existingImages = await fs.readdir(imageDirectory);
  await Promise.all(existingImages.filter((file) => file.startsWith(`${id}-`)).map((file) => fs.rm(path.join(imageDirectory, file), { force: true })));
  const imagePaths = [];
  let imageIndex = 0;
  for (const block of note.blocks || []) {
    if (block.type !== 'image' || !block.dataUrl?.startsWith('data:image/')) continue;
    const extension = imageExtension(block.dataUrl);
    const fileName = `${id}-${++imageIndex}.${extension}`;
    const base64 = block.dataUrl.split(',')[1];
    await fs.writeFile(path.join(imageDirectory, fileName), Buffer.from(base64, 'base64'));
    imagePaths.push({ ...block, relative: `../assets/images/${fileName}`, markdown: `../assets/images/${fileName}` });
  }

  let imageCursor = 0;
  const htmlBlocks = (note.blocks || []).map((block) => {
    if (block.type === 'image') {
      const image = imagePaths[imageCursor++];
      return image ? `<figure class="note-image"><img src="${image.relative}" alt="${escapeHtml(image.name)}"><figcaption>${escapeHtml(image.name)}</figcaption></figure>` : '';
    }
    return escapeHtml(block.text || '').split('\n').map((line) => line.startsWith('## ') ? `<h2>${escapeHtml(line.slice(3))}</h2>` : line.startsWith('### ') ? `<h3>${escapeHtml(line.slice(4))}</h3>` : line ? `<p>${escapeHtml(line)}</p>` : '').join('\n');
  }).join('\n');
  const page = `<!doctype html>\n<html lang="ja"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>${escapeHtml(note.title)} | Memo Garden</title><link rel="stylesheet" href="../css/style.css"><link rel="stylesheet" href="../css/note.css"></head><body><header class="note-header"><a href="../index.html">← Memo Garden</a></header><main class="note-page"><div class="note-icon ${escapeHtml(note.color || 'yellow')}">${escapeHtml(note.icon || '✦')}</div><h1>${escapeHtml(note.title)}</h1><div class="note-meta"><span>${escapeHtml(note.updatedAt?.slice(0, 10) || '')}</span><span>${escapeHtml(note.category || '')}</span></div><p class="note-summary">${escapeHtml(note.summary || '')}</p><article class="note-blocks">${htmlBlocks}</article></main></body></html>\n`;
  await fs.writeFile(path.join(root, 'pages', `${id}.html`), page, 'utf8');

  imageCursor = 0;
  const markdownBlocks = (note.blocks || []).map((block) => {
    if (block.type !== 'image') return block.text || '';
    const image = imagePaths[imageCursor++];
    return image ? `![${image.name}](${image.markdown})` : '';
  }).join('\n\n');
  const markdown = `---\ntitle: "${String(note.title || '').replaceAll('"', '\\"')}"\ncategory: "${String(note.category || '').replaceAll('"', '\\"')}"\ntags: [${(note.tags || []).map((tag) => `"${String(tag).replaceAll('"', '\\"')}"`).join(', ')}]\nupdated: "${note.updatedAt || ''}"\n---\n\n# ${note.title || '無題のメモ'}\n\n${note.summary ? `> ${note.summary}\n\n` : ''}${markdownBlocks}\n`;
  await fs.writeFile(path.join(root, 'notes', `${id}.md`), markdown, 'utf8');
}

async function deleteNoteFiles(id) {
  const safe = safeId(id);
  await Promise.all([fs.rm(path.join(root, 'pages', `${safe}.html`), { force: true }), fs.rm(path.join(root, 'notes', `${safe}.md`), { force: true })]);
  const imageDirectory = path.join(root, 'assets/images');
  const images = await fs.readdir(imageDirectory).catch(() => []);
  await Promise.all(images.filter((file) => file.startsWith(`${safe}-`)).map((file) => fs.rm(path.join(imageDirectory, file), { force: true })));
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    let body = '';
    request.on('data', (chunk) => { body += chunk; if (body.length > 15 * 1024 * 1024) request.destroy(); });
    request.on('end', () => resolve(JSON.parse(body || '{}')));
    request.on('error', reject);
  });
}

const server = http.createServer(async (request, response) => {
  try {
    if (request.method === 'POST' && request.url === '/api/notes') {
      const note = await readBody(request);
      await writeNoteFiles(note);
      response.writeHead(201, { 'Content-Type': 'application/json' });
      return response.end(JSON.stringify({ ok: true }));
    }
    if (request.method === 'DELETE' && request.url?.startsWith('/api/notes/')) {
      await deleteNoteFiles(decodeURIComponent(request.url.slice('/api/notes/'.length)));
      response.writeHead(204);
      return response.end();
    }
    const requestPath = request.url === '/' ? '/index.html' : decodeURIComponent(request.url.split('?')[0]);
    const filePath = path.resolve(root, `.${requestPath}`);
    if (!filePath.startsWith(root + path.sep)) throw new Error('Not found');
    const contents = await fs.readFile(filePath);
    response.writeHead(200, { 'Content-Type': mimeTypes[path.extname(filePath)] || 'application/octet-stream' });
    response.end(contents);
  } catch (error) {
    response.writeHead(error.code === 'ENOENT' ? 404 : 400, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify({ error: error.message || 'Request failed' }));
  }
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`ポート ${port} はすでに使用されています。`);
    console.error('別のターミナルで起動中の Memo Garden を終了してから、もう一度 npm start を実行してください。');
    process.exit(1);
  }
  throw error;
});

server.listen(port, '127.0.0.1', () => console.log(`Memo Garden: http://localhost:${port}`));
