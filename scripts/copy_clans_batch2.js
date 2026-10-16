const fs = require('fs');
const path = require('path');

const brainDir = 'C:\\Users\\Acer\\.gemini\\antigravity\\brain\\ab4d87be-0a4e-454c-ad43-b5a5b983bba7';
const clansDir = path.resolve(__dirname, '..', 'client', 'public', 'clans');

const list = [
  { temp: 'emblem_nara_temp.png', target: 'emblem_nara_mlbb.png' },
  { temp: 'emblem_akimichi_temp.png', target: 'emblem_akimichi_mlbb.png' },
  { temp: 'emblem_yamanaka_temp.png', target: 'emblem_yamanaka_mlbb.png' },
  { temp: 'emblem_aburame_temp.png', target: 'emblem_aburame_mlbb.png' },
];

for (const item of list) {
  const src = path.join(brainDir, item.temp);
  const dest = path.join(clansDir, item.target);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dest);
    const stat = fs.statSync(dest);
    console.log(`Copied ${item.target} (${(stat.size / 1024).toFixed(1)} KB)`);
  } else {
    console.warn(`Source not found yet: ${src}`);
  }
}
