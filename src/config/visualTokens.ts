// Desk Defender — locked UI palette (sourced from PRD § 19)
export const TOKENS: Record<string, number> = {
  INK_950:     0x0C0B14,
  NIGHT_900:   0x161724,
  NIGHT_800:   0x222432,
  SLATE_700:   0x3B3D4D,
  SLATE_500:   0x666979,
  PAPER_100:   0xE4DACB,
  PAPER_300:   0xB6AFA6,
  OLIVE_500:   0x7F8D4B,
  STEEL_500:   0x71819D,
  LAMP_500:    0xD8893F,
  DANGER_500:  0xB65358,
  DISABLED_500:0x5A5B66,
};

// CSS hex strings for HTML elements
export const CSS: Record<string, string> = {
  INK_950:     '#0C0B14',
  NIGHT_900:   '#161724',
  NIGHT_800:   '#222432',
  SLATE_700:   '#3B3D4D',
  SLATE_500:   '#666979',
  PAPER_100:   '#E4DACB',
  PAPER_300:   '#B6AFA6',
  OLIVE_500:   '#7F8D4B',
  STEEL_500:   '#71819D',
  LAMP_500:    '#D8893F',
  DANGER_500:  '#B65358',
  DISABLED_500:'#5A5B66',
} as const;
