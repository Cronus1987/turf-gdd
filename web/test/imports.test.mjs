// A missing export stops the whole web app from opening, so check every named import between its files.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const dir = new URL('../js/', import.meta.url);
const read = u => readFileSync(u, 'utf8');
function exportsOf(src) {
  const names = new Set([...src.matchAll(/export\s+(?:async\s+)?(?:function|const|let|class)\s+([\w$]+)/g)].map(m => m[1]));
  // One line can export several: export const A = 1, B = 2;
  for (const m of src.matchAll(/^export\s+(?:const|let)\s+(.*)$/gm)) for (const n of m[1].matchAll(/,\s*([\w$]+)\s*=(?![=>])/g)) names.add(n[1]);
  for (const m of src.matchAll(/export\s*\{([^}]*)\}/g)) for (const p of m[1].split(',')) if (p.trim()) names.add(p.trim().split(/\s+as\s+/).pop());
  return names;
}
test('every import between the web files is exported', () => {
  const shell = read(new URL('../sw.js', import.meta.url));
  for (const f of readdirSync(dir).filter(x => x.endsWith('.js'))) {
    assert.ok(shell.includes(`'js/${f}'`), `${f} is missing from the offline files in sw.js`);
    for (const m of read(new URL(f, dir)).matchAll(/^import\s*\{([^}]*)\}\s*from\s*'(\.[^']+)'/gm)) {
      const has = exportsOf(read(new URL(m[2], new URL(f, dir))));
      for (const p of m[1].split(',')) { const n = p.trim().split(/\s+as\s+/)[0]; if (n) assert.ok(has.has(n), `${f} imports ${n} from ${m[2]}, which doesn't export it`); }
    }
  }
});

// A call to something that was never imported only fails when the button is tapped (Add zone broke this way in 2.26).
test('every shared function a web file calls is imported or made there', () => {
  const files = readdirSync(dir).filter(x => x.endsWith('.js')).map(f => [f, read(new URL(f, dir))]);
  const shared = new Set(files.flatMap(([, src]) => [...exportsOf(src)]));
  for (const [f, src] of files) {
    const code = src.replace(/\/\*[\s\S]*?\*\/|(?<![:'"`])\/\/.*$/gm, '');
    for (const [, n] of code.matchAll(/(?<![\w$.'"-])([A-Za-z_$][\w$]*)\(/g)) {
      if (!shared.has(n)) continue;
      const made = new RegExp(`(function\\*?|const|let|class)\\s+${n.replace(/\$/g, '\\$')}\\b|[{,(]\\s*(\\w+\\s+as\\s+)?${n.replace(/\$/g, '\\$')}\\s*(=[^=]|[,})\\]])`);
      assert.ok(made.test(code), `${f} calls ${n}() without importing it`);
    }
  }
});
