// Builds app/index.html from the pieces in src/ (the page's HTML/CSS, then the scripts in order).
// Run with:  node tools/build.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'src');
const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
const parts = readdirSync(src).filter(f => /^\d\d-.*\.js$/.test(f)).sort();
let js = '(()=>{\n' + parts.map(f => readFileSync(path.join(src, f), 'utf8')).join('\n') + '\n})();\n';
js = js.replace(/const APP_VERSION='[^']*';/, `const APP_VERSION='${pkg.version}';`);
const tmp = path.join(root, 'node_modules', '.ov-check.js');
try { writeFileSync(tmp, js); execFileSync(process.execPath, ['--check', tmp], { stdio: 'inherit' }); } catch (e) { console.error('JavaScript has a syntax error; app/index.html was not written.'); process.exit(1); }
const html = readFileSync(path.join(src, 'head.html'), 'utf8') + '<script>\n' + js + '</script>\n</body>\n</html>\n';
writeFileSync(path.join(root, 'app', 'index.html'), html);
console.log(`app/index.html written (${(html.length / 1024).toFixed(0)} KB, version ${pkg.version})`);
