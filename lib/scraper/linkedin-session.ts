import { chromium, Browser, BrowserContext, Page } from 'playwright';
import * as fs from 'fs';
import * as path from 'path';

const SESSION_DIR = process.env.LINKEDIN_SESSION_PATH || '.linkedin-session';
const COOKIES_FILE = path.join(SESSION_DIR, 'cookies.json');
const SLOW_MO = parseInt(process.env.PLAYWRIGHT_SLOW_MO || '3000');

let browser: Browser | null = null;
let context: BrowserContext | null = null;
let page: Page | null = null;

function ensureSessionDir() {
  if (!fs.existsSync(SESSION_DIR)) {
    fs.mkdirSync(SESSION_DIR, { recursive: true });
  }
}

export async function launchBrowser(headless = false): Promise<Browser> {
  if (browser && browser.isConnected()) return browser;

  browser = await chromium.launch({
    headless,
    slowMo: SLOW_MO,
    args: [
      '--disable-blink-features=AutomationControlled',
      '--no-sandbox',
      '--disable-setuid-sandbox',
    ],
  });

  return browser;
}

export async function getContext(): Promise<BrowserContext> {
  if (context) return context;

  const b = await launchBrowser();

  // Try to restore cookies
  ensureSessionDir();
  if (fs.existsSync(COOKIES_FILE)) {
    try {
      const cookiesData = fs.readFileSync(COOKIES_FILE, 'utf-8');
      const cookies = JSON.parse(cookiesData);
      context = await b.newContext({
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        viewport: { width: 1280, height: 800 },
      });
      await context.addCookies(cookies);
    } catch {
      context = await b.newContext({
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        viewport: { width: 1280, height: 800 },
      });
    }
  } else {
    context = await b.newContext({
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      viewport: { width: 1280, height: 800 },
    });
  }

  return context;
}

export async function getPage(): Promise<Page> {
  if (page && !page.isClosed()) return page;

  const ctx = await getContext();
  page = await ctx.newPage();

  return page;
}

export async function saveCookies(): Promise<void> {
  if (!context) return;

  ensureSessionDir();
  const cookies = await context.cookies();
  fs.writeFileSync(COOKIES_FILE, JSON.stringify(cookies, null, 2));
}

export async function isLinkedInLoggedIn(): Promise<boolean> {
  try {
    const p = await getPage();
    await p.goto('https://www.linkedin.com/feed/', { waitUntil: 'domcontentloaded', timeout: 15000 });

    // Check if we're on the feed (logged in) or redirected to login
    const url = p.url();
    if (url.includes('/login') || url.includes('/authwall') || url.includes('/checkpoint')) {
      return false;
    }

    // Additional check: look for the feed content
    const feedExists = await p.locator('[data-test-id="feed"],.feed-shared-update-v2,.scaffold-layout__main').first().isVisible({ timeout: 5000 }).catch(() => false);
    return feedExists || url.includes('/feed');
  } catch {
    return false;
  }
}

export async function loginToLinkedIn(): Promise<{ success: boolean; message: string }> {
  try {
    // Launch visible browser for manual login
    if (browser) {
      await closeBrowser();
    }

    browser = await chromium.launch({
      headless: false,
      slowMo: 500,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    context = await browser.newContext({
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      viewport: { width: 1280, height: 800 },
    });

    page = await context.newPage();
    await page.goto('https://www.linkedin.com/login');

    // Wait for user to log in (check every 3 seconds, timeout after 5 minutes)
    const maxWait = 5 * 60 * 1000; // 5 minutes
    const checkInterval = 3000;
    let elapsed = 0;

    while (elapsed < maxWait) {
      await new Promise(resolve => setTimeout(resolve, checkInterval));
      elapsed += checkInterval;

      const url = page.url();
      if (url.includes('/feed') || url.includes('/mynetwork') || url.includes('/in/')) {
        // User has logged in successfully
        await saveCookies();

        // Switch to headless for scraping
        const cookies = await context.cookies();
        await closeBrowser();

        browser = await chromium.launch({
          headless: process.env.PLAYWRIGHT_HEADLESS === 'true',
          slowMo: SLOW_MO,
          args: ['--disable-blink-features=AutomationControlled', '--no-sandbox'],
        });

        context = await browser.newContext({
          userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          viewport: { width: 1280, height: 800 },
        });
        await context.addCookies(cookies);
        page = await context.newPage();

        return { success: true, message: 'LinkedIn login successful. Session saved.' };
      }
    }

    return { success: false, message: 'Login timed out after 5 minutes. Please try again.' };
  } catch (error: any) {
    return { success: false, message: `Login failed: ${error.message}` };
  }
}

export async function closeBrowser(): Promise<void> {
  if (page && !page.isClosed()) await page.close().catch(() => {});
  if (context) await context.close().catch(() => {});
  if (browser) await browser.close().catch(() => {});
  page = null;
  context = null;
  browser = null;
}

export function getSessionStatus(): { connected: boolean; hasCookies: boolean } {
  return {
    connected: browser !== null && browser.isConnected(),
    hasCookies: fs.existsSync(COOKIES_FILE),
  };
}
