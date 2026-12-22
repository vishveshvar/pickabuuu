
import { BLOG_POSTS } from './src/data/blogPosts.ts';

const dartCode = '  static const List<Map<String, dynamic>> posts = [
' + BLOG_POSTS.map(p => {
  return '    {
' +
         '      "title": "' + p.title.replace(/"/g, '\\"') + '",
' +
         '      "date": "' + new Date(p.date).toLocaleDateString('en-US', {month: 'short', day: '2-digit', year: 'numeric'}) + '",
' +
         '      "category": "' + p.category + '",
' +
         '      "snippet": "' + p.excerpt.replace(/"/g, '\\"').replace(/\n/g, ' ') + '",
' +
         '      "readTime": ' + p.readTime + ',
' +
         '      "image": "' + p.image + '",
' +
         '    },';
}).join('
') + '
  ];';

require('fs').writeFileSync('../mobile_blog_data.txt', dartCode);
