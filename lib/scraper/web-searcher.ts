// Web search functionality for source discovery and LinkedIn URL validation
// Uses fetch-based search (no external API dependencies)

interface SearchResult {
  title: string;
  url: string;
  snippet: string;
}

async function fetchWithTimeout(url: string, timeout = 10000): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
    });
    return response;
  } finally {
    clearTimeout(timeoutId);
  }
}

// Search for LinkedIn profile URL by slug (Signal 1 of Two-Signal Rule)
export async function searchLinkedInSlug(slug: string): Promise<{
  found: boolean;
  results: SearchResult[];
}> {
  try {
    // Use DuckDuckGo HTML search (no API key needed)
    const query = encodeURIComponent(`linkedin.com/in/${slug}`);
    const searchUrl = `https://html.duckduckgo.com/html/?q=${query}`;

    const response = await fetchWithTimeout(searchUrl);
    const html = await response.text();

    // Parse results from HTML
    const results: SearchResult[] = [];
    const resultPattern = /<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>([^<]+)<\/a>/g;
    let match;

    while ((match = resultPattern.exec(html)) !== null) {
      const url = decodeURIComponent(match[1].replace(/\/l\/\?uddg=/, '').split('&')[0]);
      results.push({
        title: match[2].replace(/<[^>]+>/g, ''),
        url,
        snippet: '',
      });
    }

    // Check if exact slug appears in results
    const found = results.some(r => r.url.includes(`/in/${slug}`));

    return { found, results };
  } catch {
    return { found: false, results: [] };
  }
}

// Search for a person's LinkedIn profile
export async function searchForLinkedInProfile(
  firstName: string,
  lastName: string,
  company: string
): Promise<string | null> {
  try {
    const query = encodeURIComponent(`site:linkedin.com/in/ "${firstName} ${lastName}" "${company}"`);
    const searchUrl = `https://html.duckduckgo.com/html/?q=${query}`;

    const response = await fetchWithTimeout(searchUrl);
    const html = await response.text();

    // Extract LinkedIn profile URLs
    const urlPattern = /linkedin\.com\/in\/[a-zA-Z0-9\-]+/g;
    const matches = html.match(urlPattern);

    if (matches && matches.length > 0) {
      // Return first unique match
      const uniqueUrls = [...new Set(matches)];
      return `https://www.${uniqueUrls[0]}`;
    }

    return null;
  } catch {
    return null;
  }
}

// Search approved sources for company data
export async function searchCompanyData(
  companyName: string,
  fields: string[] = []
): Promise<SearchResult[]> {
  const allResults: SearchResult[] = [];

  // Search company website
  try {
    const query = encodeURIComponent(`"${companyName}" official website`);
    const searchUrl = `https://html.duckduckgo.com/html/?q=${query}`;
    const response = await fetchWithTimeout(searchUrl);
    const html = await response.text();

    const resultPattern = /<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>([^<]+)<\/a>/g;
    let match;
    while ((match = resultPattern.exec(html)) !== null) {
      const url = decodeURIComponent(match[1].replace(/\/l\/\?uddg=/, '').split('&')[0]);
      allResults.push({
        title: match[2].replace(/<[^>]+>/g, ''),
        url,
        snippet: '',
      });
    }
  } catch {}

  // Search SEC filings for public companies
  if (fields.includes('revenue') || fields.includes('employees')) {
    try {
      const query = encodeURIComponent(`site:sec.gov "${companyName}" 10-K`);
      const searchUrl = `https://html.duckduckgo.com/html/?q=${query}`;
      const response = await fetchWithTimeout(searchUrl);
      const html = await response.text();

      const resultPattern = /<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>([^<]+)<\/a>/g;
      let match;
      while ((match = resultPattern.exec(html)) !== null) {
        const url = decodeURIComponent(match[1].replace(/\/l\/\?uddg=/, '').split('&')[0]);
        allResults.push({ title: match[2].replace(/<[^>]+>/g, ''), url, snippet: '' });
      }
    } catch {}
  }

  return allResults;
}

// Search for contact data from approved sources
export async function searchContactApprovedSources(
  firstName: string,
  lastName: string,
  company: string
): Promise<SearchResult[]> {
  const allResults: SearchResult[] = [];

  // Search company website for the person
  try {
    const query = encodeURIComponent(`"${firstName} ${lastName}" site:${company.toLowerCase().replace(/\s+/g, '')}.com`);
    const searchUrl = `https://html.duckduckgo.com/html/?q=${query}`;
    const response = await fetchWithTimeout(searchUrl);
    const html = await response.text();

    const resultPattern = /<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>([^<]+)<\/a>/g;
    let match;
    while ((match = resultPattern.exec(html)) !== null) {
      const url = decodeURIComponent(match[1].replace(/\/l\/\?uddg=/, '').split('&')[0]);
      allResults.push({ title: match[2].replace(/<[^>]+>/g, ''), url, snippet: '' });
    }
  } catch {}

  // Search WSJ, Forbes, FT
  const approvedSources = ['wsj.com', 'forbes.com', 'ft.com', 'marketscreener.com'];
  for (const source of approvedSources) {
    try {
      const query = encodeURIComponent(`"${firstName} ${lastName}" "${company}" site:${source}`);
      const searchUrl = `https://html.duckduckgo.com/html/?q=${query}`;
      const response = await fetchWithTimeout(searchUrl);
      const html = await response.text();

      const resultPattern = /<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>([^<]+)<\/a>/g;
      let match;
      while ((match = resultPattern.exec(html)) !== null) {
        const url = decodeURIComponent(match[1].replace(/\/l\/\?uddg=/, '').split('&')[0]);
        allResults.push({ title: match[2].replace(/<[^>]+>/g, ''), url, snippet: '' });
      }
    } catch {}
  }

  return allResults;
}

// Verify if a URL is live and accessible
export async function verifyUrlLive(url: string): Promise<{
  isLive: boolean;
  finalUrl: string;
  statusCode: number;
}> {
  try {
    const response = await fetchWithTimeout(url, 15000);
    return {
      isLive: response.ok,
      finalUrl: response.url,
      statusCode: response.status,
    };
  } catch {
    return { isLive: false, finalUrl: url, statusCode: 0 };
  }
}
