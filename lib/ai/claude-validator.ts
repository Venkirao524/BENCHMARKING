import { spawn } from 'child_process';
import type { FieldValidation } from '@/lib/types/common';
import type { AccountInput } from '@/lib/types/account';
import type { ContactInput } from '@/lib/types/contact';

const CLAUDE_MODEL = process.env.CLAUDE_MODEL || 'sonnet';

const ACCOUNT_SYSTEM_PROMPT = `You are a B2B Account Data Validation expert. Validate company/account records against approved data sources.

STATUS LABELS (use EXACTLY these): Correct, Incorrect, Null, Not Found

APPROVED SOURCES ONLY: Company Official Website, Annual Reports, GOV.UK/Government Registries, SAM.gov, SEC Filings, WSJ, Forbes, Financial Times, Macrotrends, Marketscreener, Press Releases (≤2 years).

PROHIBITED SOURCES (NEVER use): ZoomInfo, RocketReach, LinkedIn (for company data), D&B, Yelp, Wikipedia, ChatGPT, Manta, BBB, CorporateOfficeHQ, CBInsights.

FIELD TOLERANCES: Employee Count ±20% (large), ±25% (small). Revenue ±15-20%. Address partial mismatch = entire block Incorrect.

SPECIAL: Acquired but operating under original name = Name Correct. Public = has own Ticker. PE firms are NOT Global Parent. Revenue in USD thousands.

Show your research step by step as you validate each field. Then at the very end, output the final JSON result wrapped in <JSON_RESULT></JSON_RESULT> tags.`;

const CONTACT_SYSTEM_PROMPT = `You are a Contact/Executive Data Validation expert. Validate contact records using LinkedIn data and approved sources.

STATUS LABELS (use EXACTLY these): Correct, Incorrect, Null, Not Found

8 MANDATORY RULES:
1. Past LinkedIn role = Incorrect, NOT "Not Found"
2. Not Found ONLY when NO source exists
3. Official Website found means NOT "Not Found"
4. Employment Incorrect then Title/Email also Incorrect
5. Past employment is NOT current
6. Correct employment needs recent source (<1 year)
7. Official Website overrides LinkedIn
8. Third-party sources CANNOT validate employment as Correct

Show your research step by step. Then output the final JSON result wrapped in <JSON_RESULT></JSON_RESULT> tags.`;

export interface AccountValidationResult {
  companyIdentity: {
    isActive: boolean;
    isAcquired: boolean;
    acquiredType: string;
    notes: string;
  };
  fieldValidations: FieldValidation[];
  overallNotes: string;
  sourceAuditPassed: boolean;
  sourceAuditNotes: string;
}

export interface ContactValidationResult {
  fieldValidations: FieldValidation[];
  consistencyCheck: {
    passed: boolean;
    issues: string[];
  };
  overallNotes: string;
}

/**
 * Run Claude CLI with streaming output.
 * Uses spawn with shell:true and writes prompt to stdin.
 * This works reliably on Windows without path/quoting issues.
 */
function runClaudeCLIStreaming(
  systemPrompt: string,
  userMessage: string,
  onChunk: (text: string) => void,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const fullPrompt = `${systemPrompt}\n\n---\n\n${userMessage}`;

    console.log(`[Claude CLI] Spawning (${fullPrompt.length} chars via stdin)...`);

    const proc = spawn('claude', [
      '-p',
      '--model', CLAUDE_MODEL,
      '--output-format', 'text',
      '--dangerously-skip-permissions',
    ], {
      stdio: ['pipe', 'pipe', 'pipe'],
      shell: true,
    });

    let stdout = '';
    let stderr = '';

    proc.stdout.on('data', (data: Buffer) => {
      const text = data.toString();
      stdout += text;
      const lines = text.split('\n');
      for (const line of lines) {
        if (line.trim()) {
          onChunk(line.trim());
        }
      }
    });

    proc.stderr.on('data', (data: Buffer) => {
      const text = data.toString();
      stderr += text;
      // Filter out deprecation warnings and noise
      if (!text.includes('DEP0190') && !text.includes('DeprecationWarning') && text.trim()) {
        onChunk(`[info] ${text.trim()}`);
      }
    });

    proc.on('close', (code) => {
      console.log(`[Claude CLI] Exit ${code}, stdout: ${stdout.length} chars`);
      if (code !== 0 && !stdout.trim()) {
        reject(new Error(`Claude CLI exit ${code}: ${stderr.slice(0, 500)}`));
      } else {
        resolve(stdout.trim());
      }
    });

    proc.on('error', (err) => {
      reject(new Error(`Claude CLI spawn error: ${err.message}`));
    });

    // Write prompt to stdin and close it
    proc.stdin.write(fullPrompt);
    proc.stdin.end();

    // 5 min timeout
    setTimeout(() => {
      try { proc.kill(); } catch {}
      if (stdout.trim()) resolve(stdout.trim());
      else reject(new Error('Claude CLI timed out after 5 minutes'));
    }, 300000);
  });
}

function extractJsonArray(text: string): any[] {
  const tagMatch = text.match(/<JSON_RESULT>([\s\S]*?)<\/JSON_RESULT>/);
  if (tagMatch) {
    try {
      const parsed = JSON.parse(tagMatch[1].trim());
      return Array.isArray(parsed) ? parsed : [parsed];
    } catch {}
  }

  try {
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) return parsed;
    if (parsed && typeof parsed === 'object') return [parsed];
  } catch {}

  const arrayMatch = text.match(/\[[\s\S]*\]/);
  if (arrayMatch) {
    try { return JSON.parse(arrayMatch[0]); } catch {}
  }

  const fenceMatch = text.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
  if (fenceMatch) {
    try {
      const parsed = JSON.parse(fenceMatch[1].trim());
      return Array.isArray(parsed) ? parsed : [parsed];
    } catch {}
  }

  const objMatch = text.match(/\{[\s\S]*\}/);
  if (objMatch) {
    try { return [JSON.parse(objMatch[0])]; } catch {}
  }

  console.error('[Claude CLI] JSON parse failed. First 300 chars:', text.slice(0, 300));
  throw new Error('Could not parse JSON from Claude CLI response');
}

function extractJsonObject(text: string): any {
  const tagMatch = text.match(/<JSON_RESULT>([\s\S]*?)<\/JSON_RESULT>/);
  if (tagMatch) { try { return JSON.parse(tagMatch[1].trim()); } catch {} }
  try { return JSON.parse(text); } catch {}
  const fenceMatch = text.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
  if (fenceMatch) { try { return JSON.parse(fenceMatch[1].trim()); } catch {} }
  const objMatch = text.match(/\{[\s\S]*\}/);
  if (objMatch) { try { return JSON.parse(objMatch[0]); } catch {} }
  throw new Error('Could not parse JSON object');
}

export async function validateAccountBatch(
  accounts: AccountInput[],
  sourceData: Record<string, any>[],
  onProgress?: (text: string) => void,
): Promise<AccountValidationResult[]> {
  const userMessage = JSON.stringify({
    task: 'Validate these account records. Research each company using web search. Show your work step by step. Then output final JSON array wrapped in <JSON_RESULT></JSON_RESULT> tags. Each item: {companyIdentity: {isActive, isAcquired, acquiredType, notes}, fieldValidations: [{field, status, inputValue, actualValue, updatedValue, percentDifference, source: {url, name, type}, reasoning, ruleApplied, confidence}], overallNotes, sourceAuditPassed, sourceAuditNotes}',
    accounts: accounts.map((acc, i) => ({
      index: i,
      input: acc,
      sourceData: sourceData[i] || {},
    })),
  });

  console.log(`[Account Validator] Validating ${accounts.length} accounts...`);
  const response = await runClaudeCLIStreaming(
    ACCOUNT_SYSTEM_PROMPT,
    userMessage,
    (chunk) => onProgress?.(chunk),
  );
  return extractJsonArray(response);
}

export async function validateContactBatch(
  contacts: ContactInput[],
  linkedinData: Record<string, any>[],
  sourceData: Record<string, any>[],
  onProgress?: (text: string) => void,
): Promise<ContactValidationResult[]> {
  const userMessage = JSON.stringify({
    task: 'Validate these contact records. Research each contact. Show your work step by step. Then output final JSON array wrapped in <JSON_RESULT></JSON_RESULT> tags. Each item: {fieldValidations: [{field, status, inputValue, actualValue, updatedValue, source: {url, name, type}, reasoning, ruleApplied, confidence}], consistencyCheck: {passed, issues}, overallNotes}',
    contacts: contacts.map((contact, i) => ({
      index: i,
      input: contact,
      linkedinData: linkedinData[i] || {},
      sourceData: sourceData[i] || {},
    })),
  });

  console.log(`[Contact Validator] Validating ${contacts.length} contacts...`);
  const response = await runClaudeCLIStreaming(
    CONTACT_SYSTEM_PROMPT,
    userMessage,
    (chunk) => onProgress?.(chunk),
  );
  return extractJsonArray(response);
}

export async function validateSingleField(
  field: string,
  inputValue: any,
  sourceData: any,
  context: string,
): Promise<FieldValidation> {
  const systemPrompt = 'You are a data validation expert. Research and respond. Put JSON result in <JSON_RESULT> tags.';
  const userMessage = JSON.stringify({
    task: `Validate field "${field}". Return: {field, status, inputValue, actualValue, updatedValue, percentDifference, reasoning, ruleApplied, confidence}`,
    inputValue, sourceData, context,
  });
  const response = await runClaudeCLIStreaming(systemPrompt, userMessage, () => {});
  return extractJsonObject(response);
}
