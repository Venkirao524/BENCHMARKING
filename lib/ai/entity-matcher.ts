// NLP Entity Matching using cosine similarity
// Uses string-based matching and common name dictionaries

// Common name variants dictionary
const NAME_VARIANTS: Record<string, string[]> = {
  'robert': ['bob', 'rob', 'bobby', 'robbie'],
  'william': ['bill', 'will', 'billy', 'willy', 'liam'],
  'richard': ['dick', 'rick', 'rich', 'ricky'],
  'james': ['jim', 'jimmy', 'jamie'],
  'john': ['jack', 'johnny', 'jon'],
  'thomas': ['tom', 'tommy'],
  'elizabeth': ['liz', 'lizzy', 'beth', 'betty', 'eliza'],
  'katherine': ['kate', 'kathy', 'katie', 'kat', 'cathy'],
  'margaret': ['maggie', 'meg', 'peggy', 'marge'],
  'jennifer': ['jenny', 'jen'],
  'michael': ['mike', 'mikey'],
  'christopher': ['chris'],
  'matthew': ['matt'],
  'nicholas': ['nick', 'nicky'],
  'alexander': ['alex'],
  'daniel': ['dan', 'danny'],
  'anthony': ['tony'],
  'joseph': ['joe', 'joey'],
  'andrew': ['andy', 'drew'],
  'benjamin': ['ben'],
  'samuel': ['sam', 'sammy'],
  'david': ['dave', 'davey'],
  'edward': ['ed', 'eddie', 'ted', 'teddy'],
  'charles': ['charlie', 'chuck'],
  'patrick': ['pat', 'paddy'],
  'stephen': ['steve', 'steven'],
  'lawrence': ['larry'],
  'raymond': ['ray'],
  'timothy': ['tim', 'timmy'],
  'gregory': ['greg'],
  'donald': ['don', 'donny'],
  'ronald': ['ron', 'ronny'],
  'kenneth': ['ken', 'kenny'],
  'phillip': ['phil'],
  'eugene': ['gene'],
  'gerald': ['gerry', 'jerry'],
  'frederick': ['fred', 'freddy'],
  'leonard': ['len', 'lenny'],
  'harold': ['harry', 'hal'],
  'theodore': ['theo', 'ted'],
  'susanna': ['sue', 'suzy', 'susan'],
  'patricia': ['pat', 'patty', 'trish'],
  'barbara': ['barb', 'barbie'],
  'dorothy': ['dot', 'dotty'],
  'virginia': ['ginny'],
  'deborah': ['debbie', 'deb'],
  'rebecca': ['becky', 'becca'],
  'victoria': ['vicky', 'tori'],
  'alexandra': ['alex', 'alexa'],
  'christina': ['chris', 'tina'],
  'catherine': ['cathy', 'cat', 'kate'],
};

// Company name abbreviation mappings
const COMPANY_ABBREVIATIONS: Record<string, string[]> = {
  'international business machines': ['ibm'],
  'hewlett packard': ['hp'],
  'general electric': ['ge'],
  'at&t': ['american telephone and telegraph'],
  'jpmorgan chase': ['jp morgan', 'jpm', 'jpmorgan'],
  'goldman sachs': ['gs'],
  'bank of america': ['bofa', 'boa'],
  'johnson & johnson': ['j&j', 'jnj'],
  'procter & gamble': ['p&g', 'pg'],
  'united parcel service': ['ups'],
  'federal express': ['fedex'],
  'international': ['intl', "int'l"],
  'incorporated': ['inc', 'inc.'],
  'corporation': ['corp', 'corp.'],
  'company': ['co', 'co.'],
  'limited': ['ltd', 'ltd.'],
  'associates': ['assoc', 'assoc.'],
  'technologies': ['tech'],
  'solutions': ['soln', 'solns'],
  'services': ['svc', 'svcs'],
  'manufacturing': ['mfg'],
  'management': ['mgmt'],
  'development': ['dev'],
  'enterprises': ['ent'],
  'partners': ['ptnrs'],
};

// Compute Levenshtein distance
function levenshteinDistance(a: string, b: string): number {
  const matrix: number[][] = [];
  for (let i = 0; i <= b.length; i++) matrix[i] = [i];
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b[i - 1] === a[j - 1]) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  return matrix[b.length][a.length];
}

// Normalized similarity score (0-1)
function stringSimilarity(a: string, b: string): number {
  const aLower = a.toLowerCase().trim();
  const bLower = b.toLowerCase().trim();
  if (aLower === bLower) return 1;

  const maxLen = Math.max(aLower.length, bLower.length);
  if (maxLen === 0) return 1;

  const distance = levenshteinDistance(aLower, bLower);
  return 1 - distance / maxLen;
}

// Jaccard similarity on word sets
function jaccardSimilarity(a: string, b: string): number {
  const setA = new Set(a.toLowerCase().split(/\s+/));
  const setB = new Set(b.toLowerCase().split(/\s+/));

  const intersection = new Set([...setA].filter(x => setB.has(x)));
  const union = new Set([...setA, ...setB]);

  return union.size === 0 ? 0 : intersection.size / union.size;
}

// Normalize company name for comparison
function normalizeCompanyName(name: string): string {
  let normalized = name.toLowerCase().trim();

  // Remove common suffixes
  const suffixes = ['inc.', 'inc', 'llc', 'ltd.', 'ltd', 'corp.', 'corp', 'co.', 'co',
    'plc', 'l.p.', 'lp', 'n.a.', 'n.v.', 'sa', 's.a.', 'ag', 'gmbh', 'pty',
    'limited', 'incorporated', 'corporation', 'company'];

  for (const suffix of suffixes) {
    const regex = new RegExp(`\\b${suffix.replace('.', '\\.')}\\s*$`, 'i');
    normalized = normalized.replace(regex, '').trim();
  }

  // Remove punctuation
  normalized = normalized.replace(/[.,\-&'"""'']/g, ' ').replace(/\s+/g, ' ').trim();

  return normalized;
}

// Check if two company names refer to the same entity
export function matchCompanyNames(name1: string, name2: string): {
  isMatch: boolean;
  confidence: number;
  method: string;
} {
  const norm1 = normalizeCompanyName(name1);
  const norm2 = normalizeCompanyName(name2);

  // Exact match after normalization
  if (norm1 === norm2) {
    return { isMatch: true, confidence: 1.0, method: 'exact_normalized' };
  }

  // Check abbreviation mappings
  for (const [full, abbrevs] of Object.entries(COMPANY_ABBREVIATIONS)) {
    if ((norm1.includes(full) && abbrevs.some(a => norm2.includes(a))) ||
        (norm2.includes(full) && abbrevs.some(a => norm1.includes(a)))) {
      return { isMatch: true, confidence: 0.95, method: 'abbreviation_match' };
    }
  }

  // String similarity
  const editSimilarity = stringSimilarity(norm1, norm2);
  if (editSimilarity > 0.85) {
    return { isMatch: true, confidence: editSimilarity, method: 'edit_distance' };
  }

  // Jaccard word similarity
  const jaccard = jaccardSimilarity(norm1, norm2);
  if (jaccard > 0.7) {
    return { isMatch: true, confidence: jaccard, method: 'jaccard_words' };
  }

  // Combined score
  const combined = editSimilarity * 0.6 + jaccard * 0.4;
  if (combined > 0.75) {
    return { isMatch: true, confidence: combined, method: 'combined' };
  }

  return { isMatch: false, confidence: combined, method: 'no_match' };
}

// Check if two person names refer to the same person
export function matchPersonNames(
  firstName1: string, lastName1: string,
  firstName2: string, lastName2: string
): { isMatch: boolean; confidence: number; method: string } {
  const fn1 = firstName1.toLowerCase().trim();
  const fn2 = firstName2.toLowerCase().trim();
  const ln1 = lastName1.toLowerCase().trim();
  const ln2 = lastName2.toLowerCase().trim();

  // Last name must match (with tolerance)
  const lastNameSim = stringSimilarity(ln1, ln2);
  if (lastNameSim < 0.8) {
    return { isMatch: false, confidence: lastNameSim * 0.5, method: 'last_name_mismatch' };
  }

  // Exact first name match
  if (fn1 === fn2) {
    return { isMatch: true, confidence: 1.0, method: 'exact' };
  }

  // Check name variants
  for (const [formal, variants] of Object.entries(NAME_VARIANTS)) {
    const allNames = [formal, ...variants];
    if (allNames.includes(fn1) && allNames.includes(fn2)) {
      return { isMatch: true, confidence: 0.95, method: 'name_variant' };
    }
  }

  // Initial match (e.g., "J." matches "John")
  if (fn1.length === 1 || fn2.length === 1 || fn1.endsWith('.') || fn2.endsWith('.')) {
    const initial1 = fn1.charAt(0);
    const initial2 = fn2.charAt(0);
    if (initial1 === initial2) {
      return { isMatch: true, confidence: 0.8, method: 'initial_match' };
    }
  }

  // Edit distance on first name
  const firstNameSim = stringSimilarity(fn1, fn2);
  if (firstNameSim > 0.8) {
    return { isMatch: true, confidence: firstNameSim * 0.9, method: 'edit_distance' };
  }

  return { isMatch: false, confidence: firstNameSim * 0.5, method: 'no_match' };
}

// Normalize and match job titles
export function matchJobTitles(title1: string, title2: string): {
  isMatch: boolean;
  confidence: number;
} {
  const TITLE_ABBREVIATIONS: Record<string, string[]> = {
    'chief executive officer': ['ceo'],
    'chief technology officer': ['cto'],
    'chief financial officer': ['cfo'],
    'chief operating officer': ['coo'],
    'chief information officer': ['cio'],
    'chief marketing officer': ['cmo'],
    'chief revenue officer': ['cro'],
    'chief product officer': ['cpo'],
    'vice president': ['vp', 'v.p.'],
    'senior vice president': ['svp', 'sr. vp', 'sr vp'],
    'executive vice president': ['evp'],
    'director': ['dir', 'dir.'],
    'senior director': ['sr. director', 'sr director'],
    'manager': ['mgr'],
    'senior manager': ['sr. manager', 'sr manager'],
    'engineering': ['eng', 'eng.'],
    'information technology': ['it', 'i.t.'],
    'human resources': ['hr', 'h.r.'],
    'business development': ['biz dev', 'bd'],
    'research and development': ['r&d', 'r & d'],
  };

  let t1 = title1.toLowerCase().trim();
  let t2 = title2.toLowerCase().trim();

  if (t1 === t2) return { isMatch: true, confidence: 1.0 };

  // Expand abbreviations
  for (const [full, abbrevs] of Object.entries(TITLE_ABBREVIATIONS)) {
    for (const abbrev of abbrevs) {
      t1 = t1.replace(new RegExp(`\\b${abbrev.replace('.', '\\.')}\\b`, 'g'), full);
      t2 = t2.replace(new RegExp(`\\b${abbrev.replace('.', '\\.')}\\b`, 'g'), full);
    }
  }

  if (t1 === t2) return { isMatch: true, confidence: 0.95 };

  const similarity = stringSimilarity(t1, t2);
  const jaccard = jaccardSimilarity(t1, t2);
  const combined = similarity * 0.5 + jaccard * 0.5;

  return { isMatch: combined > 0.7, confidence: combined };
}
