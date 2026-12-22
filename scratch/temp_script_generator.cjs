const fs = require('fs');

const tsCode = fs.readFileSync('c:/Users/acer/Desktop/EYELEVEL MAIN FOLDER/Pickabuuu/frontend/src/data/blogPosts.ts', 'utf8');

// The file exports BLOG_POSTS as an array. We can strip away the TS types and just eval it.
// First let's do some rudimentary replacements to make it valid JS.
let jsCode = tsCode.replace(/export interface BlogPost \{[\s\S]*?\}/, '');
jsCode = jsCode.replace(/export const BLOG_POSTS: BlogPost\[\] = /, 'const BLOG_POSTS = ');
jsCode = jsCode + '\n\nconsole.log(JSON.stringify(BLOG_POSTS));';

fs.writeFileSync('temp_script.js', jsCode);
