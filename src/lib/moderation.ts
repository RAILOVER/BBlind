const BLOCKED_WORDS = [
  'connard',
  'salope',
  'pute',
  'encule',
  'enculé',
  'fdp',
  'ntm',
  'nique',
  'batard',
  'bâtard',
  'merde',
  'fuck',
  'bitch',
  'asshole',
  'nigger',
  'faggot',
  'kill yourself',
  'kys',
  'suicide',
  'nude',
  'nudes',
  'dickpic',
];

export interface ModerationCheck {
  allowed: boolean;
  flagged: boolean;
  sanitized: string;
  matchedWord?: string;
}

export function filterMessageText(input: string): ModerationCheck {
  const trimmed = input.trim();
  const lower = trimmed.toLowerCase();
  let sanitized = trimmed;
  let flagged = false;
  let matchedWord: string | undefined;

  for (const word of BLOCKED_WORDS) {
    const regex = new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
    if (regex.test(lower)) {
      flagged = true;
      matchedWord = word;
      sanitized = sanitized.replace(regex, '•••');
    }
  }

  return {
    allowed: trimmed.length > 0,
    flagged,
    sanitized,
    matchedWord,
  };
}
