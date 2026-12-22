const fs = require('fs');
const https = require('https');
const path = require('path');

const tsCode = fs.readFileSync('frontend/src/data/blogPosts.ts', 'utf8');

const regex = /title: "(.*?)",[\s\S]*?excerpt: "(.*?)",[\s\S]*?date: "(.*?)",[\s\S]*?category: "(.*?)",[\s\S]*?readTime: (\d+),[\s\S]*?image: "(.*?)",/g;

const posts = [];
let match;
while ((match = regex.exec(tsCode)) !== null) {
  const [_, title, excerpt, date, category, readTime, image] = match;
  posts.push({ title, image });
}

const dir = 'mobile/assets/images/blog';
if (!fs.existsSync(dir)){
    fs.mkdirSync(dir, { recursive: true });
}

async function downloadImage(url, filepath) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      if (res.statusCode === 200) {
        res.pipe(fs.createWriteStream(filepath))
           .on('error', reject)
           .once('close', () => resolve(filepath));
      } else if (res.statusCode === 301 || res.statusCode === 302) {
        downloadImage(res.headers.location, filepath).then(resolve).catch(reject);
      } else {
        res.resume();
        reject(new Error(`Request Failed With a Status Code: ${res.statusCode}`));
      }
    }).on('error', reject);
  });
}

async function main() {
  for (let i = 0; i < posts.length; i++) {
    const url = posts[i].image;
    const filepath = path.join(dir, `post_${i + 1}.jpg`);
    console.log(`Downloading ${url} to ${filepath}`);
    try {
      await downloadImage(url, filepath);
      posts[i].localImage = `assets/images/blog/post_${i + 1}.jpg`;
    } catch (e) {
      console.error(`Failed to download ${url}`, e);
    }
  }
  
  // Now modify blog_screen.dart to use the local assets
  let dartCode = fs.readFileSync('mobile/lib/screens/content/blog_screen.dart', 'utf8');
  let counter = 1;
  dartCode = dartCode.replace(/https:\/\/images\.pexels\.com[^"]+/g, () => {
    return `assets/images/blog/post_${counter++}.jpg`;
  });
  
  fs.writeFileSync('mobile/lib/screens/content/blog_screen.dart', dartCode);
  console.log('Done downloading images and updating dart code');
}

main();
