// Run node scripts/version-assets.mjs before deploying changes to CSS or JS.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const asset = /((?:href|src)=")((?:assets|vendor)\/[^"?]+\.(?:css|js))(?:\?v=[a-f0-9]+)?"/g;

for (const name of readdirSync(root).filter(name => name.endsWith('.html'))) {
  const page = new URL(name, root);
  const html = readFileSync(page, 'utf8');
  const updated = html.replace(asset, (_, prefix, path) => {
    const content = readFileSync(new URL(path, root));
    const version = createHash('sha256').update(content).digest('hex').slice(0, 12);
    return `${prefix}${path}?v=${version}"`;
  });
  if (updated !== html) writeFileSync(page, updated);
}
