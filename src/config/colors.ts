export interface PastelColor {
  id: string;
  name: string;
  /** Main bar fill color (soft light pastel, inspired by pic 1) */
  fill: string;
  /** Subtle lighter track background for unfilled part of the bar */
  track: string;
  /** Deeper accent for check ring, text badge, progress edge */
  accent: string;
  /** Crisp icon tint */
  iconTint: string;
  /** Dark readable text */
  text: string;
}

/** 36 curated light pastel colors (30+ light colors as requested) */
export const PASTEL_COLORS: PastelColor[] = [
  { id: 'butter-yellow', name: 'Butter', fill: '#FFF4A3', track: '#FFFDF0', accent: '#E5BE2E', iconTint: '#7A6310', text: '#262317' },
  { id: 'lemon-cream', name: 'Lemon', fill: '#FBF3B5', track: '#FEFCF2', accent: '#D8BE2E', iconTint: '#726213', text: '#252318' },
  { id: 'sunbeam', name: 'Sunbeam', fill: '#FFEBA6', track: '#FFFBF0', accent: '#E4AE2F', iconTint: '#7C570F', text: '#262116' },
  { id: 'honey-glow', name: 'Honey', fill: '#FFE2AE', track: '#FFF9EF', accent: '#E29E38', iconTint: '#7B4D0E', text: '#272017' },
  { id: 'apricot-milk', name: 'Apricot', fill: '#FFD7B2', track: '#FFF7F0', accent: '#E28C43', iconTint: '#7E4514', text: '#281F18' },
  { id: 'soft-peach', name: 'Peach', fill: '#FFD2BF', track: '#FFF6F2', accent: '#E3835D', iconTint: '#7F3D22', text: '#281E1A' },

  { id: 'coral-blush', name: 'Coral', fill: '#FFC6C2', track: '#FFF5F4', accent: '#E4726A', iconTint: '#7E2E29', text: '#291D1D' },
  { id: 'strawberry-milk', name: 'Strawberry', fill: '#FFC2CD', track: '#FFF4F6', accent: '#E16C84', iconTint: '#7D293B', text: '#281C1F' },
  { id: 'rose-petal', name: 'Rose', fill: '#FBC8DC', track: '#FFF5F9', accent: '#D9739D', iconTint: '#782B4B', text: '#271C21' },
  { id: 'sakura', name: 'Sakura', fill: '#FFD8E6', track: '#FFF7FA', accent: '#DF85A8', iconTint: '#7E3552', text: '#271E22' },
  { id: 'berry-mist', name: 'Berry', fill: '#F2C9E6', track: '#FCF5FA', accent: '#C673AE', iconTint: '#6A2C59', text: '#251D24' },
  { id: 'orchid-cloud', name: 'Orchid', fill: '#E9CEF5', track: '#FBF5FD', accent: '#B479CF', iconTint: '#5D2E73', text: '#231D27' },

  { id: 'lavender-silk', name: 'Lavender', fill: '#DCD0FF', track: '#F8F5FF', accent: '#987EE6', iconTint: '#483482', text: '#1F1C2A' },
  { id: 'wisteria', name: 'Wisteria', fill: '#D5D8FF', track: '#F6F7FF', accent: '#838CE0', iconTint: '#363E85', text: '#1C1E2B' },
  { id: 'periwinkle', name: 'Periwinkle', fill: '#CBE0FF', track: '#F4F9FF', accent: '#6B9EE5', iconTint: '#254C82', text: '#19202B' },
  { id: 'cloud-blue', name: 'Cloud', fill: '#C2EAFF', track: '#F3FBFF', accent: '#56B3E2', iconTint: '#185A7D', text: '#17222A' },
  { id: 'sky-breeze', name: 'Sky', fill: '#B6EBFF', track: '#F2FCFF', accent: '#48B3DD', iconTint: '#155B78', text: '#162329' },
  { id: 'ice-drop', name: 'Ice', fill: '#C8F1F8', track: '#F4FCFE', accent: '#52BACB', iconTint: '#1B5E6B', text: '#172427' },

  { id: 'aqua-frost', name: 'Aqua', fill: '#B7F0EA', track: '#F2FCFB', accent: '#45BAAD', iconTint: '#145E55', text: '#162523' },
  { id: 'seafoam', name: 'Seafoam', fill: '#B7F2DC', track: '#F2FCF8', accent: '#44BD8E', iconTint: '#136143', text: '#16251F' },
  { id: 'mint-pop', name: 'Mint', fill: '#A8F2BE', track: '#F1FDF5', accent: '#3AC366', iconTint: '#12612B', text: '#16251B' },
  { id: 'spring-leaf', name: 'Spring', fill: '#C3F2B3', track: '#F5FDF2', accent: '#62BC47', iconTint: '#2B621A', text: '#1A2517' },
  { id: 'pistachio', name: 'Pistachio', fill: '#D5F0B0', track: '#F8FDF1', accent: '#85B83E', iconTint: '#406016', text: '#1E2516' },
  { id: 'matcha-milk', name: 'Matcha', fill: '#E2EFC2', track: '#FAFDF4', accent: '#9AB256', iconTint: '#4D5C20', text: '#212519' },

  { id: 'sage-mist', name: 'Sage', fill: '#D2E6D7', track: '#F5FAF6', accent: '#6FA47D', iconTint: '#2F573A', text: '#1B231E' },
  { id: 'eucalyptus', name: 'Eucalyptus', fill: '#CAE3DE', track: '#F4FAF9', accent: '#619F93', iconTint: '#28574E', text: '#1A2422' },
  { id: 'slate-sky', name: 'Slate', fill: '#D1DFEC', track: '#F5F8FC', accent: '#6F93B5', iconTint: '#324C66', text: '#1C2127' },
  { id: 'powder-iris', name: 'Iris', fill: '#DDD9EC', track: '#F8F7FB', accent: '#8B80B5', iconTint: '#443B64', text: '#201E26' },
  { id: 'dusty-mauve', name: 'Mauve', fill: '#E8D5E0', track: '#FAF6F8', accent: '#AD7C98', iconTint: '#5E384E', text: '#251E22' },
  { id: 'blush-sand', name: 'Blush', fill: '#F3DFD6', track: '#FCF8F6', accent: '#C6927A', iconTint: '#6B4433', text: '#26201D' },

  { id: 'oat-milk', name: 'Oat', fill: '#EFE6D5', track: '#FBF9F4', accent: '#B89E6F', iconTint: '#63512E', text: '#26221B' },
  { id: 'vanilla-fog', name: 'Vanilla', fill: '#F5EED2', track: '#FDFBF4', accent: '#C4B166', iconTint: '#665923', text: '#262319' },
  { id: 'warm-linen', name: 'Linen', fill: '#EAE2DA', track: '#FAF8F6', accent: '#A89480', iconTint: '#57483A', text: '#24201C' },
  { id: 'pebble-gray', name: 'Pebble', fill: '#E1E4E8', track: '#F7F8FA', accent: '#8C96A4', iconTint: '#434B56', text: '#1E2126' },
  { id: 'lilac-milk', name: 'Lilac', fill: '#EAE0FC', track: '#FBF8FF', accent: '#A687DF', iconTint: '#523980', text: '#221E2A' },
  { id: 'melon-soda', name: 'Melon', fill: '#C8F4CB', track: '#F4FDF5', accent: '#58C461', iconTint: '#206726', text: '#18261A' },
];

export const DEFAULT_COLOR = PASTEL_COLORS[16]; // Sky Breeze

export function getPastelColor(colorId: string): PastelColor {
  return PASTEL_COLORS.find((c) => c.id === colorId) ?? DEFAULT_COLOR;
}
