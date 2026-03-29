export interface FieldRule {
  field: string;
  description: string;
  correctCriteria: string;
  incorrectCriteria: string;
  nullCriteria: string;
  notFoundCriteria: string;
  tolerance?: string;
  specialNotes: string[];
}

export const ACCOUNT_FIELD_RULES: FieldRule[] = [
  {
    field: 'Company Legal Name',
    description: 'The official registered name of the company',
    correctCriteria: 'Full form equals abbreviated form of the same entity. If acquired but operating under original name → Correct.',
    incorrectCriteria: 'Merged/Rebranded/Acquired with closed operations under old name.',
    nullCriteria: 'Name missing in extracted data but can be found.',
    notFoundCriteria: 'Name not available in any source — but only if Business Status also cannot be confirmed.',
    specialNotes: [
      'Legal suffix removed: If record had suffix and you provided name without it, revalidate.',
      'Legal suffix added: If you identified a suffix not previously in record, mark Correct.',
      'Not Found + suffix in name: Search country registries before giving up.',
      'Consistency rule: If Business Status is confirmed, Legal Name cannot be Not Found.',
    ],
  },
  {
    field: 'Company Type',
    description: 'Private / Public / Organization / Government classification',
    correctCriteria: 'Properly identified. Public = has Ticker Symbol or is stock-listed for the entity itself.',
    incorrectCriteria: 'Public labelled as Private or vice versa. LLP/LLC ≠ Public.',
    nullCriteria: 'Type missing in extracted data but can be determined.',
    notFoundCriteria: 'Cannot determine type from any approved source.',
    specialNotes: [
      'Private/Ltd/LLP/LLC/NPO/Organization are the same classification.',
      'If parent is public but entity has no independent listing, it is Private.',
      'Organization = Non-Profit/Profit Org. Government = under government jurisdiction.',
    ],
  },
  {
    field: 'Operating Status',
    description: 'Whether the company is currently active and operating',
    correctCriteria: 'Company currently active and operating.',
    incorrectCriteria: 'Company is dissolved / forfeited / bankrupt / no longer active / merged into new entity.',
    nullCriteria: 'Status missing in data but can be confirmed.',
    notFoundCriteria: 'Cannot determine status from any approved source.',
    specialNotes: [],
  },
  {
    field: 'Employee Count',
    description: 'Number of full-time/permanent employees',
    correctCriteria: 'Difference ≤ 10–20% for larger figures, ≤ 25% for smaller figures.',
    incorrectCriteria: 'Difference > 20%.',
    nullCriteria: 'Count missing in data but can be found.',
    notFoundCriteria: 'Missing for subsidiaries or cannot be found after thorough research.',
    tolerance: '±20% (large), ±25% (small)',
    specialNotes: [
      'Only count full-time/permanent employees.',
      'Never use parent company data for a subsidiary.',
    ],
  },
  {
    field: 'Revenue (USD 000s)',
    description: 'Company revenue in US dollars (thousands)',
    correctCriteria: 'Difference ≤ 15–20% (context-dependent).',
    incorrectCriteria: 'Difference > 20%.',
    nullCriteria: 'Revenue missing in data but can be found.',
    notFoundCriteria: 'Revenue cannot be found in any approved source.',
    tolerance: '±15-20%',
    specialNotes: [
      'Only use Revenue (not Net Profit, Net Income, Net Sales).',
      'Always convert to USD.',
      'Use TTM if quarterly data available; otherwise use net sales from annual report.',
      'For public companies: validate from SEC Filings first.',
      'For government entities: check state transparency portals.',
    ],
  },
  {
    field: 'Address',
    description: 'Company headquarters address (street, city, state, zip, country)',
    correctCriteria: 'Confirmed on official website, annual report, or article.',
    incorrectCriteria: 'Registered address has changed/moved. Partial mismatch (Street ≠) → entire address block Incorrect.',
    nullCriteria: 'Address missing in extracted data but confirmable.',
    notFoundCriteria: 'Address cannot be found in any approved source.',
    specialNotes: [
      'Partial address mismatch marks the entire address block as Incorrect.',
    ],
  },
  {
    field: 'Industry',
    description: 'Industry classification of the company',
    correctCriteria: 'Falls under the same primary or secondary category.',
    incorrectCriteria: 'No relation between the listed industry and the actual one.',
    nullCriteria: 'Industry missing in data but can be determined.',
    notFoundCriteria: 'Cannot determine industry from any approved source.',
    specialNotes: [
      'Always refer to the database\'s defined industry category first.',
    ],
  },
  {
    field: 'Parent Structure',
    description: 'Global Parent / Subsidiary / Independent / Regulatory Authority',
    correctCriteria: 'Correctly identified parent/subsidiary/independent relationship.',
    incorrectCriteria: 'Wrong classification of parent structure.',
    nullCriteria: 'Parent info missing in data but can be found.',
    notFoundCriteria: 'No information available.',
    specialNotes: [
      'Global Parent: Has one or more subsidiaries.',
      'Subsidiary: Operates under another company. Schools/cities/universities under State = Subsidiary.',
      'Independent: No subsidiaries AND no parent authority.',
      'Regulatory Authority: Falls under centralized government jurisdiction.',
      'Private Equity firms are NOT considered as Global Parent.',
      'Always include parent company name in output.',
    ],
  },
  {
    field: 'Website',
    description: 'Company website URL',
    correctCriteria: 'URL is working and belongs to the company. Different URLs redirecting to same site = Correct.',
    incorrectCriteria: 'Company no longer exists under this URL, or operates under a new name.',
    nullCriteria: 'Website missing in data but can be found.',
    notFoundCriteria: 'Website not accessible even with VPN.',
    specialNotes: [
      'If domain redirects to parent domain, check for dedicated company page on new domain.',
    ],
  },
];

export const SPECIAL_SCENARIOS = [
  {
    title: 'Mergers',
    description: 'When two companies merge into a new entity',
    rules: [
      'If merged under a new name → old company name is Incorrect.',
      'Operating status = Incorrect (merged).',
      'All fields should reference the new merged entity if the old no longer exists.',
    ],
  },
  {
    title: 'Acquisitions',
    description: 'When a company is acquired by another',
    rules: [
      'If acquired but still operating under original name → Name is Correct.',
      'If acquired and operations closed under old name → Name is Incorrect.',
      'Mark "is company acquired" = Yes and ACQUIRED TYPE = Acquired.',
    ],
  },
  {
    title: 'Rebranding',
    description: 'When a company changes its name/brand',
    rules: [
      'Old name → Incorrect if company now operates under new name.',
      'Mark ACQUIRED TYPE = Rebranded.',
    ],
  },
  {
    title: 'Dissolved Entities',
    description: 'Companies that no longer exist',
    rules: [
      'Operating Status = Incorrect.',
      'Most other fields may be marked Not Found if no current data exists.',
    ],
  },
  {
    title: 'Government/Educational Entities',
    description: 'Government bodies, schools, universities',
    rules: [
      'Schools/cities/universities under State jurisdiction = Subsidiary.',
      'Central government entities = Regulatory Authority.',
      'Use state transparency portals for revenue data.',
    ],
  },
];

export const MANDATORY_SOURCE_AUDIT = {
  partA: {
    title: 'Prohibited Source Check',
    description: 'Scan every source URL against the prohibited list. Replace with approved source or mark Not Found.',
  },
  partB: {
    title: 'Neutral/Caution Source Check',
    description: 'Check neutral sources. If only evidence comes from neutral source, corroborate with approved source or mark Not Found.',
  },
  partC: {
    title: 'Live URL Verification',
    description: 'Confirm every source URL loads and returns expected content. Handle domain migrations and changed slugs.',
  },
};
