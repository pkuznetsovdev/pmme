// Собирает docs/*.md в data/docs.js. Запуск: node build-docs.js
// Страница открывается как файл, без сервера, и не может читать .md напрямую.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, 'docs');
const isMd = (f) => f.endsWith('.md');

function read(file) {
  const md = fs.readFileSync(file, 'utf8');
  const m = md.match(/^#\s+(.+)$/m);
  return {
    title: m ? m[1].trim() : path.basename(file, '.md'),
    md: md.replace(/^#\s+.+\n+/, ''),
  };
}

const generalDir = path.join(root, 'general');
const general = fs.readdirSync(generalDir).filter(isMd).sort().map((f) => (
  { id: f.replace(/^\d+-/, '').replace(/\.md$/, ''), ...read(path.join(generalDir, f)) }
));

const nodes = {};
fs.readdirSync(root).filter(isMd).sort().forEach((f) => {
  nodes[f.replace(/\.md$/, '')] = read(path.join(root, f));
});

fs.writeFileSync(
  path.join(__dirname, 'data', 'docs.js'),
  '// Собрано из docs/*.md командой: node build-docs.js. Руками не править.\n' +
  'window.PM_DOCS = ' + JSON.stringify({ general, nodes }, null, 1) + ';\n'
);
console.log('data/docs.js: общих ' + general.length + ', по темам ' + Object.keys(nodes).length);
