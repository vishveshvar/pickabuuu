const fs = require('fs');
let content = fs.readFileSync('mobile/lib/screens/content/blog_screen.dart', 'utf8');
let counter = 1;
content = content.replace(/https:\/\/loremflickr\.com\/[^"]+/g, () => {
  return 'https://dummyimage.com/800x450/f0e6e6/530d18.png&text=Blog+Image+' + (counter++);
});
fs.writeFileSync('mobile/lib/screens/content/blog_screen.dart', content);
console.log('Replaced loremflickr URLs with dummyimage');
