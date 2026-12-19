// Used by the checkout form (instant messages) and by the server (the real check), so both always agree.

/** 10 digit Indian mobile number from whatever was typed (+91, 0 prefix, spaces, dashes). '' if it is not valid. */
export function normalizePhone(raw) {
  let d = String(raw ?? '').replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : '';
}

const EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;

export const normalizeEmail = (raw) => String(raw ?? '').trim().toLowerCase();

export const isEmail = (raw) => {
  const e = normalizeEmail(raw);
  return e.length <= 120 && EMAIL.test(e) && !e.includes('..');
};

const TYPOS = {
  'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gmail.co': 'gmail.com', 'gmail.con': 'gmail.com', 'gmail.cm': 'gmail.com',
  'yahooo.com': 'yahoo.com', 'yaho.com': 'yahoo.com', 'yahoo.con': 'yahoo.com',
  'hotmial.com': 'hotmail.com', 'hotmail.con': 'hotmail.com', 'outlok.com': 'outlook.com', 'outlook.con': 'outlook.com',
};

/** A corrected address when the domain looks like a common typo (gmial.com), else ''. */
export function emailSuggestion(raw) {
  const e = normalizeEmail(raw);
  const at = e.lastIndexOf('@');
  const fix = at > 0 ? TYPOS[e.slice(at + 1)] : '';
  return fix ? `${e.slice(0, at)}@${fix}` : '';
}

export const isPincode = (raw) => /^[1-9]\d{5}$/.test(String(raw ?? '').trim());
