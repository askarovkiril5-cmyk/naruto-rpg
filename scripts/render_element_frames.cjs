// Rebuild Blender models and portrait textures. Set BLENDER to the executable if not on PATH.
const {spawnSync} = require('node:child_process');
const path = require('node:path');
const result = spawnSync(process.env.BLENDER || 'blender', [
  '-b', '--factory-startup', '-t', '3', '--python-exit-code', '1',
  '-P', path.join(__dirname,'element_forge.py'), '--', ...process.argv.slice(2)
], {stdio:'inherit', windowsHide:true});
if(result.error) throw result.error;
process.exitCode = result.status ?? 1;
