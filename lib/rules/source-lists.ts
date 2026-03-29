export type SourceCategory = 'approved' | 'prohibited' | 'neutral';

export interface SourceEntry {
  name: string;
  domain?: string;
  category: SourceCategory;
  notes: string;
  usableFor?: string[];
}

export const SOURCE_LIST: SourceEntry[] = [
  // ✅ Approved Sources
  { name: 'Company Official Website', category: 'approved', notes: 'Highest priority. Use for address, employees, type, status.' },
  { name: 'Annual Reports', category: 'approved', notes: 'Highest priority for revenue, employee count. Confirm branding matches company.' },
  { name: 'GOV.UK / Government Registries', category: 'approved', notes: 'Legal name, company type, operating status, registration details.' },
  { name: 'SAM.gov', domain: 'sam.gov', category: 'approved', notes: 'US federal contractor registry — address, industry (NAICS), operating status.' },
  { name: 'US State Transparency Portals', category: 'approved', notes: 'e.g., cthrurevenue.mass.gov for revenue of state-funded entities.' },
  { name: 'Articles / Press Releases (≤ 2 years)', category: 'approved', notes: 'GlobeNewswire, BusinessWire, PRNewswire approved for company announcements.' },
  { name: 'Wall Street Journal (WSJ)', domain: 'wsj.com', category: 'approved', notes: 'Approved secondary source.' },
  { name: 'Forbes', domain: 'forbes.com', category: 'approved', notes: 'Approved secondary source.' },
  { name: 'Financial Times (FT)', domain: 'ft.com', category: 'approved', notes: 'Approved secondary source.' },
  { name: 'Macrotrends', domain: 'macrotrends.net', category: 'approved', notes: 'Approved for revenue and financial data.' },
  { name: 'Marketscreener', domain: 'marketscreener.com', category: 'approved', notes: 'Approved for financial and company data.' },
  { name: 'SEC Filings (10-K / 10-Q)', domain: 'sec.gov', category: 'approved', notes: 'Highest priority for public companies — always check before third-party sites.' },

  // ❌ Prohibited Sources
  { name: 'ZoomInfo', domain: 'zoominfo.com', category: 'prohibited', notes: 'B2B aggregator — not primary.' },
  { name: 'RocketReach', domain: 'rocketreach.co', category: 'prohibited', notes: 'B2B contact/company data — not primary.' },
  { name: 'LinkedIn', domain: 'linkedin.com', category: 'prohibited', notes: 'Not accepted for company-level data (employees, revenue, type). OK for contacts only.', usableFor: ['contacts'] },
  { name: 'D&B / Dun & Bradstreet', domain: 'dnb.com', category: 'prohibited', notes: 'Not accepted.' },
  { name: 'Yelp', domain: 'yelp.com', category: 'prohibited', notes: 'Not accepted.' },
  { name: 'Global Data', domain: 'globaldata.com', category: 'prohibited', notes: 'Not accepted.' },
  { name: 'Reuters', domain: 'reuters.com', category: 'prohibited', notes: 'Not accepted.' },
  { name: 'Contact Out', domain: 'contactout.com', category: 'prohibited', notes: 'Not accepted.' },
  { name: 'Wiza', domain: 'wiza.co', category: 'prohibited', notes: 'Not accepted.' },
  { name: 'Wikipedia', domain: 'wikipedia.org', category: 'prohibited', notes: 'Never use for any field.' },
  { name: 'ChatGPT / AI-generated content', category: 'prohibited', notes: 'Not accepted.' },
  { name: 'Manta', domain: 'manta.com', category: 'prohibited', notes: 'Third-party business directory — not accepted.' },
  { name: 'BBB', domain: 'bbb.org', category: 'prohibited', notes: 'Third-party business directory — not accepted.' },
  { name: 'CorporateOfficeHQ', domain: 'corporateofficehq.com', category: 'prohibited', notes: 'Not accepted.' },
  { name: 'CBInsights', domain: 'cbinsights.com', category: 'prohibited', notes: 'Not accepted.' },
  { name: 'CharityNavigator', domain: 'charitynavigator.org', category: 'prohibited', notes: 'Nonprofit aggregator — not accepted.' },
  { name: 'CauseIQ', domain: 'causeiq.com', category: 'prohibited', notes: 'Nonprofit aggregator — not accepted.' },
  { name: 'IndustryNet', domain: 'industrynet.com', category: 'prohibited', notes: 'Third-party directory — not accepted.' },

  // ⚠️ Neutral Sources
  { name: 'Apollo', domain: 'apollo.io', category: 'neutral', notes: 'Supporting reference only. Cannot be sole basis for validation.' },
  { name: 'PitchBook', domain: 'pitchbook.com', category: 'neutral', notes: 'Supporting reference only.' },
  { name: 'Growjo', domain: 'growjo.com', category: 'neutral', notes: 'Supporting reference only.' },
  { name: 'LeadIQ', domain: 'leadiq.com', category: 'neutral', notes: 'Supporting reference only.' },
  { name: 'Salesintel', domain: 'salesintel.io', category: 'neutral', notes: 'Supporting reference only.' },
  { name: 'Datanyze', domain: 'datanyze.com', category: 'neutral', notes: 'Supporting reference only.' },
  { name: 'Hunter.io', domain: 'hunter.io', category: 'neutral', notes: 'Supporting reference only.' },
  { name: 'The Org', domain: 'theorg.com', category: 'neutral', notes: 'Supporting reference only.' },
  { name: 'Endole', domain: 'endole.co.uk', category: 'neutral', notes: 'Supporting reference only.' },
  { name: 'Investopedia', domain: 'investopedia.com', category: 'neutral', notes: 'Supporting reference only.' },
  { name: '6sense', domain: '6sense.com', category: 'neutral', notes: 'Supporting reference only.' },
];

export function isProhibitedSource(url: string): boolean {
  const prohibited = SOURCE_LIST.filter(s => s.category === 'prohibited' && s.domain);
  return prohibited.some(s => url.toLowerCase().includes(s.domain!));
}

export function isApprovedSource(url: string): boolean {
  const approved = SOURCE_LIST.filter(s => s.category === 'approved' && s.domain);
  return approved.some(s => url.toLowerCase().includes(s.domain!));
}

export function classifySource(url: string): SourceCategory {
  if (isProhibitedSource(url)) return 'prohibited';
  if (isApprovedSource(url)) return 'approved';
  return 'neutral';
}
