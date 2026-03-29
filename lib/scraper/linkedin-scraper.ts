import { getPage, saveCookies } from './linkedin-session';
import type { LinkedInProfileData, LinkedInURLValidation, LinkedInURLStatus } from '@/lib/types/contact';

const NAVIGATION_DELAY = parseInt(process.env.PLAYWRIGHT_SLOW_MO || '3000');

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function extractSlug(url: string): string | null {
  const match = url.match(/linkedin\.com\/in\/([^/?#]+)/);
  return match ? match[1] : null;
}

function parseConnectionCount(text: string): string {
  const match = text.match(/(\d+\+?)\s*connections?/i);
  return match ? match[1] : '0';
}

function parseCurrentExperience(text: string): { title: string; company: string; startDate?: string } | null {
  // Look for "Present" in experience section
  const experienceMatch = text.match(/Experience\s*\n([\s\S]*?)(?=Education|Skills|Licenses|$)/i);
  if (!experienceMatch) return null;

  const expSection = experienceMatch[1];
  const lines = expSection.split('\n').map(l => l.trim()).filter(Boolean);

  // Find entry with "Present"
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].toLowerCase().includes('present')) {
      // Title is usually 1-3 lines above
      const title = lines[Math.max(0, i - 2)] || lines[Math.max(0, i - 1)] || '';
      const company = lines[Math.max(0, i - 1)] || '';
      const dateMatch = lines[i].match(/([\w]+\s+\d{4})\s*[-–]\s*Present/i);

      return {
        title: title.replace(/\s+/g, ' ').trim(),
        company: company.replace(/\s+/g, ' ').trim(),
        startDate: dateMatch ? dateMatch[1] : undefined,
      };
    }
  }

  return null;
}

export async function scrapeLinkedInProfile(url: string): Promise<LinkedInProfileData | null> {
  const page = await getPage();

  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await delay(2000); // Wait for dynamic content

    // Check for 404
    const pageTitle = await page.title();
    const pageText = await page.innerText('body').catch(() => '');

    if (pageText.includes("This page doesn't exist") ||
        pageText.includes('Page not found') ||
        pageTitle.includes('Page not found')) {
      return null;
    }

    // Check for CAPTCHA
    if (pageText.toLowerCase().includes('captcha') ||
        pageText.toLowerCase().includes('verify you are human') ||
        pageText.toLowerCase().includes('security verification')) {
      throw new Error('CAPTCHA_DETECTED');
    }

    // Check for authwall
    if (page.url().includes('/authwall') || page.url().includes('/login')) {
      throw new Error('AUTH_REQUIRED');
    }

    // Extract profile data from page text
    const fullText = pageText;

    // Name (usually first prominent text)
    const nameMatch = fullText.match(/^([^\n]+)\n/);
    const fullName = nameMatch ? nameMatch[1].trim() : '';
    const nameParts = fullName.split(/\s+/);
    const firstName = nameParts[0] || '';
    const lastName = nameParts.slice(1).join(' ') || '';

    // Headline
    const headlineMatch = fullText.match(/(?:1st|2nd|3rd)\s*\n([^\n]+)/);
    const headline = headlineMatch ? headlineMatch[1].trim() : '';

    // Connection count
    const connectionCount = parseConnectionCount(fullText);

    // Current experience
    const experience = parseCurrentExperience(fullText);

    // Location
    const locationMatch = fullText.match(/(?:connections?\s*\n)([^\n]+)/i);
    const location = locationMatch ? locationMatch[1].trim() : '';

    await delay(NAVIGATION_DELAY); // Rate limiting

    return {
      name: fullName,
      firstName,
      lastName,
      headline,
      connectionCount,
      currentTitle: experience?.title || headline,
      currentCompany: experience?.company || '',
      employmentStartDate: experience?.startDate,
      location,
      isActive: true,
      profileUrl: page.url(),
      rawText: fullText.substring(0, 2000), // First 2000 chars for reference
    };
  } catch (error: any) {
    if (error.message === 'CAPTCHA_DETECTED') throw error;
    if (error.message === 'AUTH_REQUIRED') throw error;
    return null;
  }
}

export async function validateLinkedInUrl(url: string): Promise<LinkedInURLValidation> {
  const slug = extractSlug(url);
  const today = new Date().toISOString().split('T')[0];

  if (!slug) {
    return {
      originalUrl: url,
      slug: '',
      webSearchStatus: 'not_found',
      browserStatus: 'error',
      finalStatus: 'invalid',
      checkedOn: today,
    };
  }

  // Signal 2: Browser verification (primary for Playwright approach)
  const page = await getPage();
  let browserStatus: LinkedInURLValidation['browserStatus'] = 'error';

  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await delay(2000);

    const pageText = await page.innerText('body').catch(() => '');
    const currentUrl = page.url();

    if (pageText.includes("This page doesn't exist") || pageText.includes('Page not found')) {
      browserStatus = '404';
    } else if (currentUrl.includes('/authwall') || currentUrl.includes('/login')) {
      browserStatus = 'authwall';
    } else if (pageText.toLowerCase().includes('captcha')) {
      browserStatus = 'captcha';
    } else {
      // Profile loaded — check if name/title are visible
      const hasContent = pageText.length > 500;
      browserStatus = hasContent ? 'loaded' : 'error';
    }
  } catch {
    browserStatus = 'error';
  }

  await delay(NAVIGATION_DELAY);

  // Determine final status based on Two-Signal Rule
  let finalStatus: LinkedInURLStatus;
  if (browserStatus === 'loaded') {
    finalStatus = 'active';
  } else if (browserStatus === '404') {
    finalStatus = 'broken';
  } else if (browserStatus === 'authwall') {
    finalStatus = 'redirected';
  } else if (browserStatus === 'captcha') {
    finalStatus = 'needs_manual_check';
  } else {
    finalStatus = 'needs_manual_check';
  }

  return {
    originalUrl: url,
    slug,
    webSearchStatus: 'not_found', // Will be updated by web searcher
    browserStatus,
    finalStatus,
    checkedOn: today,
  };
}

export async function searchLinkedInProfile(
  firstName: string,
  lastName: string,
  company: string
): Promise<string | null> {
  const page = await getPage();

  try {
    const searchQuery = encodeURIComponent(`${firstName} ${lastName} ${company}`);
    const searchUrl = `https://www.linkedin.com/search/results/people/?keywords=${searchQuery}`;

    await page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await delay(3000);

    // Extract profile URLs from search results
    const profileUrls = await page.evaluate(() => {
      const links = document.querySelectorAll('a[href*="/in/"]');
      const urls: string[] = [];
      links.forEach(link => {
        const href = (link as HTMLAnchorElement).href;
        if (href && href.includes('/in/') && !urls.includes(href)) {
          urls.push(href.split('?')[0]); // Remove query params
        }
      });
      return urls;
    });

    await delay(NAVIGATION_DELAY);

    // Return first result (best match)
    return profileUrls.length > 0 ? profileUrls[0] : null;
  } catch {
    return null;
  }
}
