const { spawnSync } = require('child_process');
const fs = require('fs');

const tsxCode = `
import { BLOG_POSTS } from './src/data/blogPosts.ts';

const dartCode = '  static const List<Map<String, dynamic>> posts = [\n' + BLOG_POSTS.map(p => {
  return '    {\n' +
         '      "title": "' + p.title.replace(/"/g, '\\\\"') + '",\n' +
         '      "date": "' + new Date(p.date).toLocaleDateString('en-US', {month: 'short', day: '2-digit', year: 'numeric'}) + '",\n' +
         '      "category": "' + p.category + '",\n' +
         '      "snippet": "' + p.excerpt.replace(/"/g, '\\\\"').replace(/\\n/g, ' ') + '",\n' +
         '      "readTime": ' + p.readTime + ',\n' +
         '      "image": "' + p.image + '",\n' +
         '    },';
}).join('\n') + '\n  ];';

require('fs').writeFileSync('../mobile_blog_data.txt', dartCode);
`;

fs.writeFileSync('frontend/generate_blog.ts', tsxCode);
const result = spawnSync('npx.cmd', ['tsx', 'generate_blog.ts'], { cwd: 'frontend', encoding: 'utf8' });
console.log(result.stdout);
console.log(result.stderr);
