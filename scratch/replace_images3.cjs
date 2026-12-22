const fs = require('fs');
let content = fs.readFileSync('mobile/lib/screens/content/blog_screen.dart', 'utf8');

const pexelsIds = [
  '264136', '1729606', '2253833', '115004', '274192',
  '1731660', '2079148', '1646953', '587741', '1024248',
  '842571', '1405528', '948185', '168398', '2959196',
  '2901209', '1805164', '941861', '1540977', '1112048'
];

let counter = 0;
content = content.replace(/https:\/\/dummyimage\.com\/[^"]+/g, () => {
  const id = pexelsIds[counter % pexelsIds.length];
  counter++;
  return `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=800`;
});
fs.writeFileSync('mobile/lib/screens/content/blog_screen.dart', content);
console.log('Replaced dummyimage URLs with Pexels');
