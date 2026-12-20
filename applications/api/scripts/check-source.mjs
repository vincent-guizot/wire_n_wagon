import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const dirs = ['src', 'scripts', 'tests', 'config', 'models', 'migrations', 'seeders'];
const files = [];

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full);
    else if (/\.(m|c)?js$/.test(name)) files.push(full);
  }
}

for (const d of dirs) {
  try { walk(d); } catch { /* ignore optional dir */ }
}

for (const f of files) {
  const r = spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' });
  if (r.status !== 0) {
    console.error(`Syntax error in ${f}:\n${r.stderr}`);
    process.exit(1);
  }
}

console.log(`check-source: ${files.length} files OK`);
