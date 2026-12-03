export type RoomZoneId = 'entry' | 'living' | 'kitchen' | 'bedroom' | 'balcony';

export interface RoomZone {
  id: RoomZoneId;
  index: number;
  label: string;
  shortLabel: string;
  subtitle: string;
  scrollTarget: number;
  range: [number, number];
  orbitCenter: [number, number, number];
  orbitRadius: number;
  shaderColors: [string, string, string];
}

export interface CityHub {
  id: string;
  name: string;
  lat: number;
  lng: number;
  flatsNum: number;
  flatsCount: string;
  highlight: string;
}

export interface EntranceChapter {
  id: string;
  range: [number, number];
  timeLabel: string;
  title: string;
  caption: string;
}

export type PinWidgetType =
  | 'vibe-match'
  | 'compatibility'
  | 'lounge-rules'
  | 'bills-groceries'
  | 'chores'
  | 'rent-split'
  | 'quiet-mode'
  | 'balcony-cta';

export interface AnchorPinConfig {
  id: string;
  zone: RoomZoneId;
  widget: PinWidgetType;
  badge: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  isHero?: boolean;
  staggerIndex: number;
  worldPos: [number, number, number];
  focusCameraPos: [number, number, number];
  focusLookAt: [number, number, number];
  zoneProgress: number;
}

export interface RoommateCandidate {
  id: string;
  name: string;
  shortLabel: string;
  age: number;
  area: string;
  role: string;
  neighbourhood: string;
  matchScore: number;
  initials: string;
  accentColor: string;
  vibeTags: [string, string, string];
  schedule: string;
  metrics: {
    sleepSync: number;
    cleanliness: number;
    budgetFit: number;
    foodSync: number;
    socialEnergy: number;
  };
  bio: string;
}

export interface LoungeRule {
  id: string;
  title: string;
  detail: string;
  active: boolean;
  agreedBy: number;
}

export interface ExpenseItem {
  id: string;
  title: string;
  category: 'Groceries' | 'Utilities' | 'House Help' | 'Shared';
  amount: number;
  paidBy: string;
  payerInitials: string;
  payerColor: string;
  date: string;
  settled: boolean;
}

export interface ChoreItem {
  id: string;
  task: string;
  assignee: string;
  cadence: string;
  done: boolean;
}

export interface FlatRoomAllocation {
  id: string;
  roomName: string;
  occupant: string;
  sqftShare: number;
  perks: string;
}

export type QuietModeId = 'deep-work' | 'quiet-hours' | 'guest-pass' | 'open-social';

export const ROOM_ZONES: RoomZone[] = [
  {
    id: 'entry',
    index: 1,
    label: 'The Entryway Portal',
    shortLabel: 'Entry',
    subtitle: 'Find Your Vibe — Matched before you share a key',
    scrollTarget: 0.02,
    range: [0.0, 0.17],
    orbitCenter: [0.1, 1.45, 5.95],
    orbitRadius: 1.25,
    shaderColors: ['#E6D5C3', '#C86D51', '#F4EFEA'],
  },
  {
    id: 'living',
    index: 2,
    label: 'The Living Room',
    shortLabel: 'Living',
    subtitle: '96% Roommate Compatibility & shared lounge harmony',
    scrollTarget: 0.28,
    range: [0.17, 0.43],
    orbitCenter: [-0.35, 1.32, 1.45],
    orbitRadius: 1.65,
    shaderColors: ['#ECC89E', '#C86D51', '#F4EFEA'],
  },
  {
    id: 'kitchen',
    index: 3,
    label: 'The Kitchen',
    shortLabel: 'Kitchen',
    subtitle: 'Split & Grocery Tracker + Fair daily chores',
    scrollTarget: 0.54,
    range: [0.43, 0.66],
    orbitCenter: [-1.85, 1.35, -3.75],
    orbitRadius: 1.25,
    shaderColors: ['#DDE0D4', '#C86D51', '#E6D5C3'],
  },
  {
    id: 'bedroom',
    index: 4,
    label: 'The Bedroom & Desk',
    shortLabel: 'Bedroom',
    subtitle: 'Rent auto-split & WFH Quiet Mode status',
    scrollTarget: 0.77,
    range: [0.66, 0.87],
    orbitCenter: [2.05, 1.32, -4.45],
    orbitRadius: 1.15,
    shaderColors: ['#E6D5C3', '#B85D43', '#F4EFEA'],
  },
  {
    id: 'balcony',
    index: 5,
    label: 'The Balcony',
    shortLabel: 'Balcony',
    subtitle: 'Live Flatmates Network across 6 Indian metros',
    scrollTarget: 0.99,
    range: [0.87, 1.0],
    orbitCenter: [0.75, 1.48, -8.55],
    orbitRadius: 1.25,
    shaderColors: ['#F0B87D', '#C86D51', '#E6D5C3'],
  },
];

export const FLATMATES_CITIES: CityHub[] = [
  {
    id: 'bengaluru',
    name: 'Bengaluru',
    lat: 12.9716,
    lng: 77.5946,
    flatsNum: 1240,
    flatsCount: '1,240+ verified flats',
    highlight: 'Indiranagar · Koramangala · HSR',
  },
  {
    id: 'mumbai',
    name: 'Mumbai',
    lat: 19.076,
    lng: 72.8777,
    flatsNum: 980,
    flatsCount: '980+ verified flats',
    highlight: 'Bandra · Lower Parel · Powai',
  },
  {
    id: 'delhi-ncr',
    name: 'Delhi NCR',
    lat: 28.6139,
    lng: 77.209,
    flatsNum: 860,
    flatsCount: '860+ verified flats',
    highlight: 'Hauz Khas · Cyber Hub · Noida',
  },
  {
    id: 'pune',
    name: 'Pune',
    lat: 18.5204,
    lng: 73.8567,
    flatsNum: 610,
    flatsCount: '610+ verified flats',
    highlight: 'Koregaon Park · Viman Nagar',
  },
  {
    id: 'hyderabad',
    name: 'Hyderabad',
    lat: 17.385,
    lng: 78.4867,
    flatsNum: 540,
    flatsCount: '540+ verified flats',
    highlight: 'Jubilee Hills · Gachibowli',
  },
  {
    id: 'chennai',
    name: 'Chennai',
    lat: 13.0827,
    lng: 80.2707,
    flatsNum: 410,
    flatsCount: '410+ verified flats',
    highlight: 'Adyar · Alwarpet · Anna Nagar',
  },
];

export const ENTRANCE_CHAPTERS: EntranceChapter[] = [
  {
    id: 'threshold',
    range: [0.0, 0.34],
    timeLabel: '01 · THRESHOLD 4B',
    title: 'Sunlight waits behind every shared door.',
    caption: 'Indiranagar 2BHK — 16:45 IST, Golden Hour',
  },
  {
    id: 'foyer',
    range: [0.34, 0.68],
    timeLabel: '02 · VIBE MATCHED',
    title: 'Three schedules, one calm rhythm.',
    caption: 'Matched on sleep cycle, cleanliness, and WFH boundaries.',
  },
  {
    id: 'living-reveal',
    range: [0.68, 1.0],
    timeLabel: '03 · STEP INSIDE',
    title: 'Meet your matched flatmates in every room.',
    caption: 'Scroll gently along the apartment to inspect every card.',
  },
];

export const ANCHOR_PINS: AnchorPinConfig[] = [
  {
    id: 'pin-entry-vibe',
    zone: 'entry',
    widget: 'vibe-match',
    badge: '01 · VIBE MATCHING',
    title: 'Find Your Vibe',
    subtitle: '3 vetted matches nearby · Aarav, Meera & Kabir',
    ctaLabel: 'Explore Matches →',
    staggerIndex: 0,
    worldPos: [-1.45, 1.48, 6.2],
    focusCameraPos: [-0.25, 1.54, 6.35],
    focusLookAt: [-1.75, 1.24, 6.2],
    zoneProgress: 0.03,
  },
  {
    id: 'pin-living-compat',
    zone: 'living',
    widget: 'compatibility',
    badge: '96% COMPATIBILITY',
    title: 'Flatmate Compatibility',
    subtitle: 'Aarav, 22 • Indiranagar · Sleep, Cleanliness & Budget',
    ctaLabel: 'Explore Matches →',
    isHero: true,
    staggerIndex: 0,
    worldPos: [-1.95, 1.25, 1.55],
    focusCameraPos: [0.55, 1.52, 1.75],
    focusLookAt: [-2.08, 1.55, 1.55],
    zoneProgress: 0.28,
  },
  {
    id: 'pin-living-rules',
    zone: 'living',
    widget: 'lounge-rules',
    badge: '02 · HOUSE CHARTER',
    title: 'Shared Lounge Rules',
    subtitle: 'Quiet 23:00 · 3/3 signed agreements',
    ctaLabel: 'View House Rules →',
    staggerIndex: 1,
    worldPos: [0.05, 0.85, 1.45],
    focusCameraPos: [1.05, 1.42, 2.35],
    focusLookAt: [-0.35, 0.62, 1.45],
    zoneProgress: 0.31,
  },
  {
    id: 'pin-kitchen-bills',
    zone: 'kitchen',
    widget: 'bills-groceries',
    badge: '03 · LIVE SPLITS',
    title: 'Split & Grocery Tracker',
    subtitle: '₹10,020 pool · Aarav, Meera & You',
    ctaLabel: 'Track Splits →',
    staggerIndex: 0,
    worldPos: [-2.95, 1.55, -4.65],
    focusCameraPos: [-1.35, 1.55, -3.55],
    focusLookAt: [-3.35, 1.45, -4.75],
    zoneProgress: 0.54,
  },
  {
    id: 'pin-kitchen-chores',
    zone: 'kitchen',
    widget: 'chores',
    badge: '03 · ROTATION',
    title: "Today's Chores",
    subtitle: '2/4 tasks done · Fair weekly sync',
    ctaLabel: 'View Chores →',
    staggerIndex: 1,
    worldPos: [-1.35, 1.15, -3.05],
    focusCameraPos: [0.3, 1.5, -2.15],
    focusLookAt: [-1.5, 0.98, -3.1],
    zoneProgress: 0.51,
  },
  {
    id: 'pin-bedroom-rent',
    zone: 'bedroom',
    widget: 'rent-split',
    badge: '04 · AUTO-SPLIT',
    title: 'Rent & Quiet Hours',
    subtitle: '₹26,520/mo suite split · Deep Work Mode',
    ctaLabel: 'Inspect Split →',
    staggerIndex: 0,
    worldPos: [2.85, 1.15, -3.85],
    focusCameraPos: [1.45, 1.48, -3.1],
    focusLookAt: [3.1, 0.85, -3.85],
    zoneProgress: 0.75,
  },
  {
    id: 'pin-bedroom-quiet',
    zone: 'bedroom',
    widget: 'quiet-mode',
    badge: '04 · WFH / QUIET',
    title: 'Quiet Hours & Guests',
    subtitle: 'Live household boundary & guest pass',
    ctaLabel: 'Set Quiet Mode →',
    staggerIndex: 1,
    worldPos: [0.88, 1.25, -4.95],
    focusCameraPos: [2.25, 1.44, -4.55],
    focusLookAt: [0.82, 1.05, -4.95],
    zoneProgress: 0.79,
  },
  {
    id: 'pin-balcony-cta',
    zone: 'balcony',
    widget: 'balcony-cta',
    badge: '05 · LIVE NETWORK',
    title: 'Live Flatmates Network',
    subtitle: '4,640+ verified flats across 6 cities',
    ctaLabel: 'Explore Network →',
    staggerIndex: 0,
    worldPos: [-0.65, 1.12, -8.55],
    focusCameraPos: [0.95, 1.54, -7.45],
    focusLookAt: [-0.75, 0.92, -8.8],
    zoneProgress: 0.97,
  },
];

export const INITIAL_CANDIDATES: RoommateCandidate[] = [
  {
    id: 'aarav',
    name: 'Aarav Mehta',
    shortLabel: 'Aarav, 22 • Indiranagar',
    age: 22,
    area: 'Indiranagar',
    role: 'Spatial Architect',
    neighbourhood: 'Indiranagar 100ft Rd',
    matchScore: 96,
    initials: 'AM',
    accentColor: '#C86D51',
    vibeTags: ['Early Riser', 'Quiet WFH', 'Plant Parent'],
    schedule: 'Up 06:45 · Studio WFH Tue/Thu',
    metrics: {
      sleepSync: 97,
      cleanliness: 96,
      budgetFit: 95,
      foodSync: 96,
      socialEnergy: 92,
    },
    bio: 'Makes pour-over filter coffee at 7am, keeps the monstera thriving, always settles Splitwise on Sunday nights.',
  },
  {
    id: 'meera',
    name: 'Meera Nair',
    shortLabel: 'Meera, 24 • Koramangala',
    age: 24,
    area: 'Koramangala',
    role: 'Product Designer',
    neighbourhood: 'Koramangala 4th Block',
    matchScore: 93,
    initials: 'MN',
    accentColor: '#6E7F68',
    vibeTags: ['Quiet WFH', 'Vinyl & Chai', 'Zero Drama'],
    schedule: 'Up 07:30 · Hybrid Design Lab',
    metrics: {
      sleepSync: 92,
      cleanliness: 95,
      budgetFit: 94,
      foodSync: 91,
      socialEnergy: 90,
    },
    bio: 'Hosts relaxed Sunday chai mornings, labels every spice jar, prefers warm ambient lamps over overhead white lights.',
  },
  {
    id: 'kabir',
    name: 'Kabir Kulkarni',
    shortLabel: 'Kabir, 25 • Indiranagar',
    age: 25,
    area: 'Indiranagar',
    role: 'Sound & Product Eng',
    neighbourhood: 'HAL 2nd Stage',
    matchScore: 90,
    initials: 'KK',
    accentColor: '#B88A58',
    vibeTags: ['Home Cook', 'Early Riser', 'Clean Counter'],
    schedule: 'Up 07:00 · Office 4d/wk',
    metrics: {
      sleepSync: 89,
      cleanliness: 92,
      budgetFit: 91,
      foodSync: 88,
      socialEnergy: 93,
    },
    bio: 'Headphone listener during late edits, cooks phenomenal coastal curry on Fridays, loves clean kitchen counters.',
  },
];

export const INITIAL_LOUNGE_RULES: LoungeRule[] = [
  {
    id: 'rule-quiet',
    title: 'Weeknight Wind-Down 23:00',
    detail: 'TV & balcony speakers switch to low ambient after 11 PM Sun–Thu.',
    active: true,
    agreedBy: 3,
  },
  {
    id: 'rule-guests',
    title: '24h Guest Heads-Up',
    detail: 'Quick tap in Flatmates before friends stay over or host dinner.',
    active: true,
    agreedBy: 3,
  },
  {
    id: 'rule-ac',
    title: 'Living Lounge Eco-Temp (24°C)',
    detail: 'Auto ceiling fan + cross-breeze windows before sunset AC.',
    active: true,
    agreedBy: 3,
  },
  {
    id: 'rule-vinyl',
    title: 'Shared Sunday Morning Acoustic',
    detail: 'Filter coffee & shared queue 9 AM – 12 PM in the living lounge.',
    active: false,
    agreedBy: 2,
  },
];

export const INITIAL_EXPENSES: ExpenseItem[] = [
  {
    id: 'exp-1',
    title: 'Blue Tokai & Oat Milk',
    category: 'Groceries',
    amount: 780,
    paidBy: 'Aarav',
    payerInitials: 'AM',
    payerColor: '#C86D51',
    date: 'Today',
    settled: false,
  },
  {
    id: 'exp-2',
    title: 'BESCOM Electricity Bill',
    category: 'Utilities',
    amount: 2640,
    paidBy: 'Meera',
    payerInitials: 'MN',
    payerColor: '#6E7F68',
    date: 'Yesterday',
    settled: false,
  },
  {
    id: 'exp-3',
    title: 'Cook Didi (Monthly Split)',
    category: 'House Help',
    amount: 6600,
    paidBy: 'You',
    payerInitials: 'YU',
    payerColor: '#1C1917',
    date: '01 Dec',
    settled: false,
  },
  {
    id: 'exp-4',
    title: 'ACT Fibernet 300 Mbps',
    category: 'Utilities',
    amount: 1199,
    paidBy: 'Aarav',
    payerInitials: 'AM',
    payerColor: '#C86D51',
    date: '29 Nov',
    settled: true,
  },
];

export const INITIAL_CHORES: ChoreItem[] = [
  {
    id: 'chore-1',
    task: 'Wipe terrazzo kitchen island',
    assignee: 'Aarav',
    cadence: 'Evening',
    done: true,
  },
  {
    id: 'chore-2',
    task: 'Segregate wet compost & dry waste',
    assignee: 'Meera',
    cadence: 'Today · 20:00',
    done: false,
  },
  {
    id: 'chore-3',
    task: 'Refill glass RO water carafe',
    assignee: 'You',
    cadence: 'Daily',
    done: false,
  },
  {
    id: 'chore-4',
    task: 'Mist living room monstera & pothos',
    assignee: 'Aarav',
    cadence: 'Wed / Sun',
    done: true,
  },
];

export const FLAT_ROOMS: FlatRoomAllocation[] = [
  {
    id: 'room-balcony',
    roomName: 'Master Balcony Suite',
    occupant: 'You',
    sqftShare: 39,
    perks: 'En-suite bath + private balcony access',
  },
  {
    id: 'room-courtyard',
    roomName: 'East Courtyard Room',
    occupant: 'Aarav',
    sqftShare: 33,
    perks: 'Morning sunlight + oak wardrobe',
  },
  {
    id: 'room-study',
    roomName: 'Quiet Study Alcove',
    occupant: 'Meera',
    sqftShare: 28,
    perks: 'Dedicated WFH nook + acoustic slats',
  },
];

export const QUIET_MODES: {
  id: QuietModeId;
  label: string;
  short: string;
  description: string;
  accent: string;
}[] = [
  {
    id: 'deep-work',
    label: 'Deep Work Focus',
    short: 'Focus Until 18:30',
    description: 'Calls in progress — knocks paused, kettle friendly.',
    accent: '#6E7F68',
  },
  {
    id: 'quiet-hours',
    label: 'Quiet Hours Mode',
    short: '23:00 – 07:00',
    description: 'Low corridor lighting & headphone mode active.',
    accent: '#2A2521',
  },
  {
    id: 'guest-pass',
    label: 'Guest Check-In',
    short: 'Riya · Dinner 20:00',
    description: 'One friend visiting for dinner on the balcony.',
    accent: '#C45D3E',
  },
  {
    id: 'open-social',
    label: 'Open Door · Social',
    short: 'Chai & Vinyl',
    description: 'Lounge is open — brewing fresh filter coffee.',
    accent: '#B88A58',
  },
];
