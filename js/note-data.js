const NoteStore = (() => {
  const key = 'memo-garden-notes-v1';
  const defaults = [
    { id: 'design-start', icon: '⚡', color: 'yellow', title: '設計の前に、最初に決めること', category: '開発', tags: ['設計', 'frontend'], summary: '目的・利用者・制約を最初に揃えるためのメモ', blocks: [{ type: 'text', text: '## 結論\n作り始める前に「誰が、何を、なぜ使うか」を 1 枚にする。\n\n## 最初に書く 3 つのこと\n### 使う人\n誰が、どんな状況で使うかを具体的に書く。' }], updatedAt: '2026-11-28T09:00:00.000Z' },
    { id: 'css-grid', icon: '▦', color: 'blue', title: 'CSS Grid を自分の言葉で整理する', category: '学び', tags: ['CSS', 'layout'], summary: 'Flexbox との使い分けとレイアウトの考え方', blocks: [{ type: 'text', text: '## 結論\n行と列を同時に設計したいときは Grid、ひとつの方向に並べるときは Flexbox。' }], updatedAt: '2026-11-24T09:00:00.000Z' },
    { id: 'project-retrospective', icon: '◌', color: 'coral', title: '週次ふりかえりで残したい 3 つのこと', category: 'プロジェクト', tags: ['チーム', 'ふりかえり'], summary: '次のアクションにつながる、短い記録の残し方', blocks: [{ type: 'text', text: '## 事実\n完了したこと、起きたことを主観と分けて書く。\n\n## 次の一手\n誰がいつまでに何をするかを決める。' }], updatedAt: '2026-11-19T09:00:00.000Z' },
    { id: 'git-habit', icon: '⌘', color: 'green', title: '気持ちよく履歴を残す Git の習慣', category: '開発', tags: ['Git', 'GitHub'], summary: '未来の自分のためのコミットメッセージ', blocks: [{ type: 'text', text: '## 結論\nコミットメッセージには、変更内容だけでなく「なぜ」を残す。' }], updatedAt: '2026-11-12T09:00:00.000Z' }
  ];

  function normalize(note) {
    if (note.blocks) return note;
    return {
      ...note,
      blocks: [
        ...(note.body ? [{ type: 'text', text: note.body }] : []),
        ...((note.images || []).map((image) => ({ type: 'image', ...image })))
      ]
    };
  }

  function getNotes() {
    const saved = localStorage.getItem(key);
    return (saved ? JSON.parse(saved) : defaults).map(normalize);
  }

  function saveNotes(notes) {
    localStorage.setItem(key, JSON.stringify(notes));
  }

  function formatDate(value) {
    return new Intl.DateTimeFormat('ja-JP', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(value)).replaceAll('/', '.');
  }

  function escapeHtml(value) {
    return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  }

  return { getNotes, saveNotes, formatDate, escapeHtml };
})();
