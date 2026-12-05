export interface ColorPreset {
  name: string;
  nameBn: string;
  hex: string;
}

export const MENSWEAR_COLOR_PRESETS: ColorPreset[] = [
  { name: 'Obsidian Black', nameBn: 'কালো', hex: '#111111' },
  { name: 'Pure White', nameBn: 'সাদা', hex: '#FFFFFF' },
  { name: 'Ivory', nameBn: 'আইভরি', hex: '#F3EFE6' },
  { name: 'Charcoal', nameBn: 'চারকোল', hex: '#3A3D40' },
  { name: 'Heather Grey', nameBn: 'গ্রে', hex: '#8E9297' },
  { name: 'Navy Blue', nameBn: 'নেভি ব্লু', hex: '#1B2A4A' },
  { name: 'Royal Blue', nameBn: 'রয়্যাল ব্লু', hex: '#2351B5' },
  { name: 'Sky Blue', nameBn: 'আকাশি', hex: '#71AEDF' },
  { name: 'Olive Green', nameBn: 'অলিভ', hex: '#556B2F' },
  { name: 'Forest Green', nameBn: 'সবুজ', hex: '#1B4332' },
  { name: 'Sage Green', nameBn: 'সেজ', hex: '#8FA391' },
  { name: 'Beige', nameBn: 'বেইজ', hex: '#D8C7AE' },
  { name: 'Khaki', nameBn: 'খাকি', hex: '#B49B72' },
  { name: 'Brown', nameBn: 'বাদামি', hex: '#5D3C28' },
  { name: 'Maroon', nameBn: 'মেরুন', hex: '#6D1D2B' },
  { name: 'Burgundy', nameBn: 'বার্গান্ডি', hex: '#80192F' },
  { name: 'Crimson Red', nameBn: 'লাল', hex: '#B9292E' },
  { name: 'Mustard', nameBn: 'সরিষা হলুদ', hex: '#C8962A' },
];

const KEYWORD_HEX_MAP: Array<[string[], string]> = [
  [['obsidian', 'black', 'jet', 'কালো', 'কাল'], '#111111'],
  [['white', 'snow', 'chalk', 'সাদা'], '#FFFFFF'],
  [['ivory', 'off-white', 'offwhite', 'cream', 'ecru', 'অফ-হোয়াইট', 'ক্রিম', 'আইভরি'], '#F3EFE6'],
  [['charcoal', 'graphite', 'slate', 'চারকোল'], '#3A3D40'],
  [['grey', 'gray', 'ash', 'silver', 'heather', 'গ্রে', 'ছাই'], '#8E9297'],
  [['navy', 'midnight', 'নেভি'], '#1B2A4A'],
  [['sky', 'ice', 'powder', 'light blue', 'আকাশি'], '#71AEDF'],
  [['blue', 'royal', 'cobalt', 'indigo', 'denim', 'নীল', 'ব্লু'], '#2351B5'],
  [['olive', 'moss', 'army', 'অলিভ'], '#556B2F'],
  [['sage', 'mint', 'সেজ', 'মিন্ট'], '#8FA391'],
  [['green', 'emerald', 'forest', 'সবুজ'], '#1B4332'],
  [['beige', 'sand', 'biscuit', 'taupe', 'stone', 'বেইজ'], '#D8C7AE'],
  [['khaki', 'tan', 'camel', 'খাকি'], '#B49B72'],
  [['brown', 'chocolate', 'coffee', 'espresso', 'walnut', 'বাদামি', 'কফি'], '#5D3C28'],
  [['maroon', 'wine', 'মেরুন'], '#6D1D2B'],
  [['burgundy', 'oxblood', 'বার্গান্ডি'], '#80192F'],
  [['red', 'crimson', 'scarlet', 'লাল'], '#B9292E'],
  [['yellow', 'mustard', 'gold', 'ochre', 'হলুদ', 'সরিষা'], '#C8962A'],
  [['pink', 'rose', 'blush', 'গোলাপি'], '#D89BA8'],
  [['purple', 'lavender', 'plum', 'বেগুনি'], '#5B3A6E'],
  [['orange', 'rust', 'terracotta', 'কমলা'], '#C65B2B'],
];

export function resolveColorHex(
  colorName: string,
  customHexes?: Record<string, string>
): string {
  const trimmed = colorName.trim();
  if (!trimmed) return '#111111';

  const custom = customHexes?.[trimmed];
  if (custom && /^#[0-9a-f]{3,8}$/i.test(custom.trim())) {
    return custom.trim();
  }

  const lower = trimmed.toLowerCase();
  const exactPreset = MENSWEAR_COLOR_PRESETS.find(
    (p) => p.name.toLowerCase() === lower || p.nameBn.toLowerCase() === lower
  );
  if (exactPreset) return exactPreset.hex;

  for (const [keywords, hex] of KEYWORD_HEX_MAP) {
    if (keywords.some((kw) => lower.includes(kw))) {
      return hex;
    }
  }

  return '#4A4A4A';
}

export function isLightHexColor(hex: string): boolean {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (full.length !== 6) return false;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return false;
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.72;
}
