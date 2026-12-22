const fs = require('fs');
const path = require('path');
const root = 'c:\\\\Users\\\\acer\\\\Desktop\\\\EYELEVEL MAIN FOLDER\\\\Pickabuuu\\\\frontend\\\\src';

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  for (let file of list) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat && stat.isDirectory()) {
      results = results.concat(walk(fullPath));
    } else {
      if (file.endsWith('.tsx') || file.endsWith('.ts') || file.endsWith('.css') || file.endsWith('.html')) {
        const content = fs.readFileSync(fullPath, 'utf8');
        const lines = content.split('\n');
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i].trim();
          if (line.includes('—') || line.includes('–')) {
            // Ignore if it's a comment
            if (line.startsWith('//') || line.startsWith('/*') || line.startsWith('*')) {
               continue;
            }
            results.push({
              file: fullPath.replace(root + '\\\\', ''),
              line: i + 1,
              content: line
            });
          }
        }
      }
    }
  }
  return results;
}

const matches = walk(root);
let md = '# UI Em Dash (—) Locations in Frontend\n\nHere is a list of places where the big hyphen (em dash `—` or en dash `–`) is likely used in the user interface.\n\n';
matches.forEach(m => {
  md += '- **' + m.file.replace(/\\/g, '/') + ':** Line ' + m.line + '\n  `' + m.content.replace(/`/g, "'") + '`\n\n';
});

fs.writeFileSync('C:\\\\Users\\\\acer\\\\.gemini\\\\antigravity-ide\\\\brain\\\\da7233fa-d61a-4a7b-a012-38a907993ed0\\\\ui_em_dash_locations.md', md);
