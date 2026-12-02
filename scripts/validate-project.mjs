import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const ignored = new Set(['.git', 'node_modules', '.wrangler', '.next', 'dist']);
const files = [];

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ignored.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else files.push(full);
  }
}

walk(root);
const jsFiles = files.filter((file) => file.endsWith('.js'));
const htmlFiles = files.filter((file) => file.endsWith('.html'));
const errors = [];

for (const file of jsFiles) {
  try {
    new vm.Script(fs.readFileSync(file, 'utf8'), { filename: path.relative(root, file) });
    console.log('JS OK  ', path.relative(root, file));
  } catch (error) {
    errors.push('JavaScript syntax error in ' + path.relative(root, file) + ': ' + error.message);
  }
}

for (const file of htmlFiles) {
  const html = fs.readFileSync(file, 'utf8');
  const attrPattern = /<(script|link)\b[^>]*?\b(src|href)\s*=\s*["']([^"']+)["'][^>]*>/gi;
  let match;
  while ((match = attrPattern.exec(html))) {
    const tag = match[1].toLowerCase();
    const attr = match[2].toLowerCase();
    const raw = match[3].trim();
    if ((tag === 'script' && attr !== 'src') || (tag === 'link' && attr !== 'href')) continue;
    if (!raw || raw.startsWith('#') || /^(?:[a-z]+:|\/\/)/i.test(raw)) continue;
    const pathname = decodeURIComponent(raw.split(/[?#]/, 1)[0]);
    if (!pathname) continue;
    const target = pathname.startsWith('/')
      ? path.join(root, pathname.replace(/^\/+/, ''))
      : path.resolve(path.dirname(file), pathname);
    if (!fs.existsSync(target)) {
      errors.push('Missing local ' + tag + ' ' + attr + ' in ' + path.relative(root, file) + ': ' + raw);
    }
  }
}

if (errors.length) {
  console.error('\nValidation failed:');
  errors.forEach((error) => console.error(' - ' + error));
  process.exitCode = 1;
} else {
  console.log('\nValidation passed: ' + jsFiles.length + ' JavaScript files and ' + htmlFiles.length + ' HTML files checked.');
}
