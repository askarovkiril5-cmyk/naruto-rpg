const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

app.disableHardwareAcceleration();

// Load the clan definitions from build_clan_emblems_full.js
const fullScriptContent = fs.readFileSync(path.join(__dirname, 'build_clan_emblems_full.js'), 'utf-8');

// Extract the CLANS array code
const startMarker = 'const CLANS = [';
const startIndex = fullScriptContent.indexOf(startMarker);
const endIndex = fullScriptContent.indexOf('let output =', startIndex);

if (startIndex === -1 || endIndex === -1) {
  console.error('Failed to locate CLANS array in build_clan_emblems_full.js');
  process.exit(1);
}

// Find the last '];' before 'let output ='
const sliceBeforeOutput = fullScriptContent.slice(startIndex, endIndex);
const lastBracket = sliceBeforeOutput.lastIndexOf('];');
const clansCode = sliceBeforeOutput.slice(0, lastBracket + 2);
const sandbox = {};
const fn = new Function('sandbox', clansCode + '\nsandbox.CLANS = CLANS;');
fn(sandbox);
const CLANS = sandbox.CLANS;

console.log(`Loaded ${CLANS.length} clans for PNG rendering.`);

const outDir = path.join(__dirname, '..', 'client', 'public', 'clans');
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

function buildSvg(c) {
  let rivets = '';
  for (let i = 0; i < 12; i++) {
    const rad = (i * 30 * Math.PI) / 180;
    rivets += `<circle cx="${(50 + 46.5 * Math.cos(rad)).toFixed(2)}" cy="${(50 + 46.5 * Math.sin(rad)).toFixed(2)}" r="1.4" />\n`;
  }

  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="-12 -12 124 124" width="512" height="512" fill="none">
      <defs>
        <linearGradient id="${c.p}_gold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#ffffff" />
          <stop offset="15%" stop-color="#fffbeb" />
          <stop offset="35%" stop-color="#fde047" />
          <stop offset="55%" stop-color="#ca8a04" />
          <stop offset="75%" stop-color="#78350f" />
          <stop offset="90%" stop-color="#a16207" />
          <stop offset="100%" stop-color="#fef08a" />
        </linearGradient>

        <linearGradient id="${c.p}_titanium" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#475569" />
          <stop offset="40%" stop-color="#1e293b" />
          <stop offset="80%" stop-color="#0f172a" />
          <stop offset="100%" stop-color="#020617" />
        </linearGradient>

        <linearGradient id="${c.p}_lacquer" x1="0%" y1="0%" x2="100%" y2="100%">
          ${c.lacquerStops
            .replace(/stopColor=/g, 'stop-color=')
            .replace(/stopOpacity=/g, 'stop-opacity=')}
        </linearGradient>

        <filter id="${c.p}_chisel" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="3.2" stdDeviation="2.2" flood-color="#000000" flood-opacity="0.9" />
          <feDropShadow dx="0" dy="-0.8" stdDeviation="0.6" flood-color="#ffffff" flood-opacity="0.35" />
        </filter>

        <radialGradient id="${c.p}_glint" cx="35%" cy="30%" r="50%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.75" />
          <stop offset="35%" stop-color="#ffffff" stop-opacity="0.2" />
          <stop offset="80%" stop-color="#ffffff" stop-opacity="0" />
        </radialGradient>
      </defs>

      <!-- LAYER 0: Corona -->
      ${c.coronaSvg
        .replace(/strokeWidth=/g, 'stroke-width=')
        .replace(/strokeDasharray=/g, 'stroke-dasharray=')
        .replace(/strokeLinecap=/g, 'stroke-linecap=')
        .replace(/strokeLinejoin=/g, 'stroke-linejoin=')}

      <!-- LAYER 1: Gold rim and rivets -->
      <circle cx="50" cy="50" r="48" stroke="url(#${c.p}_gold)" stroke-width="3" />
      <circle cx="50" cy="50" r="45" stroke="#09090b" stroke-width="1.2" />
      <circle cx="50" cy="50" r="43.5" stroke="url(#${c.p}_gold)" stroke-width="0.8" stroke-dasharray="3 2" />
      <g fill="url(#${c.p}_gold)">
        ${rivets}
      </g>

      <!-- LAYER 3: Yin-yang disc -->
      <circle cx="50" cy="50" r="42" fill="url(#${c.p}_titanium)" />
      <path d="M 50 8 A 42 42 0 0 1 92 50 A 42 42 0 0 1 50 92 A 21 21 0 0 1 50 50 A 21 21 0 0 0 50 8 Z" fill="url(#${c.p}_lacquer)" />

      <!-- LAYER 2: Protector plate -->
      <path d="M 28 20 C 40 16 60 16 72 20 C 74 28 71 36 67 38 C 57 40 43 40 33 38 C 29 36 26 28 28 20 Z" fill="#1e293b" stroke="url(#${c.p}_gold)" stroke-width="1" />
      <circle cx="33" cy="28" r="1.2" fill="url(#${c.p}_gold)" />
      <circle cx="67" cy="28" r="1.2" fill="url(#${c.p}_gold)" />
      <line x1="38" y1="23" x2="48" y2="30" stroke="#000000" stroke-width="1.2" stroke-linecap="round" />
      <line x1="38.4" y1="23.4" x2="48.4" y2="30.4" stroke="#94a3b8" stroke-width="0.5" stroke-linecap="round" />
      <line x1="56" y1="24" x2="62" y2="32" stroke="#000000" stroke-width="0.9" stroke-linecap="round" />
      <line x1="56.4" y1="24.4" x2="62.4" y2="32.4" stroke="#cbd5e1" stroke-width="0.4" stroke-linecap="round" />

      <!-- LAYER 5: Chiseled 3D Symbol -->
      ${c.symbolSvg
        .replace(/strokeWidth=/g, 'stroke-width=')
        .replace(/strokeDasharray=/g, 'stroke-dasharray=')
        .replace(/strokeLinecap=/g, 'stroke-linecap=')
        .replace(/strokeLinejoin=/g, 'stroke-linejoin=')}

      <!-- LAYER 6: Photon Core Eye -->
      ${c.coreSvg
        .replace(/strokeWidth=/g, 'stroke-width=')
        .replace(/strokeDasharray=/g, 'stroke-dasharray=')
        .replace(/strokeLinecap=/g, 'stroke-linecap=')
        .replace(/strokeLinejoin=/g, 'stroke-linejoin=')}

      <!-- LAYER 7: Glints -->
      <ellipse cx="38" cy="34" rx="22" ry="12" fill="url(#${c.p}_glint)" transform="rotate(-30 38 34)" pointer-events="none" />
      <circle cx="30" cy="25" r="3" fill="#ffffff" opacity="0.5" pointer-events="none" />
      <path d="M 68 76 C 76 68, 80 58, 80 48" stroke="#ffffff" stroke-width="1" stroke-linecap="round" opacity="0.35" pointer-events="none" />
    </svg>
  `;
}

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 512,
    height: 512,
    show: false,
    transparent: true,
    frame: false,
    webPreferences: {
      offscreen: true
    }
  });

  const existingMLBB = new Set([
    'emblem_uchiha',
    'emblem_uzumaki',
    'emblem_senju',
    'emblem_hyuga'
  ]);

  for (const c of CLANS) {
    const fileName = `${c.id}_mlbb.png`;
    const targetFile = path.join(outDir, fileName);

    // If an MLBB render already exists and is one of the 4 master renders, keep it!
    if (existingMLBB.has(c.id) && fs.existsSync(targetFile)) {
      console.log(`[PRESERVED MLBB CGI]: ${c.id} -> ${fileName} (${fs.statSync(targetFile).size} bytes)`);
      continue;
    }

    const svg = buildSvg(c);
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            * { box-sizing: border-box; }
            html, body {
              margin: 0;
              padding: 0;
              width: 512px;
              height: 512px;
              background: transparent;
              overflow: hidden;
              display: flex;
              align-items: center;
              justify-content: center;
            }
            svg {
              width: 512px;
              height: 512px;
              display: block;
              filter: drop-shadow(0 16px 32px rgba(0,0,0,0.85));
            }
          </style>
        </head>
        <body>
          ${svg}
        </body>
      </html>
    `;

    await win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
    await new Promise(r => setTimeout(r, 120));

    const image = await win.capturePage();
    const pngBuffer = image.toPNG();
    fs.writeFileSync(targetFile, pngBuffer);
    console.log(`[RENDERED 3D PNG]: ${c.id} -> ${fileName} (${pngBuffer.length} bytes)`);
  }

  console.log('All clan PNGs successfully generated!');
  app.quit();
});
