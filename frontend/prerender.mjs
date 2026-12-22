import puppeteer from 'puppeteer';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distPath = path.resolve(__dirname, 'dist');
const port = 4173;
const CONCURRENCY = 6; // Process 6 pages in parallel for ultra-fast builds

const routesToPrerender = [
  '/',
  '/about',
  '/pricing',
  '/discover',
  '/vendors',
  '/blog',
  '/reviews',
  '/careers',
  '/how-it-works',
  '/gifting-trends-india',
  '/compare',
  '/gift-registry-guide',
  '/privacy',
  '/terms'
];

async function renderRoute(browser, route) {
  let page;
  try {
    page = await browser.newPage();
    // Block heavy media during prerendering to maximize speed
    await page.setRequestInterception(true);
    page.on('request', (req) => {
      const resourceType = req.resourceType();
      if (['image', 'media', 'font'].includes(resourceType)) {
        req.abort();
      } else {
        req.continue();
      }
    });

    await page.goto(`http://localhost:${port}${route}`, { waitUntil: 'networkidle0', timeout: 30000 });

    // Wait for the page's own <Seo> to commit.
    try {
      await page.waitForFunction(
        () => !!document.querySelector('link[rel="canonical"]'),
        { timeout: 15000 }
      );
    } catch {
      console.warn(`[WARN] ${route}: no canonical after 15s - head tags are the shell defaults`);
    }

    const html = await page.content();
    
    // Save the HTML
    // The homepage goes to home.html, NOT index.html. index.html is the SPA
    // fallback nginx serves for every route without its own file, so writing
    // the rendered homepage into it made /dashboard, /w/<slug> and the 404
    // page paint the full homepage before React swapped it out.
    const routePath = route === '/' ? 'home.html' : `${route.substring(1)}.html`;
    const filePath = path.resolve(distPath, routePath);
    
    // Create directories if needed
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, html);
    return true;
  } catch (err) {
    console.error(`Failed to prerender ${route}:`, err.message);
    return false;
  } finally {
    if (page) await page.close();
  }
}

async function run() {
  if (!fs.existsSync(distPath)) {
    console.error('dist folder not found. Run npm run build first.');
    process.exit(1);
  }

  const app = express();
  // Return empty JSON for API calls so prerendering fetches resolve immediately
  app.use('/api', (_req, res) => res.status(200).json({ data: [] }));
  app.use(express.static(distPath));
  // Catch-all to serve index.html for SPA routes
  app.use((req, res) => {
    res.sendFile(path.resolve(distPath, 'index.html'));
  });

  const server = app.listen(port, () => {
    console.log(`Prerender server running on port ${port}`);
  });

  console.log(`Launching Puppeteer (Parallel concurrency: ${CONCURRENCY} workers)...`);
  let browser;
  try {
    const launchOptions = {
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
    };
    if (process.env.PUPPETEER_EXECUTABLE_PATH) {
      launchOptions.executablePath = process.env.PUPPETEER_EXECUTABLE_PATH;
    }
    browser = await puppeteer.launch(launchOptions);
  } catch (err) {
    console.warn('[WARN] Puppeteer failed to launch (skipping static prerendering):', err.message);
    server.close();
    process.exit(0);
  }

  let success = 0;
  let failed = 0;
  const startTime = Date.now();

  // Process routes concurrently in batches of CONCURRENCY
  const queue = [...routesToPrerender];
  const workers = Array.from({ length: CONCURRENCY }, async () => {
    while (queue.length > 0) {
      const route = queue.shift();
      if (!route) break;
      const ok = await renderRoute(browser, route);
      if (ok) success++;
      else failed++;
    }
  });

  await Promise.all(workers);

  await browser.close();
  server.close();
  const duration = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`\n⚡ Prerendering complete in ${duration}s! ${success} succeeded, ${failed} failed out of ${routesToPrerender.length} routes.`);
}

run();
