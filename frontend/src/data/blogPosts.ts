// The 20 editorial posts that used to be hardcoded here now live in the
// blog_posts table, seeded by backend/scripts/seed-blogs.js. They were
// invisible to the sitemap and returned 404 to crawlers while they lived only
// in the bundle, because both read the database.
//
// Only the shared shape stays here.
export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  category: string;
  readTime: number;
  image: string;
  author: string;
  content: string;
}
