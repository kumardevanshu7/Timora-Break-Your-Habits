export const GITHUB_REPO = 'kumardevanshu7/Timora-Break-Your-Habits';
export const GITHUB_APK_URL = `https://raw.githubusercontent.com/${GITHUB_REPO}/main/public/apk/Timora.apk`;
export const GITHUB_APK_FALLBACK_URL = `https://github.com/${GITHUB_REPO}/raw/main/public/apk/Timora.apk`;
export const LIVE_MANIFEST_URL = `https://raw.githubusercontent.com/${GITHUB_REPO}/main/public/apk/version.json`;
export const LOCAL_MANIFEST_URL = '/apk/version.json';

/** Ads only arrive after March 2027 (i.e. April 1, 2027). */
export const ADS_FREE_UNTIL_ISO = '2027-04-01T00:00:00Z';

export interface ReleaseEntry {
  versionCode: number;
  versionName: string;
  updatedAt: string;
  points: string[];
}

export interface VersionManifest {
  versionCode: number;
  versionName: string;
  apkUrl: string;
  sha256?: string;
  notes: string;
  updatedAt: string;
  releases: ReleaseEntry[];
}

export interface CrewCharacter {
  id: string;
  name: string;
  role: string;
  dotColor: string;
  image: string;
  quote: string;
  aura?: 'none' | 'sky' | 'ssj1' | 'ssj2' | 'ssj3' | 'blue' | 'rose';
  sizeClass?: string;
}

export interface CrewSet {
  id: string;
  label: string;
  subtitle: string;
  characters: CrewCharacter[];
}

export const CREW_SETS: CrewSet[] = [
  {
    id: 'mascots',
    label: 'Meet the Timora Crew',
    subtitle: 'Tap any companion to jump & speak',
    characters: [
      {
        id: 'happy',
        name: 'Spark',
        role: 'Welcomes',
        dotColor: '#38BDF8',
        image: '/mascot/flame-happy.png',
        quote: 'Day 0 starts now. Let’s go!',
        aura: 'sky',
      },
      {
        id: 'focused',
        name: 'Focus',
        role: 'Starts timers',
        dotColor: '#6366F1',
        image: '/mascot/flame-focused.png',
        quote: '24h live. One second at a time.',
        aura: 'sky',
      },
      {
        id: 'proud',
        name: 'Champ',
        role: 'Tracks XP',
        dotColor: '#10B981',
        image: '/mascot/flame-proud.png',
        quote: 'Every clean day builds your level!',
        aura: 'none',
      },
      {
        id: 'all-done',
        name: 'Chill',
        role: 'Celebrates',
        dotColor: '#F59E0B',
        image: '/mascot/flame-all-done.png',
        quote: 'Free for life. Zero ads till Mar 2027!',
        aura: 'none',
      },
    ],
  },
  {
    id: 'boy',
    label: 'Boy Evolution • Lv 1 → 100',
    subtitle: 'Evolves every 10th level as you stay clean',
    characters: [
      {
        id: 'boy-1',
        name: 'Infant',
        role: 'Lv 1–9',
        dotColor: '#38BDF8',
        image: '/evolution/boy/boy-01.png',
        quote: 'Tiny spark, unstoppable potential.',
        aura: 'none',
      },
      {
        id: 'boy-4',
        name: 'Challenger',
        role: 'Lv 30–39',
        dotColor: '#22D3EE',
        image: '/evolution/boy/boy-04.png',
        quote: 'Autopilot broken. Habits shifting!',
        aura: 'sky',
      },
      {
        id: 'boy-7',
        name: 'Striker',
        role: 'Lv 60–69',
        dotColor: '#EAB308',
        image: '/evolution/boy/boy-07.png',
        quote: 'Lightning aura unlocked ⚡',
        aura: 'ssj2',
      },
      {
        id: 'boy-10',
        name: 'Rosé Legend',
        role: 'Lv 90–100',
        dotColor: '#DB2777',
        image: '/evolution/boy/boy-10.png',
        quote: 'Maximum discipline crowned.',
        aura: 'rose',
      },
    ],
  },
  {
    id: 'girl',
    label: 'Girl Evolution • Lv 1 → 100',
    subtitle: '10/10 custom evolution artworks ready inside',
    characters: [
      {
        id: 'girl-1',
        name: 'Infant',
        role: 'Lv 1–9',
        dotColor: '#60A5FA',
        image: '/evolution/girl/girl-01.png',
        quote: 'Small daily wins glow brightest!',
        aura: 'none',
      },
      {
        id: 'girl-4',
        name: 'Challenger',
        role: 'Lv 30–39',
        dotColor: '#22D3EE',
        image: '/evolution/girl/girl-04.png',
        quote: 'Sky aura unlocked at Lv 30.',
        aura: 'sky',
      },
      {
        id: 'girl-7',
        name: 'Knight',
        role: 'Lv 60–69',
        dotColor: '#F59E0B',
        image: '/evolution/girl/girl-07.png',
        quote: 'Golden Knight stands unbroken!',
        aura: 'ssj2',
      },
      {
        id: 'girl-10',
        name: 'Rosé Queen',
        role: 'Lv 90–100',
        dotColor: '#DB2777',
        image: '/evolution/girl/girl-10.png',
        quote: 'Queen of self-control. Lv 100!',
        aura: 'rose',
      },
    ],
  },
  {
    id: 'saiyan',
    label: 'Saiyan Forms • Day 50 → 150',
    subtitle: 'Unlock glowing anime forms as your bar climbs',
    characters: [
      {
        id: 'ssj1',
        name: 'SSJ 1',
        role: 'Day 50',
        dotColor: '#F59E0B',
        image: '/mascot/flame-super-saiyan.png',
        quote: 'Day 50 awakens golden power!',
        aura: 'ssj1',
      },
      {
        id: 'ssj2',
        name: 'SSJ 2',
        role: 'Day 70',
        dotColor: '#EAB308',
        image: '/mascot/flame-ssj-2.png',
        quote: 'Sparks crackling at Day 70 ⚡',
        aura: 'ssj2',
      },
      {
        id: 'blue',
        name: 'SSJ Blue',
        role: 'Day 120',
        dotColor: '#06B6D4',
        image: '/mascot/flame-ssj-blue.png',
        quote: 'Calm god-level cyan mastery.',
        aura: 'blue',
      },
      {
        id: 'rose',
        name: 'SSJ Rosé',
        role: 'Day 150',
        dotColor: '#DB2777',
        image: '/mascot/flame-ssj-rose.png',
        quote: '150 clean days. Absolute legend.',
        aura: 'rose',
      },
    ],
  },
];

export interface EvolutionItem {
  stage: number;
  levels: string;
  label: string;
  boyTitle: string;
  girlTitle: string;
  reward: string;
  boyImg: string;
  girlImg: string;
  accent: string;
  aura: 'none' | 'sky' | 'ssj1' | 'ssj2' | 'ssj3' | 'blue' | 'rose';
}

export const EVOLUTION_ROADMAP: EvolutionItem[] = [
  { stage: 1, levels: 'Lv 1–9', label: 'Infant', boyTitle: 'Little Spark Boy', girlTitle: 'Little Spark Girl', reward: 'Starter Journey Crest', boyImg: '/evolution/boy/boy-01.png', girlImg: '/evolution/girl/girl-01.png', accent: '#38BDF8', aura: 'none' },
  { stage: 2, levels: 'Lv 10–19', label: 'Toddler', boyTitle: 'First Step Boy', girlTitle: 'First Step Girl', reward: 'Evolution Badge I + Streak Glow', boyImg: '/evolution/boy/boy-02.png', girlImg: '/evolution/girl/girl-02.png', accent: '#60A5FA', aura: 'none' },
  { stage: 3, levels: 'Lv 20–29', label: 'Child', boyTitle: 'Rising Kid', girlTitle: 'Rising Girl', reward: 'Evolution Badge II + Consistency Shield', boyImg: '/evolution/boy/boy-03.png', girlImg: '/evolution/girl/girl-03.png', accent: '#34D399', aura: 'none' },
  { stage: 4, levels: 'Lv 30–39', label: 'Pre-Teen', boyTitle: 'Swift Challenger', girlTitle: 'Swift Challenger', reward: 'Evolution Badge III + Sky Aura', boyImg: '/evolution/boy/boy-04.png', girlImg: '/evolution/girl/girl-04.png', accent: '#22D3EE', aura: 'sky' },
  { stage: 5, levels: 'Lv 40–49', label: 'Teen', boyTitle: 'Iron Will Teen', girlTitle: 'Iron Will Teen', reward: 'Evolution Badge IV + Focus Emblem', boyImg: '/evolution/boy/boy-05.png', girlImg: '/evolution/girl/girl-05.png', accent: '#6366F1', aura: 'sky' },
  { stage: 6, levels: 'Lv 50–59', label: 'Young Adult', boyTitle: 'Awakened Fighter', girlTitle: 'Golden Striker', reward: 'Golden SSJ 1 Aura Unlocked', boyImg: '/evolution/boy/boy-06.png', girlImg: '/evolution/girl/girl-06.png', accent: '#F59E0B', aura: 'ssj1' },
  { stage: 7, levels: 'Lv 60–69', label: 'Prime Adult', boyTitle: 'Golden Striker', girlTitle: 'Golden Knight', reward: 'SSJ 2 Lightning Aura Unlocked', boyImg: '/evolution/boy/boy-07.png', girlImg: '/evolution/girl/girl-07.png', accent: '#EAB308', aura: 'ssj2' },
  { stage: 8, levels: 'Lv 70–79', label: 'Elite Warrior', boyTitle: 'Thunder Ascendant', girlTitle: 'Radiant Valkyrie', reward: 'SSJ 3 Golden Mane Unlocked', boyImg: '/evolution/boy/boy-08.png', girlImg: '/evolution/girl/girl-08.png', accent: '#EA580C', aura: 'ssj3' },
  { stage: 9, levels: 'Lv 80–89', label: 'Grandmaster', boyTitle: 'Azure Sovereign', girlTitle: 'Azure Sovereign', reward: 'God Cyan Aura Unlocked', boyImg: '/evolution/boy/boy-09.png', girlImg: '/evolution/girl/girl-09.png', accent: '#06B6D4', aura: 'blue' },
  { stage: 10, levels: 'Lv 90–100', label: 'Legend', boyTitle: 'Rosé Champion', girlTitle: 'Rosé Queen', reward: 'Final Rosé Legend Crown', boyImg: '/evolution/boy/boy-10.png', girlImg: '/evolution/girl/girl-10.png', accent: '#DB2777', aura: 'rose' },
];

export interface MilestoneChip {
  days: number;
  label: string;
  barClass: string;
  hex: string;
  note: string;
}

export const MILESTONE_LADDER: MilestoneChip[] = [
  { days: 7, label: 'Starter', barClass: 'bg-[#BAE6FD]', hex: '#38BDF8', note: 'First 7 days break the autopilot loop.' },
  { days: 9, label: 'Lv 1 • Fire', barClass: 'bg-[#BBF7D0]', hex: '#22C55E', note: '+2 days! Unlocks Fire Streak tab for Iron Will habits.' },
  { days: 11, label: 'Lv 2', barClass: 'bg-[#DDD6FE]', hex: '#8B5CF6', note: 'Double digits start feeling effortless.' },
  { days: 17, label: 'Lv 3', barClass: 'bg-[#FBCFE8]', hex: '#EC4899', note: 'Craving intensity starts fading fast.' },
  { days: 21, label: 'Lv 4', barClass: 'bg-[#FED7AA]', hex: '#F97316', note: 'Classic 21-day barrier conquered!' },
  { days: 37, label: 'Lv 5', barClass: 'bg-[#A5F3FC]', hex: '#06B6D4', note: 'Deep habit rewiring mode active.' },
  { days: 43, label: 'Lv 6', barClass: 'bg-[#C7D2FE]', hex: '#6366F1', note: 'Power level surging near Day 50.' },
  { days: 50, label: 'SSJ 1 ⚡', barClass: 'saiyan-bar-gradient', hex: '#F59E0B', note: 'Day 50 awakens your golden Super Saiyan form!' },
  { days: 70, label: 'SSJ 2 ⚡', barClass: 'saiyan-bar-gradient', hex: '#EAB308', note: 'Crackling lightning sparks unlock at Day 70.' },
  { days: 90, label: 'SSJ 3 🔥', barClass: 'ssj3-bar-gradient', hex: '#EA580C', note: 'Full golden mane & stoic focus at Day 90.' },
  { days: 120, label: 'Blue 💠', barClass: 'ssj-blue-bar-gradient', hex: '#06B6D4', note: 'Calm god-level cyan mastery at Day 120.' },
  { days: 150, label: 'Rosé 🌸', barClass: 'ssj-rose-bar-gradient', hex: '#DB2777', note: 'Legendary Rosé transformation at Day 150.' },
  { days: 170, label: '170d', barClass: 'ssj-rose-bar-gradient', hex: '#DB2777', note: 'Over 5.5 months of pure momentum.' },
  { days: 190, label: '190d', barClass: 'ssj-rose-bar-gradient', hex: '#DB2777', note: 'Iron discipline feels like second nature.' },
  { days: 210, label: '210d', barClass: 'ssj-rose-bar-gradient', hex: '#DB2777', note: 'Seven full months of unshakable will.' },
  { days: 217, label: '217d', barClass: 'ssj-rose-bar-gradient', hex: '#DB2777', note: '31 unbroken weeks of self-mastery.' },
  { days: 240, label: '240d', barClass: 'ssj-rose-bar-gradient', hex: '#DB2777', note: 'Eight months — old habits no longer define you.' },
  { days: 270, label: '270d', barClass: 'ssj-rose-bar-gradient', hex: '#DB2777', note: 'Three full seasons of calm consistency.' },
  { days: 300, label: '300d', barClass: 'ssj-rose-bar-gradient', hex: '#DB2777', note: '300-Day Spartan — rare elite consistency.' },
  { days: 330, label: '330d', barClass: 'ssj-rose-bar-gradient', hex: '#DB2777', note: 'Final month before the full-year crown.' },
  { days: 365, label: 'Year 👑', barClass: 'ssj-rose-bar-gradient', hex: '#DB2777', note: '365 clean days — legendary transformation complete!' },
];
