import type { DocumentCategory, ExtractedField, KeyDate, Priority } from './types';
import { cleanText, sentences, allDatesWithContext, parseDate } from './textUtils';

export interface DocTypeResult {
  type: string;
  category: DocumentCategory;
  confidence: number; // 0–1
  organization: string | null;
  docTitle: string | null;
  fields: ExtractedField[];
  warnings: string[];
}

interface TypeRule {
  type: string;
  category: DocumentCategory;
  /** each entry: [regex, weight] — weights sum toward confidence */
  signals: Array<[RegExp, number]>;
  /** all must match for a confident identity-type match */
  required?: RegExp[];
  extract?: (text: string) => ExtractedField[];
  suggestCategory?: (text: string) => Priority;
  warnings?: string[];
}

const AFTER_LABEL = (label: string) =>
  new RegExp(`${label}[:\\s]*([A-Za-z0-9 ,.'’\\-/]{2,60})`, 'i');

function grab(text: string, re: RegExp): string | null {
  const m = re.exec(text);
  return m && m[1] ? m[1].trim().replace(/\s{2,}/g, ' ') : null;
}

function firstDateNear(text: string, re: RegExp): string | null {
  const m = re.exec(text);
  if (!m) return null;
  return parseDate(text.slice(m.index, m.index + 60)) ?? parseDate(m[0]);
}

function money(text: string): string | null {
  const m =
    /(?:amount due|total amount|total due|grand total|total payable|balance due|amount payable|net payable|total)[:\s]*[₹$€]?\s*([\d,]+(?:\.\d{1,2})?)/i.exec(text) ??
    /[₹]\s?([\d,]+(?:\.\d{1,2})?)/.exec(text) ??
    /(?:[$€])\s?([\d,]+(?:\.\d{1,2})?)/.exec(text);
  return m ? m[1] : null;
}

function maskEvery4(value: string, keep = 4): string {
  const cleaned = value.replace(/\s+/g, '');
  if (cleaned.length <= keep) return cleaned;
  return '•'.repeat(Math.max(0, cleaned.length - keep)) + cleaned.slice(-keep);
}

// ---------- Sensitive-number helpers ----------

function panNumber(text: string): string | null {
  const labeled = grab(text, /\bPAN(?:\s*(?:no\.?|number))?\s*[:\-]?\s*([A-Z]{5}[0-9]{4}[A-Z])/i);
  if (labeled) return labeled.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const bare = /\b([A-Z]{3}[ABCFGHJLPT][A-Z][0-9]{4}[A-Z])\b/.exec(text);
  return bare ? bare[1] : null;
}

function aadhaarNumber(text: string): string | null {
  const labeled = grab(text, /\b(?:aadhaar|aadhar|uidai|uid)\s*(?:no\.?|number)?\s*[:\-]?\s*((?:\d[ \-]?){12})\b/i);
  if (labeled) {
    const digits = labeled.replace(/\D/g, '');
    if (digits.length === 12) return digits;
  }
  const bare = /\b(\d{4}\s\d{4}\s\d{4})\b/.exec(text);
  return bare ? bare[1].replace(/\D/g, '') : null;
}

function passportNumber(text: string): string | null {
  const labeled = grab(text, /\bpassport\s*(?:no\.?|number)?\s*[:\-]?\s*([A-Z][0-9]{7})\b/i);
  if (labeled) return labeled.toUpperCase();
  const bare = /\b([A-Z][0-9]{7})\b/.exec(text);
  return bare ? bare[1] : null;
}

function drivingLicenceNumber(text: string): string | null {
  const labeled = grab(text, /\b(?:driving\s*licen[cs]e|dl\s*no\.?|licence\s*no\.?)\s*[:\-]?\s*([A-Z]{2}[-\s]?\d{2}[-\s]?(?:\d{4,8}|\d{13,14}))\b/i);
  if (labeled) return labeled.toUpperCase().replace(/\s/g, '');
  const bare = /\b([A-Z]{2}[-\s]?\d{13,14})\b/.exec(text);
  return bare ? bare[1].replace(/\s/g, '') : null;
}

function nameAfter(text: string, label: string): string | null {
  const m = new RegExp(`${label}[:\\s\\/]*([A-Z][A-Za-z]+(?:\\s+[A-Z][A-Za-z]+){0,3})`).exec(text);
  return m ? m[1].trim() : null;
}

// ---------- Field extractors ----------

const extractIdentity = (idLabel: string) => (text: string): ExtractedField[] => {
  const fields: ExtractedField[] = [];
  const name = nameAfter(text, 'name') ?? nameAfter(text, /(?:father|mother)/i.source ? 'name' : 'name');
  const dob = firstDateNear(text, /\b(?:d\.?o\.?b\.?|date of birth|dob)\b[:\s]*/i);

  if (name) fields.push({ label: 'Name', value: name });
  if (dob) fields.push({ label: 'Date of birth', value: dob, sensitive: false });

  if (idLabel === 'PAN Card') {
    const pan = panNumber(text);
    if (pan) fields.push({ label: 'PAN number', value: maskEvery4(pan), sensitive: true });
  } else if (idLabel === 'Aadhaar Card') {
    const aadhaar = aadhaarNumber(text);
    if (aadhaar) {
      fields.push({ label: 'Aadhaar number', value: maskEvery4(aadhaar), sensitive: true, storedMasked: true });
    }
  } else if (idLabel === 'Passport') {
    const pn = passportNumber(text);
    if (pn) fields.push({ label: 'Passport number', value: maskEvery4(pn, 3), sensitive: true });
    const expiry = firstDateNear(text, /\b(?:date of expiry|expiry date|date of expir[ay]|valid (?:until|till)|valid up to)\b[:\s]*/i);
    if (expiry) fields.push({ label: 'Expiry date', value: expiry });
  } else if (idLabel === 'Driving Licence') {
    const dl = drivingLicenceNumber(text);
    if (dl) fields.push({ label: 'Licence number', value: maskEvery4(dl), sensitive: true });
    const expiry = firstDateNear(text, /\b(?:valid till|valid until|valid up to|date of expiry|expiry date|exp)\b[:\s]*/i);
    if (expiry) fields.push({ label: 'Valid until', value: expiry });
  } else if (idLabel === 'Voter ID') {
    const vid = grab(text, /\b(?:voter id|epic)\s*(?:no\.?|number)?\s*[:\-]?\s*([A-Z]{3}[0-9]{7})\b/i);
    if (vid) fields.push({ label: 'Voter ID number', value: maskEvery4(vid), sensitive: true });
  }

  return fields;
};

const extractFinancial = (text: string): ExtractedField[] => {
  const fields: ExtractedField[] = [];
  const amount = money(text);
  if (amount) fields.push({ label: 'Amount', value: amount });
  const invoiceNo = grab(text, /\b(?:invoice|bill|receipt)\s*(?:no\.?|number|#)\s*[:\-]?\s*([A-Z0-9\-\/]{3,20})/i);
  if (invoiceNo) fields.push({ label: 'Invoice number', value: invoiceNo });
  const due = firstDateNear(text, /\b(?:due date|payment due|pay by|due on)\b[:\s]*/i);
  if (due) fields.push({ label: 'Due date', value: due });
  const status = grab(text, /\b(payment status|status)\s*[:\-]?\s*(paid|unpaid|pending|overdue|partially paid)\b/i);
  if (status) fields.push({ label: 'Payment status', value: status.toLowerCase() });
  return fields;
};

const extractContract = (text: string): ExtractedField[] => {
  const fields: ExtractedField[] = [];
  const parties = text.match(/\b(?:between|by and between)\s+([A-Z][A-Za-z0-9 ,.&'-]{2,60}?)\s+(?:and|&)\s+([A-Z][A-Za-z0-9 ,.&'-]{2,60})/);
  if (parties) {
    fields.push({ label: 'Parties', value: `${parties[1].trim()} and ${parties[2].trim()}` });
  }
  const effective = firstDateNear(text, /\b(?:effective date|commencement date|start date)\b[:\s]*/i);
  if (effective) fields.push({ label: 'Effective date', value: effective });
  const renewal = grab(text, /\b(renew(?:al)?|terminat(?:e|ion) (?:notice|period))\b[^.]{0,80}?(\d{1,3}\s*(?:days|months|years))/i);
  if (renewal) fields.push({ label: 'Renewal / notice', value: renewal[2] ?? renewal[0] });
  return fields;
};

const extractMedical = (text: string): ExtractedField[] => {
  const fields: ExtractedField[] = [];
  const reportType = grab(text, /\b(?:report|result)\s*[:\-]?\s*([A-Z][A-Za-z ]{3,40})/i);
  if (reportType) fields.push({ label: 'Report type', value: reportType });
  const patient = nameAfter(text, 'patient');
  if (patient) fields.push({ label: 'Patient', value: patient });
  const doctor = grab(text, /\b(?:dr\.?|doctor)\s+([A-Z][A-Za-z]+(?:\s+[A-Z][A-Za-z]+)?)/);
  if (doctor) fields.push({ label: 'Doctor', value: doctor });
  return fields;
};

const extractNotice = (text: string): ExtractedField[] => {
  const fields: ExtractedField[] = [];
  const issuer = grab(text, /^([A-Z][A-Za-z0-9 ,&'-]{4,60}(?:university|college|institute|department|authority|ministry|office|board|commission|corporation|municipality))/m);
  if (issuer) fields.push({ label: 'Issuing organization', value: issuer.trim() });
  const ref = grab(text, /\b(?:ref(?:erence)?\s*(?:no\.?|number)?|memo)\s*[:\-]?\s*([A-Z0-9\-\/]{3,20})/i);
  if (ref) fields.push({ label: 'Reference number', value: ref });
  const deadline = firstDateNear(text, /\b(?:last date|deadline|submit (?:by|on or before)|on or before)\b[:\s]*/i);
  if (deadline) fields.push({ label: 'Deadline', value: deadline });
  return fields;
};

// ---------- Type rules ----------

const RULES: TypeRule[] = [
  {
    type: 'PAN Card',
    category: 'Identity',
    required: [/permanent account number/i, /\b[A-Z]{3}[ABCFGHJLPT][A-Z][0-9]{4}[A-Z]\b/],
    signals: [
      [/\bpan\b/i, 2],
      [/permanent account number/i, 3],
      [/\b(?:income tax|government of india|govt\.? of india)\b/i, 2],
      [/\b[A-Z]{3}[ABCFGHJLPT][A-Z][0-9]{4}[A-Z]\b/, 3],
      [/\bdate of birth\b/i, 1],
      [/\bfather'?s name\b/i, 1],
    ],
    extract: extractIdentity('PAN Card'),
    warnings: ['PAN numbers are masked by default and never stored in full.'],
  },
  {
    type: 'Aadhaar Card',
    category: 'Identity',
    required: [/\baadhaar\b|\baadhar\b|\buidai\b/i, /\b\d{4}\s?\d{4}\s?\d{4}\b/],
    signals: [
      [/\baadhaar\b|\baadhar\b/i, 3],
      [/\buidai\b/i, 3],
      [/\b\d{4}\s\d{4}\s\d{4}\b/, 3],
      [/\bgovernment of india\b/i, 1],
      [/\b(enrollment|enrolment) (?:no|id)\b/i, 1],
      [/\bvid\b/i, 1],
    ],
    extract: extractIdentity('Aadhaar Card'),
    warnings: ['Aadhaar numbers are masked by default; the full number is not stored.'],
  },
  {
    type: 'Passport',
    category: 'Identity',
    signals: [
      [/passport/i, 3],
      [/republic of india|government of india.*passport|ministry of external affairs/i, 2],
      [/\bdate of expiry\b|\bdate of expir[ay]\b/i, 2],
      [/\b[A-Z][0-9]{7}\b/, 1],
      [/\bplace of (?:birth|issue)\b/i, 1],
      [/\bsurname\b|\bgiven name/i, 1],
    ],
    extract: extractIdentity('Passport'),
    warnings: ['Passport numbers are masked by default.'],
  },
  {
    type: 'Driving Licence',
    category: 'Identity',
    signals: [
      [/driving licen[cs]e/i, 3],
      [/\bdl[-\s]?no\.?\b|\blicence no\.?\b/i, 2],
      [/\b[A-Z]{2}[-\s]?\d{13,14}\b/, 2],
      [/\b(?:authorised?|authorized?) to drive\b/i, 1],
      [/\bblood group\b/i, 1],
      [/\bvalid till\b|\bvalid until\b/i, 1],
      [/\brto\b|\bregional transport/i, 1],
    ],
    extract: extractIdentity('Driving Licence'),
    warnings: ['Licence numbers are masked by default.'],
  },
  {
    type: 'Voter ID',
    category: 'Identity',
    signals: [
      [/\belection commission\b/i, 3],
      [/\bvoter (?:id|card)\b|\bepic\b/i, 3],
      [/\b[A-Z]{3}[0-9]{7}\b/, 2],
      [/\bconstituency\b/i, 1],
      [/\belector'?s name\b/i, 1],
    ],
    extract: extractIdentity('Voter ID'),
    warnings: ['Voter ID numbers are masked by default.'],
  },
  {
    type: 'Bank Statement',
    category: 'Financial',
    signals: [
      [/statement of account|account statement/i, 3],
      [/\bbank statement\b/i, 3],
      [/\bopening balance\b|\bclosing balance\b/i, 2],
      [/\bdeposits?\b.*\bwithdrawals?\b/i, 1],
      [/\bifsc\b|\bmicr\b/i, 1],
      [/\baccount (?:no|number)\b/i, 1],
    ],
    extract: extractFinancial,
    warnings: [],
  },
  {
    type: 'Invoice',
    category: 'Financial',
    signals: [
      [/\binvoice\b/i, 3],
      [/\binvoice (?:no|number)\b/i, 2],
      [/\b(goods|services?)(?: provided| supplied)?\b/i, 1],
      [/\bgstin\b|\btax invoice\b/i, 2],
      [/\bamount due\b|\btotal amount\b|\bnet payable\b/i, 1],
    ],
    extract: extractFinancial,
    warnings: [],
  },
  {
    type: 'Receipt',
    category: 'Financial',
    signals: [
      [/\breceipt\b/i, 3],
      [/thank you for (?:your )?(?:purchase|shopping)/i, 2],
      [/\b(subtotal|tender|change due|cash received)\b/i, 2],
      [/\bpaid\b.*\b(receipt|transaction)\b/i, 1],
      [/\btransaction id\b/i, 1],
    ],
    extract: extractFinancial,
    warnings: [],
  },
  {
    type: 'Bill',
    category: 'Financial',
    signals: [
      [/\bbill\b|\bbilling\b/i, 3],
      [/\bbill (?:no|number)\b/i, 2],
      [/\bamount due\b|\bpay(?:ment)? (?:by|before)\b/i, 1],
      [/\b(electricity|water|gas|broadband|telephone|mobile) bill\b/i, 2],
      [/\bconsumer no\.?\b|\bunit[s]? consumed\b/i, 1],
    ],
    extract: extractFinancial,
    warnings: [],
  },
  {
    type: 'College Notice',
    category: 'Education',
    signals: [
      [/\b(university|college)\b/i, 2],
      [/\bnotice\b/i, 2],
      [/\b(students?|semester|academic)\b/i, 1],
      [/\b(dean|registrar|principal|hod|head of department)\b/i, 1],
      [/\bexamination\b|\bexam\b/i, 1],
      [/\bcampus\b|\blecture\b|\bclasses?\b/i, 1],
    ],
    extract: extractNotice,
    warnings: [],
  },
  {
    type: 'Examination Notice',
    category: 'Education',
    signals: [
      [/\bexamination notice\b|\bexam notice\b/i, 3],
      [/\bexamination\b|\bexam\b/i, 2],
      [/\btimetable\b|\bhall ticket\b|\badmit card\b/i, 2],
      [/\b(examination fee|exam fee)\b/i, 1],
      [/\b(results?|marks|grades?)\b/i, 1],
      [/\b(minimum (?:passing|qualifying) marks|pass marks)\b/i, 1],
    ],
    extract: extractNotice,
    warnings: [],
  },
  {
    type: 'Certificate',
    category: 'Education',
    signals: [
      [/\bcertificate\b/i, 3],
      [/\bbona fide\b/i, 2],
      [/\bcertify that\b/i, 2],
      [/\b(?:awarded|completed|passed)\b/i, 1],
      [/\b(registrar|dean|principal)\b/i, 1],
    ],
    extract: extractNotice,
    warnings: [],
  },
  {
    type: 'Contract',
    category: 'Legal',
    signals: [
      [/\bcontract\b/i, 3],
      [/\bparties\b/i, 1],
      [/\bhereby\b/i, 1],
      [/\bterms and conditions\b/i, 1],
      [/\btermination\b/i, 1],
      [/\bgoverning law\b|\bjurisdiction\b/i, 1],
      [/\bin witness whereof\b/i, 2],
    ],
    extract: extractContract,
    warnings: [],
  },
  {
    type: 'Agreement',
    category: 'Legal',
    signals: [
      [/\bagreement\b/i, 3],
      [/\bby and between\b|\bentered into\b/i, 2],
      [/\bshall\b/i, 1],
      [/\b(renewal|renew)\b/i, 1],
      [/\b(signatory|signature|signed)\b/i, 1],
    ],
    extract: extractContract,
    warnings: [],
  },
  {
    type: 'Insurance Policy',
    category: 'Financial',
    signals: [
      [/\binsurance\b/i, 2],
      [/\bpolicy\b/i, 2],
      [/\bpolicy (?:no|number)\b/i, 2],
      [/\bpremium\b/i, 1],
      [/\bcover(age)?\b/i, 1],
      [/\b(deductible|sum insured|beneficiary)\b/i, 1],
      [/\b(lapse|expiry of the policy|renewal (?:date|due))/i, 1],
    ],
    extract: extractFinancial,
    warnings: [],
  },
  {
    type: 'Medical Report',
    category: 'Medical',
    signals: [
      [/\bmedical report\b|\bpathology\b|\bradiology\b/i, 3],
      [/\bpatient\b/i, 2],
      [/\bdiagnos[ie]s\b|\bdiagnosed\b/i, 2],
      [/\b(prescription|dosage|medication)\b/i, 1],
      [/\b(physician|doctor|clinic|hospital)\b/i, 1],
      [/\b(hemoglobin|blood pressure|blood sugar|cholesterol|x-?ray|mri|ct scan|ultrasound)\b/i, 1],
      [/\bmg\b|\bml\b|\btab\b|\bcap\b/i, 1],
    ],
    extract: extractMedical,
    warnings: ['LifeOS extracts factual details only — it does not generate medical diagnoses.'],
  },
  {
    type: 'Appointment Letter',
    category: 'Business',
    signals: [
      [/appointment letter/i, 3],
      [/\b(?:employment|offer of (?:employment|appointment))\b/i, 2],
      [/\b(?:designation|ctc|probation)\b/i, 1],
      [/\bsalary\b|\bremuneration\b/i, 1],
      [/\b(?:date of joining|joining date|start date)\b/i, 1],
      [/\b(human resources|hr department)\b/i, 1],
    ],
    extract: extractNotice,
    warnings: [],
  },
  {
    type: 'Government Notice',
    category: 'Government',
    signals: [
      [/\bgovernment (?:notice|order|circular|of india)\b/i, 2],
      [/\b(ministry|department of|authority)\b/i, 1],
      [/\bpublic (?:notice|gazette)\b/i, 2],
      [/\b(?:citizens|residents) (?:are|is) (?:hereby )?(?:informed|advised|notified)\b/i, 2],
      [/\bgazetted\b/i, 1],
      [/\brti\b|\bgst\b|\bincome tax (?:department|notice)\b/i, 1],
    ],
    extract: extractNotice,
    warnings: [],
  },
  {
    type: 'Business Document',
    category: 'Business',
    signals: [
      [/\b memorandum of association\b|\barticles of association\b/i, 2],
      [/\b(company|firm|llp|pvt\.? ltd\.?|private limited|llc|inc\.?)\b/i, 1],
      [/\b(quarters|financial year|fiscal)\b/i, 1],
      [/\b(proposal|quotation|purchase order|work order)\b/i, 1],
      [/\b(shareholders?|directors?|board meeting)\b/i, 1],
    ],
    extract: extractNotice,
    warnings: [],
  },
];

function scoreRule(text: string, rule: TypeRule): { score: number; max: number } {
  let score = 0;
  let max = 0;
  for (const [re, weight] of rule.signals) {
    max += weight;
    if (re.test(text)) score += weight;
  }
  return { score, max };
}

export function identifyDocument(rawText: string, fileName: string): DocTypeResult {
  const text = cleanText(rawText);

  const scored = RULES.map((rule) => {
    const { score, max } = scoreRule(text, rule);
    // All required patterns must match to consider identity rules at all
    const requiredOk = (rule.required ?? []).every((re) => re.test(text));
    const normalized = max ? score / max : 0;
    // Strong identity evidence: required matched AND significant signal density
    const strongIdentity =
      rule.category === 'Identity' && requiredOk && normalized >= 0.5;
    return { rule, normalized, strongIdentity, requiredOk };
  }).sort((a, b) => b.normalized - a.normalized);

  const best = scored[0];

  if (!best || (!best.strongIdentity && best.normalized < 0.35)) {
    return {
      type: 'Other Document',
      category: 'Other',
      confidence: Math.min(0.34, best?.normalized ?? 0),
      organization: null,
      docTitle: null,
      fields: [],
      warnings: [],
    };
  }

  const rule = best.rule;
  const confidence = best.strongIdentity ? Math.max(0.72, best.normalized) : best.normalized;

  // Organization heuristics
  let organization: string | null = null;
  const orgMatch =
    /\b(Government of India|UIDAI|Ministry of [A-Z][A-Za-z ]+|Election Commission(?: of India)?|Income Tax Department|(?:State Bank of India|HDFC|ICICI|Axis Bank|Punjab National Bank|Bank of Baroda|Kotak Mahindra Bank)[A-Za-z ]*|Reserve Bank of India|IRS|Internal Revenue Service)\b/.exec(text) ??
    /^([A-Z][A-Za-z0-9 ,&'-]{4,60}(?:University|College|Institute|Hospital|Clinic|Laboratories?|Pvt\.? Ltd\.?|Limited|LLP|Corporation|Authority))/m.exec(text);
  if (orgMatch) organization = orgMatch[1].trim().slice(0, 80);

  // Document title: first heading-like line
  const firstLines = text.split('\n').slice(0, 6).map((l) => l.trim()).filter(Boolean);
  const titleLine = firstLines.find(
    (l) => l.length > 6 && l.length < 90 && /[A-Za-z]/.test(l) && !/^\d+$/.test(l),
  );

  const fields = rule.extract ? rule.extract(text) : [];

  const warnings: string[] = [...(rule.warnings ?? [])];
  if (best.normalized < 0.5) {
    warnings.push('Identification confidence is moderate — please verify the document type below.');
  }

  return {
    type: rule.type,
    category: rule.category,
    confidence: Math.round(confidence * 100) / 100,
    organization,
    docTitle: titleLine ?? null,
    fields,
    warnings,
  };
}

export { maskEvery4 };
