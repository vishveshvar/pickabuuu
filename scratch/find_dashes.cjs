const fs = require('fs');
const path = require('path');
const root = 'c:\\\\Users\\\\acer\\\\Desktop\\\\EYELEVEL MAIN FOLDER\\\\Pickabuuu\\\\frontend\\\\src';
function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  for (let file of list) {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) {
      results = results.concat(walk(file));
    } else {
      if (file.endsWith('.tsx') || file.endsWith('.ts') || file.endsWith('.css') || file.endsWith('.html')) {
        const content = fs.readFileSync(file, 'utf8');
        const lines = content.split('\n');
        for (let i = 0; i < lines.length; i++) {
          if (lines[i].includes('—') || lines[i].includes('–')) {
            results.push({
              file: file.replace(root + '\\\\', ''),
              line: i + 1,
              content: lines[i].trim()
            });
          }
        }
      }
    }
  }
  return results;
}
const matches = walk(root);
let md = '# Big Hyphen Locations (Em/En Dashes) in Frontend\n\nHere is a list of all locations in the frontend where the big hyphen (em dash `—` or en dash `–`) is used.\n\n';
matches.forEach(m => {
  md += '- **' + m.file.replace(/\\/g, '/') + ':** Line ' + m.line + '\n  `' + m.content.replace(/`/g, "'") + '`\n\n';
});
fs.writeFileSync('C:\\\\Users\\\\acer\\\\.gemini\\\\antigravity-ide\\\\brain\\\\da7233fa-d61a-4a7b-a012-38a907993ed0\\\\em_dash_locations.md', md);
