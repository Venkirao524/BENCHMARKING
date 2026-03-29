export interface ContactFieldRule {
  field: string;
  description: string;
  correctCriteria: string;
  incorrectCriteria: string;
  nullCriteria?: string;
  notFoundCriteria: string;
  specialNotes: string[];
}

export const CONTACT_FIELD_RULES: ContactFieldRule[] = [
  {
    field: 'LinkedIn Status',
    description: 'Validation of LinkedIn profile URL and activity',
    correctCriteria: 'US: connections > 20; Non-US: connections > 10.',
    incorrectCriteria: 'US: < 20 connections; Non-US: < 10; or original URL broken but new one found.',
    nullCriteria: 'No LinkedIn in input data, but a new URL was found.',
    notFoundCriteria: 'No LinkedIn URL could be found for this person.',
    specialNotes: [
      'Two-Signal Rule: URL confirmed only when web search AND browser both agree.',
      'Web search alone is NEVER enough to confirm a URL is live.',
      'If original URL broken and Tier 2 found new URL → Status = Incorrect (input was invalid).',
    ],
  },
  {
    field: 'First Name / Last Name',
    description: 'Contact name validation',
    correctCriteria: 'Name matches what\'s in the source URL/profile (abbreviations accepted).',
    incorrectCriteria: 'Name does not match the source URL.',
    nullCriteria: 'No name in raw data, but name was found in source.',
    notFoundCriteria: 'No name details found anywhere (extremely rare).',
    specialNotes: [
      'Abbreviations are acceptable (Bob = Robert, Liz = Elizabeth).',
    ],
  },
  {
    field: 'Job Title',
    description: 'Current job title validation',
    correctCriteria: 'Title matches input data OR matches external source (articles/reports).',
    incorrectCriteria: 'Title does not match input data or external source.',
    nullCriteria: 'No title in raw data, but title found in source.',
    notFoundCriteria: 'No title details found.',
    specialNotes: [],
  },
  {
    field: 'Employment Status',
    description: 'Whether the person currently works at the specified company',
    correctCriteria: 'Person is currently working at the specified company.',
    incorrectCriteria: 'Person left the company, retired, deceased, or changed designation.',
    notFoundCriteria: 'No details found anywhere.',
    specialNotes: [
      'Contractual, self-employed, and freelance roles must NOT be marked as permanent employment.',
      'Retired executives → Employment Status = Incorrect.',
    ],
  },
  {
    field: 'Email Status',
    description: 'Email validity based on employment',
    correctCriteria: 'Person is currently at the company AND Gmail bounce test successful.',
    incorrectCriteria: 'Person has left the company, is retired, or is deceased.',
    notFoundCriteria: 'No email information available.',
    specialNotes: [],
  },
];

export const MANDATORY_BUSINESS_RULES = [
  {
    id: 1,
    title: 'Outdated/Past LinkedIn ≠ Not Found',
    description: 'If LinkedIn shows a past role, mark Employment as Incorrect, not Not Found. "Not Found" means NO source exists at all.',
  },
  {
    id: 2,
    title: 'Not Found Only When No Source Exists',
    description: 'Use Not Found only when there is no LinkedIn, no external source, and no historical evidence whatsoever.',
  },
  {
    id: 3,
    title: 'Official Website Found ≠ Not Found',
    description: 'If the person\'s employment is on the company\'s official website, you must not mark it as Not Found.',
  },
  {
    id: 4,
    title: 'Do Not Mix Validity Across Fields',
    description: 'If Employment = Incorrect, then Title/Email must also be Incorrect. Never have Employment = Not Found but Name/Title = Correct.',
  },
  {
    id: 5,
    title: 'Past Employment Must Not Be Treated as Current',
    description: 'If LinkedIn or articles show past roles with end dates, Employment must be marked Incorrect.',
  },
  {
    id: 6,
    title: 'Source Recency Is Mandatory',
    description: 'Employment marked Correct must have a recent source (ideally within past 1 year). Old articles cannot validate current employment.',
  },
  {
    id: 7,
    title: 'Official Website Overrides LinkedIn',
    description: 'If the company\'s official website confirms employment, use it as primary source over LinkedIn.',
  },
  {
    id: 8,
    title: 'Third-Party Sources ≠ Employment Validation',
    description: 'Employment must NEVER be marked Correct using third-party databases. If no official source exists, mark Not Found.',
  },
];

export const LINKEDIN_VALIDATION_TIERS = [
  {
    tier: 1,
    title: 'LinkedIn URL Validated as Active → Scrape via Browser',
    description: 'For contacts with active LinkedIn URLs, scrape via Playwright browser.',
    steps: [
      'Navigate to the exact profile URL',
      'Extract: Name, Headline, Connection count, Experience, Company',
      'Validate connection count (US >20, Non-US >10)',
      'Record the live data',
    ],
  },
  {
    tier: 2,
    title: 'No LinkedIn URL OR Broken URL → Search & Update',
    description: 'Search for replacement LinkedIn URL via Google/Bing.',
    steps: [
      'Google search: site:linkedin.com/in/ "[Name]" "[Company]"',
      'If found → write new URL to Smarketers Updated column',
      'Validate new URL via browser (same as Tier 1)',
      'If not found → try LinkedIn in-app search',
    ],
  },
  {
    tier: 3,
    title: 'LinkedIn Not Found → Use Approved Sources',
    description: 'Search company website, annual reports, WSJ, Forbes, FT.',
    steps: [
      'Check company official website first',
      'Check annual reports, WSJ, Forbes, FT, Marketscreener',
      'NEVER use blacklisted sources',
      'Set LinkedIn Status = Not Found',
    ],
  },
];

export const CONSISTENCY_CHECKS = [
  'If Employment Status = Incorrect → Job Title Status, Email Status must also = Incorrect.',
  'If Employment Status = Not Found → all other fields must also = Not Found.',
  'If contact has changed company → Current Employment, Job Title, and Email all = Incorrect.',
  'Contractual, self-employed, and freelance roles must NOT be marked as permanent employment.',
  'Retired executives → Employment Status = Incorrect.',
  'LinkedIn profiles with no connection count AND no employment timelines AND employment year outdated by > 5 years → treat as unvalidated.',
];

export const COMMENT_TEMPLATES = {
  linkedinVerified: 'LinkedIn URL verified from browser. {connections} connections. Profile is active.',
  linkedinFound: 'LinkedIn URL found by Smarketers and verified via browser.',
  linkedinBrokenNewFound: 'Original LinkedIn URL broken (404); new URL found and verified via browser.',
  linkedinBrokenNotFound: 'Original LinkedIn URL broken (404); no replacement URL found.',
  nameFromLinkedin: 'Executive name verified from LinkedIn.',
  nameFromWebsite: 'Executive name updated from Website.',
  titleFromLinkedin: 'Executive job title verified from LinkedIn.',
  employmentFromLinkedin: 'Current Employment verified from LinkedIn.',
  employmentFromWebsite: 'Current Employment verified from website.',
  employmentIncorrect: 'Executive has left the company / past role confirmed.',
  notFound: 'Executive details not found in any available source.',
};
