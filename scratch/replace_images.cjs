const fs = require('fs');
let content = fs.readFileSync('mobile/lib/screens/content/blog_screen.dart', 'utf8');
let counter = 1;
content = content.replace(/https:\/\/images\.unsplash\.com\/photo-[^\"]+/g, () => {
  return 'https://loremflickr.com/800/450/gift,celebration?random=' + (counter++);
});
fs.writeFileSync('mobile/lib/screens/content/blog_screen.dart', content);
console.log('Replaced unsplash URLs with loremflickr');
