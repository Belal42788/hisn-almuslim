// يحوّل data/hisn-al-muslim-modified.json إلى www/js/data.js ليعمل التطبيق offline وبدون fetch
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const data = JSON.parse(fs.readFileSync(path.join(root, 'data/hisn-al-muslim-modified.json'), 'utf8'));
const sets = data.sets
  .slice()
  .sort((a, b) => a.position - b.position)
  .map(s => ({
    key: s.key,
    title_ar: s.title_ar,
    items: s.items.map(i => ({ id: i.id, arabic: i.arabic, source_ar: i.source_ar, repeat: i.repeat }))
  }));
const out = 'window.HISN_DATA = ' + JSON.stringify({ sets }) + ';\n';
fs.mkdirSync(path.join(root, 'www/js'), { recursive: true });
fs.writeFileSync(path.join(root, 'www/js/data.js'), out);
const total = sets.reduce((a, s) => a + s.items.length, 0);
console.log(`data.js: ${sets.length} باب، ${total} ذكر، ${(out.length / 1024).toFixed(0)}KB`);
