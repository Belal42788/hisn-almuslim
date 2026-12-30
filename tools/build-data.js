// يحوّل data/hisn-full.json (حصن المسلم كاملًا، ١٣٣ بابًا) إلى www/js/data.js
// ليعمل التطبيق offline وبدون fetch.
// المصدر: asellam/HisnElMuslim (نسخ شخصي من الكتاب المطبوع ومقارنته)، ترخيص MIT
// — انظر data/LICENSE-hisn-full.txt. الكتاب: سعيد بن علي بن وهف القحطاني.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const book = JSON.parse(fs.readFileSync(path.join(root, 'data/hisn-full.json'), 'utf8'));

// مفاتيح ثابتة للأبواب اللي التطبيق بيرجع لها بالاسم (الورد والتنبيهات)،
// وباقي الأبواب بمفتاح برقم الباب في الكتاب عشان المفضلة والتقدم ما يتكسروش
// لو اتغيرت العناوين. الرقم هنا ترتيب الباب في الكتاب (يبدأ من ١).
const SPECIAL_KEYS = {
  1: 'waking',        // أذكار الاستيقاظ من النوم
  25: 'after_prayer', // الأذكار بعد السلام من الصلاة
  27: 'morning',      // أذكار الصباح
  28: 'evening',      // أذكار المساء
  29: 'sleep'         // أذكار النوم
};

const stripDiacritics = s => s.replace(/[ً-ٰٟ]/g, '');
const clean = s => String(s).replace(/\s+/g, ' ').trim();

let nextId = 1;
const sets = Object.entries(book).map(([title, chapter], i) => {
  const num = i + 1;
  return {
    key: SPECIAL_KEYS[num] || 'ch-' + String(num).padStart(3, '0'),
    title_ar: clean(stripDiacritics(title)),
    items: chapter.Adhkar.map(item => ({
      id: nextId++,
      arabic: clean(item.Text),
      source_ar: clean(item.Reference),
      repeat: item.Count
    }))
  };
});

const out = 'window.HISN_DATA = ' + JSON.stringify({ sets }) + ';\n';
fs.mkdirSync(path.join(root, 'www/js'), { recursive: true });
fs.writeFileSync(path.join(root, 'www/js/data.js'), out);
const total = sets.reduce((a, s) => a + s.items.length, 0);
console.log(`data.js: ${sets.length} باب، ${total} ذكر، ${(out.length / 1024).toFixed(0)}KB`);
