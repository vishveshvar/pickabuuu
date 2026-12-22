const fs = require('fs');
const tsCode = fs.readFileSync('frontend/src/data/blogPosts.ts', 'utf8');

const posts = [];
const regex = /title: "(.*?)",[\s\S]*?excerpt: "(.*?)",[\s\S]*?date: "(.*?)",[\s\S]*?category: "(.*?)",[\s\S]*?readTime: (\d+),[\s\S]*?image: "(.*?)",/g;

let match;
while ((match = regex.exec(tsCode)) !== null) {
  const [_, title, excerpt, date, category, readTime, image] = match;
  
  const d = new Date(date);
  const formattedDate = d.toLocaleString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
  
  posts.push({
    title: title.replace(/"/g, '\\"'),
    snippet: excerpt.replace(/"/g, '\\"').replace(/\n/g, ' '),
    date: formattedDate,
    category,
    readTime: parseInt(readTime),
    image
  });
}

const dartCode = '  static const List<Map<String, dynamic>> posts = [\n' + posts.map(p => {
  return '    {\n' +
         '      "title": "' + p.title + '",\n' +
         '      "date": "' + p.date + '",\n' +
         '      "category": "' + p.category + '",\n' +
         '      "snippet": "' + p.snippet + '",\n' +
         '      "readTime": ' + p.readTime + ',\n' +
         '      "image": "' + p.image + '",\n' +
         '    },';
}).join('\n') + '\n  ];';

fs.writeFileSync('mobile_blog_data.txt', dartCode);
console.log('Parsed ' + posts.length + ' posts.');
