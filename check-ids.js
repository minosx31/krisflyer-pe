import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
const script = html.match(/<script type="module">([\s\S]*?)<\/script>/)?.[1];
if (!script) throw new Error('no module script found');

const markup = html.replace(/<script[\s\S]*?<\/script>/g, '');
const defined = [...markup.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
const dupes = defined.filter((id, i) => defined.indexOf(id) !== i);

const literal = [...script.matchAll(/\$\('([^']+)'\)|getElementById\('([^']+)'\)|read\('([^']+)'\)/g)].map((m) => m[1] ?? m[2] ?? m[3]);
const keys = [...'kpc'].concat('baggage');
const referenced = new Set([...literal, ...keys]);
const missing = [...referenced].filter((id) => !defined.includes(id));

const tags = [...markup.matchAll(/<\/?([a-z0-9]+)\b[^>]*>/gi)];
const voids = new Set(['meta', 'input', 'br', 'hr', 'img', 'link']);
const stack = [];
const unbalanced = [];
for (const [full, name] of tags) {
  const tag = name.toLowerCase();
  if (voids.has(tag)) continue;
  if (full.startsWith('</')) {
    if (stack.pop() !== tag) unbalanced.push(tag);
  } else stack.push(tag);
}
if (stack.length) unbalanced.push(...stack);

console.log(`ids defined: ${defined.length}, referenced: ${referenced.size}`);
if (dupes.length) console.log('duplicate ids:', dupes);
if (missing.length) console.log('missing ids:', missing);
if (unbalanced.length) console.log('unbalanced tags:', unbalanced);
if (dupes.length || missing.length || unbalanced.length) process.exit(1);
console.log('ok');
