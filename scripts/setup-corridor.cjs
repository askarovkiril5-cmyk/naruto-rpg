// Configure only this workspace. Never overwrite other MCP servers.
const fs = require('node:fs');
const path = require('node:path');
const dir = path.resolve(__dirname,'..','.agents');
const file = path.join(dir,'mcp_config.json');
const url = new URL(process.argv[2] || 'http://localhost:4000');
if (url.protocol !== 'https:' && !['localhost','127.0.0.1','[::1]'].includes(url.hostname)) throw Error('Нужен HTTPS');
const config = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'')) : {};
config.mcpServers ??= {};
const script = path.join(__dirname,'antigravity-mcp.cjs');
if(config.mcpServers.shinobiArena && config.mcpServers.shinobiArena.args?.[0] !== script)
  throw Error('Имя shinobiArena уже занято другим инструментом');
config.mcpServers.shinobiArena = { command:process.execPath, args:[script], env:{ARENA_URL:url.origin} };
fs.mkdirSync(dir,{recursive:true});
fs.writeFileSync(file,JSON.stringify(config,null,2)+'\n');
console.log('Перезагрузите MCP в Antigravity, открыв папку проекта. Сервер игры — '+url.origin);
