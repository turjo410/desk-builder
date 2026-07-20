// Desk Defender — 7-night location definitions.
// Each night has its own background, sprite key prefix (d{N}_), and event set.
// Sprite keys follow the pattern loaded in PreloadScene: d{N}_{name}

export type MovePattern = 'none' | 'roam' | 'hover' | 'flyAcross';
export type HighlightShape = 'rect' | 'ellipse';
export type AccentName = 'olive' | 'lamp' | 'danger' | 'steel';

export interface EventPlacement {
  id: string;
  displayName: string;
  alertText: string;
  shortText: string;
  icon: string;
  x: number; y: number; w: number; h: number;
  accent: AccentName;
  highlight: HighlightShape;
  // sprite keys: telegraph anticipates the event, active is the distraction
  // loop, and resolve shows the successful player action.
  spriteIdle?:      string;
  spriteTelegraph?: string;
  spriteActive?:    string;
  spriteResolve?:   string;
  // `anchor` means the object already exists in the background. Runtime draws
  // motion/light cues around that exact room object instead of compositing a
  // baked-background crop over it.
  renderMode?: 'sprite' | 'anchor';
  spriteScale?:   number;
  spriteYOffset?: number;
  move?: MovePattern;
  moveRx?: number; moveRy?: number;
  telegraphMs: number; graceMs: number;
  escalationMs: number; cooldownMs: number;
  scoreWeight: number; introNight: number;
}

export interface LocationDef {
  key: string;
  background: string;   // Phaser texture key
  vignette: number;     // hex colour for final-push edge vignette
  nightId: number;
  locationName: string;
  events: Record<string, EventPlacement>;
  // When true, non-pest events render as semi-transparent, background-integrated
  // procedural overlays anchored to real scene features instead of the imported
  // sprites (whose art is baked for the original scenes and cannot blend here).
  // Pests keep their clean transparent sprites as flying intruders.
  integratedArt?: boolean;
}

// ── Night 1: Bedroom ─────────────────────────────────────────────────────────
const NIGHT1: LocationDef = {
  key: 'bedroom', background: 'bg_day1', vignette: 0x0c0b14,
  nightId: 1, locationName: 'Your Bedroom',
  events: {
    phone: {
      id:'phone', displayName:"Buzzing Phone", icon:'📱',
      alertText:"Silence the buzzing phone!", shortText:"Silence phone",
      x:198, y:332, w:72, h:58, accent:'steel', highlight:'ellipse',
      renderMode:'anchor',
      telegraphMs:1200, graceMs:800, escalationMs:7000, cooldownMs:4000,
      scoreWeight:1.0, introNight:1,
    },
    door: {
      id:'door', displayName:"Mom's at the Door", icon:'🚪',
      alertText:"Mom's at the door — close it!", shortText:"Close door",
      x:898, y:122, w:92, h:186, accent:'lamp', highlight:'rect',
      renderMode:'anchor',
      telegraphMs:1500, graceMs:1000, escalationMs:8000, cooldownMs:5000,
      scoreWeight:1.0, introNight:1,
    },
    mosquito: {
      id:'mosquito', displayName:"Mosquito", icon:'🦟',
      alertText:"Swat the mosquito!", shortText:"Swat mosquito",
      x:500, y:220, w:76, h:76, accent:'danger', highlight:'ellipse',
      spriteIdle:'d1_clean_mosquito', spriteActive:'d1_clean_mosquito', spriteResolve:'d1_clean_mosquito',
      move:'roam', moveRx:145, moveRy:72,
      telegraphMs:800, graceMs:600, escalationMs:6000, cooldownMs:3500,
      scoreWeight:1.2, introNight:1,
    },
    router: {
      id:'router', displayName:"Wi-Fi Drop", icon:'📡',
      alertText:"Wi-Fi dropped — restart it!", shortText:"Restart Wi-Fi",
      x:742, y:88, w:98, h:62, accent:'olive', highlight:'rect',
      renderMode:'anchor',
      telegraphMs:1000, graceMs:700, escalationMs:8000, cooldownMs:5000,
      scoreWeight:1.0, introNight:2,
    },
    window: {
      id:'window', displayName:"Windy Window", icon:'🌬️',
      alertText:"Wind's getting in — close it!", shortText:"Close window",
      x:490, y:104, w:272, h:152, accent:'steel', highlight:'rect',
      renderMode:'anchor',
      telegraphMs:1200, graceMs:900, escalationMs:9000, cooldownMs:4500,
      scoreWeight:0.9, introNight:2,
    },
    charger: {
      id:'charger', displayName:"Low Battery", icon:'🔋',
      alertText:"Battery low — plug it in!", shortText:"Plug in charger",
      x:332, y:226, w:66, h:82, accent:'lamp', highlight:'rect',
      renderMode:'anchor',
      telegraphMs:1000, graceMs:800, escalationMs:7500, cooldownMs:4000,
      scoreWeight:1.0, introNight:3,
    },
    cat: {
      id:'cat', displayName:"Cat on Desk", icon:'🐱',
      alertText:"Get the cat off the desk!", shortText:"Shoo cat",
      x:452, y:250, w:132, h:96, accent:'lamp', highlight:'ellipse',
      spriteIdle:'d1_cat_in', spriteResolve:'d1_cat_out', spriteYOffset:-6,
      telegraphMs:1400, graceMs:1000, escalationMs:9000, cooldownMs:5500,
      scoreWeight:1.1, introNight:3,
    },
    sleepiness: {
      id:'sleepiness', displayName:"Falling Asleep", icon:'☕',
      alertText:"You're fading — drink coffee!", shortText:"Drink coffee",
      x:416, y:276, w:74, h:74, accent:'olive', highlight:'ellipse',
      renderMode:'anchor',
      telegraphMs:1500, graceMs:1200, escalationMs:7000, cooldownMs:6000,
      scoreWeight:1.1, introNight:4,
    },
  },
};

// ── Night 2: Rooftop (daytime) ────────────────────────────────────────────────
const NIGHT2: LocationDef = {
  key: 'rooftop', background: 'bg_day2', vignette: 0x141420,
  nightId: 2, locationName: 'Rooftop',
  events: {
    phone: {
      id:'phone', displayName:"Buzzing Phone", icon:'📱',
      alertText:"Silence the buzzing phone!", shortText:"Silence phone",
      x:408, y:250, w:92, h:68, accent:'steel', highlight:'ellipse',
      spriteIdle:'d2_clean_phone', spriteActive:'d2_clean_phone', spriteResolve:'d2_clean_phone',
      telegraphMs:1100, graceMs:800, escalationMs:6500, cooldownMs:3800,
      scoreWeight:1.0, introNight:1,
    },
    hatch: {
      id:'hatch', displayName:"Roof Hatch", icon:'🚪',
      alertText:"Someone's coming up — shut the hatch!", shortText:"Shut hatch",
      x:840, y:340, w:120, h:90, accent:'lamp', highlight:'rect',
      spriteIdle:'d2_hatch_closed', spriteActive:'d2_hatch_ajar', spriteResolve:'d2_hatch_open',
      spriteScale:0.85,
      telegraphMs:1500, graceMs:1000, escalationMs:8000, cooldownMs:5000,
      scoreWeight:1.0, introNight:99,
    },
    crow: {
      id:'crow', displayName:"Thieving Crow", icon:'🐦',
      alertText:"A crow's after your notes — shoo it!", shortText:"Shoo crow",
      x:760, y:142, w:154, h:142, accent:'danger', highlight:'ellipse',
      spriteIdle:'d2_clean_crow', spriteActive:'d2_clean_crow', spriteResolve:'d2_clean_crow',
      move:'hover', moveRx:44, moveRy:24,
      telegraphMs:1300, graceMs:900, escalationMs:8200, cooldownMs:5500,
      scoreWeight:1.2, introNight:1,
    },
    router: {
      id:'router', displayName:"Wi-Fi Drop", icon:'📡',
      alertText:"Wi-Fi dropped — restart it!", shortText:"Restart Wi-Fi",
      x:580, y:140, w:100, h:60, accent:'olive', highlight:'rect',
      spriteIdle:'d2_router_ok', spriteActive:'d2_router_bad',
      telegraphMs:1000, graceMs:700, escalationMs:8000, cooldownMs:5000,
      scoreWeight:1.0, introNight:99,
    },
    shirt: {
      id:'shirt', displayName:"Flying Laundry", icon:'👕',
      alertText:"Laundry's blowing away — grab it!", shortText:"Grab laundry",
      x:214, y:154, w:108, h:94, accent:'olive', highlight:'rect',
      spriteIdle:'d2_clean_shirt', spriteActive:'d2_clean_shirt', spriteResolve:'d2_clean_shirt',
      telegraphMs:1200, graceMs:900, escalationMs:7500, cooldownMs:4200,
      scoreWeight:1.0, introNight:1,
    },
    textbook: {
      id:'textbook', displayName:"Scattering Notes", icon:'📕',
      alertText:"Notes flying off — grab them!", shortText:"Grab notes",
      x:620, y:252, w:108, h:82, accent:'lamp', highlight:'rect',
      spriteIdle:'d2_clean_textbook', spriteActive:'d2_clean_textbook', spriteResolve:'d2_clean_textbook',
      telegraphMs:1100, graceMs:800, escalationMs:7000, cooldownMs:4200,
      scoreWeight:1.0, introNight:1,
    },
    drone: {
      id:'drone', displayName:"Nosy Drone", icon:'🚁',
      alertText:"A nosy drone! Wave it off!", shortText:"Shoo drone",
      x:660, y:110, w:138, h:88, accent:'steel', highlight:'ellipse',
      spriteIdle:'d2_clean_drone', spriteActive:'d2_clean_drone', spriteResolve:'d2_clean_drone',
      move:'hover', moveRx:58, moveRy:24,
      telegraphMs:1300, graceMs:900, escalationMs:8000, cooldownMs:5000,
      scoreWeight:1.1, introNight:2,
    },
    fly: {
      id:'fly', displayName:"Annoying Fly", icon:'🪰',
      alertText:"A fly is buzzing around — swat it!", shortText:"Swat fly",
      x:505, y:188, w:72, h:72, accent:'danger', highlight:'ellipse',
      spriteIdle:'d2_clean_fly', spriteActive:'d2_clean_fly', spriteResolve:'d2_clean_fly',
      move:'roam', moveRx:132, moveRy:58,
      telegraphMs:850, graceMs:650, escalationMs:6200, cooldownMs:3600,
      scoreWeight:1.2, introNight:2,
    },
    sleepiness: {
      id:'sleepiness', displayName:"Falling Asleep", icon:'☕',
      alertText:"You're fading — drink coffee!", shortText:"Drink coffee",
      x:415, y:270, w:70, h:70, accent:'olive', highlight:'ellipse',
      spriteIdle:'d2_mug_steam', spriteActive:'d2_mug_fog', spriteResolve:'d2_mug_empty',
      telegraphMs:1500, graceMs:1200, escalationMs:7000, cooldownMs:6000,
      scoreWeight:1.1, introNight:99,
    },
  },
};

// ── Night 3: Watch Party (art) — event objects still use the Library set ─────
const NIGHT3: LocationDef = {
  // Art: sports watch party. Anchors target real features: TV screen (window),
  // side wall panel (door), left console (router), desk mug/laptop area.
  key: 'library', background: 'bg_day3', vignette: 0x141018,
  nightId: 3, locationName: 'Watch Party', integratedArt: true,
  events: {
    phone: {
      id:'phone', displayName:"Buzzing Phone", icon:'📱',
      alertText:"Silence the buzzing phone!", shortText:"Silence phone",
      x:440, y:300, w:80, h:52, accent:'steel', highlight:'ellipse',
      spriteIdle:'d3_phone_idle', spriteActive:'d3_phone_glow', spriteResolve:'d3_phone_buzz',
      telegraphMs:1200, graceMs:800, escalationMs:7000, cooldownMs:4000,
      scoreWeight:1.0, introNight:1,
    },
    door: {
      id:'door', displayName:"Librarian Coming", icon:'🚪',
      alertText:"Librarian approaching — stay quiet!", shortText:"Stay quiet",
      x:912, y:255, w:80, h:250, accent:'lamp', highlight:'rect',
      spriteIdle:'d3_door_closed', spriteActive:'d3_door_ajar', spriteResolve:'d3_door_open',
      spriteScale:0.8,
      telegraphMs:1500, graceMs:1000, escalationMs:8000, cooldownMs:5000,
      scoreWeight:1.0, introNight:1,
    },
    fly: {
      id:'fly', displayName:"Annoying Fly", icon:'🪰',
      alertText:"A fly is buzzing you — swat it!", shortText:"Swat fly",
      x:485, y:180, w:64, h:64, accent:'danger', highlight:'ellipse',
      spriteIdle:'d3_fly_a', spriteActive:'d3_fly_b', spriteResolve:'d3_fly_splat',
      move:'roam', moveRx:150, moveRy:58,
      telegraphMs:800, graceMs:600, escalationMs:6000, cooldownMs:3500,
      scoreWeight:1.2, introNight:1,
    },
    router: {
      id:'router', displayName:"Wi-Fi Drop", icon:'📡',
      alertText:"Library Wi-Fi dropped!", shortText:"Restart Wi-Fi",
      x:205, y:315, w:96, h:56, accent:'olive', highlight:'rect',
      spriteIdle:'d3_router_ok', spriteActive:'d3_router_bad',
      telegraphMs:1000, graceMs:700, escalationMs:8000, cooldownMs:5000,
      scoreWeight:1.0, introNight:2,
    },
    window: {
      id:'window', displayName:"Windy Window", icon:'🌬️',
      alertText:"Window rattling — close it!", shortText:"Close window",
      x:485, y:88, w:255, h:120, accent:'steel', highlight:'rect',
      spriteIdle:'d3_window_closed', spriteActive:'d3_window_open',
      telegraphMs:1200, graceMs:900, escalationMs:9000, cooldownMs:4500,
      scoreWeight:0.9, introNight:2,
    },
    charger: {
      id:'charger', displayName:"Low Battery", icon:'🔋',
      alertText:"Battery low — plug in charger!", shortText:"Plug in charger",
      x:350, y:372, w:66, h:78, accent:'lamp', highlight:'rect',
      spriteIdle:'d3_charger_loose', spriteActive:'d3_battery_low', spriteResolve:'d3_charger_plugged',
      telegraphMs:1000, graceMs:800, escalationMs:7500, cooldownMs:4000,
      scoreWeight:1.0, introNight:3,
    },
    cat: {
      id:'cat', displayName:"Library Cat", icon:'🐱',
      alertText:"The library cat is on your table!", shortText:"Shoo cat",
      x:610, y:250, w:110, h:80, accent:'lamp', highlight:'ellipse',
      spriteIdle:'d3_cat_in', spriteResolve:'d3_cat_out',
      telegraphMs:1400, graceMs:1000, escalationMs:9000, cooldownMs:5500,
      scoreWeight:1.1, introNight:3,
    },
    sleepiness: {
      id:'sleepiness', displayName:"Falling Asleep", icon:'☕',
      alertText:"You're fading — drink coffee!", shortText:"Drink coffee",
      x:405, y:268, w:64, h:64, accent:'olive', highlight:'ellipse',
      spriteIdle:'d3_mug_steam', spriteActive:'d3_mug_fog', spriteResolve:'d3_mug_empty',
      telegraphMs:1500, graceMs:1200, escalationMs:7000, cooldownMs:6000,
      scoreWeight:1.1, introNight:4,
    },
  },
};

// ── Night 4: City Bus (art) — event objects still use the Kitchen set ────────
const NIGHT4: LocationDef = {
  // Art: city bus interior. Anchors: left street windows (window), driver
  // console (router), right wall panel (fridge), desk mug/laptop, open aisle.
  key: 'kitchen', background: 'bg_day4', vignette: 0x0e1016,
  nightId: 4, locationName: 'City Bus', integratedArt: true,
  events: {
    phone: {
      id:'phone', displayName:"Buzzing Phone", icon:'📱',
      alertText:"Silence the buzzing phone!", shortText:"Silence phone",
      x:445, y:300, w:80, h:52, accent:'steel', highlight:'ellipse',
      spriteIdle:'d4_phone_idle', spriteActive:'d4_phone_glow', spriteResolve:'d4_phone_buzz',
      telegraphMs:1200, graceMs:800, escalationMs:7000, cooldownMs:4000,
      scoreWeight:1.0, introNight:1,
    },
    fridge: {
      id:'fridge', displayName:"Fridge Left Open", icon:'🧊',
      alertText:"Roommate left the fridge open — close it!", shortText:"Close fridge",
      x:885, y:250, w:110, h:210, accent:'steel', highlight:'rect',
      spriteIdle:'d4_fridge_closed', spriteActive:'d4_fridge_ajar', spriteResolve:'d4_fridge_open',
      spriteScale:0.72,
      telegraphMs:1500, graceMs:1000, escalationMs:8000, cooldownMs:5000,
      scoreWeight:1.0, introNight:1,
    },
    moth: {
      id:'moth', displayName:"Kitchen Moth", icon:'🦋',
      alertText:"A moth is circling the light — swat it!", shortText:"Swat moth",
      x:485, y:180, w:66, h:66, accent:'danger', highlight:'ellipse',
      spriteIdle:'d4_moth_a', spriteActive:'d4_moth_b', spriteResolve:'d4_moth_splat',
      move:'roam', moveRx:150, moveRy:56,
      telegraphMs:800, graceMs:600, escalationMs:6000, cooldownMs:3500,
      scoreWeight:1.2, introNight:1,
    },
    router: {
      id:'router', displayName:"Wi-Fi Drop", icon:'📡',
      alertText:"Kitchen Wi-Fi dropped!", shortText:"Restart Wi-Fi",
      x:470, y:158, w:96, h:54, accent:'olive', highlight:'rect',
      spriteIdle:'d4_router_ok', spriteActive:'d4_router_bad',
      telegraphMs:1000, graceMs:700, escalationMs:8000, cooldownMs:5000,
      scoreWeight:1.0, introNight:2,
    },
    window: {
      id:'window', displayName:"Windy Window", icon:'🌬️',
      alertText:"Kitchen window banging — close it!", shortText:"Close window",
      x:110, y:180, w:150, h:150, accent:'steel', highlight:'rect',
      spriteIdle:'d4_window_closed', spriteActive:'d4_window_open',
      telegraphMs:1200, graceMs:900, escalationMs:9000, cooldownMs:4500,
      scoreWeight:0.9, introNight:2,
    },
    charger: {
      id:'charger', displayName:"Low Battery", icon:'🔋',
      alertText:"Battery low — plug in charger!", shortText:"Plug in charger",
      x:355, y:372, w:66, h:78, accent:'lamp', highlight:'rect',
      spriteIdle:'d4_charger_loose', spriteActive:'d4_battery_low', spriteResolve:'d4_charger_plugged',
      telegraphMs:1000, graceMs:800, escalationMs:7500, cooldownMs:4000,
      scoreWeight:1.0, introNight:3,
    },
    cat: {
      id:'cat', displayName:"Cat on Counter", icon:'🐱',
      alertText:"Cat jumped on the counter — shoo it!", shortText:"Shoo cat",
      x:610, y:250, w:110, h:80, accent:'lamp', highlight:'ellipse',
      spriteIdle:'d4_cat_in', spriteResolve:'d4_cat_out',
      telegraphMs:1400, graceMs:1000, escalationMs:9000, cooldownMs:5500,
      scoreWeight:1.1, introNight:3,
    },
    sleepiness: {
      id:'sleepiness', displayName:"Falling Asleep", icon:'☕',
      alertText:"You're fading — drink coffee!", shortText:"Drink coffee",
      x:405, y:274, w:64, h:64, accent:'olive', highlight:'ellipse',
      spriteIdle:'d4_mug_steam', spriteActive:'d4_mug_fog', spriteResolve:'d4_mug_empty',
      telegraphMs:1500, graceMs:1200, escalationMs:7000, cooldownMs:6000,
      scoreWeight:1.1, introNight:4,
    },
  },
};

// ── Night 5: Jungle Clearing (art) — event objects still use the Dorm set ────
const NIGHT5: LocationDef = {
  // Art: jungle clearing. Anchors: right tree trunk (door), canopy light gap
  // (window), left log (router), desk mug/laptop, open canopy air for pests.
  key: 'dorm', background: 'bg_day5', vignette: 0x0a1410,
  nightId: 5, locationName: 'Jungle Clearing', integratedArt: true,
  events: {
    phone: {
      id:'phone', displayName:"Buzzing Phone", icon:'📱',
      alertText:"Silence the buzzing phone!", shortText:"Silence phone",
      x:445, y:305, w:80, h:52, accent:'steel', highlight:'ellipse',
      spriteIdle:'d5_phone_idle', spriteActive:'d5_phone_glow', spriteResolve:'d5_phone_buzz',
      telegraphMs:1100, graceMs:800, escalationMs:6500, cooldownMs:3800,
      scoreWeight:1.0, introNight:1,
    },
    door: {
      id:'door', displayName:"Roommate Barging In", icon:'🚪',
      alertText:"Roommate's barging in — stop them!", shortText:"Block door",
      x:815, y:210, w:90, h:250, accent:'lamp', highlight:'rect',
      spriteIdle:'d5_door_closed', spriteActive:'d5_door_ajar', spriteResolve:'d5_door_open',
      spriteScale:0.8,
      telegraphMs:1500, graceMs:1000, escalationMs:8000, cooldownMs:5000,
      scoreWeight:1.0, introNight:1,
    },
    mosquito: {
      id:'mosquito', displayName:"Mosquito", icon:'🦟',
      alertText:"Swat the mosquito!", shortText:"Swat mosquito",
      x:485, y:180, w:64, h:64, accent:'danger', highlight:'ellipse',
      spriteIdle:'d5_mosquito_a', spriteActive:'d5_mosquito_b', spriteResolve:'d5_mosquito_splat',
      move:'roam', moveRx:155, moveRy:60,
      telegraphMs:800, graceMs:600, escalationMs:6000, cooldownMs:3500,
      scoreWeight:1.2, introNight:1,
    },
    router: {
      id:'router', displayName:"Wi-Fi Drop", icon:'📡',
      alertText:"Dorm Wi-Fi dropped!", shortText:"Restart Wi-Fi",
      x:215, y:335, w:96, h:54, accent:'olive', highlight:'rect',
      spriteIdle:'d5_router_ok', spriteActive:'d5_router_bad',
      telegraphMs:1000, graceMs:700, escalationMs:8000, cooldownMs:5000,
      scoreWeight:1.0, introNight:2,
    },
    window: {
      id:'window', displayName:"Windy Window", icon:'🌬️',
      alertText:"Window open — close it!", shortText:"Close window",
      x:485, y:100, w:200, h:110, accent:'steel', highlight:'rect',
      spriteIdle:'d5_window_closed', spriteActive:'d5_window_open',
      telegraphMs:1200, graceMs:900, escalationMs:9000, cooldownMs:4500,
      scoreWeight:0.9, introNight:2,
    },
    charger: {
      id:'charger', displayName:"Low Battery", icon:'🔋',
      alertText:"Battery low — plug in charger!", shortText:"Plug in charger",
      x:350, y:372, w:66, h:78, accent:'lamp', highlight:'rect',
      spriteIdle:'d5_charger_loose', spriteActive:'d5_battery_low', spriteResolve:'d5_charger_plugged',
      telegraphMs:1000, graceMs:800, escalationMs:7500, cooldownMs:4000,
      scoreWeight:1.0, introNight:3,
    },
    dog: {
      id:'dog', displayName:"Dog Distraction", icon:'🐕',
      alertText:"Someone's dog is on your stuff — shoo it!", shortText:"Shoo dog",
      x:610, y:250, w:110, h:80, accent:'lamp', highlight:'ellipse',
      spriteIdle:'d5_dog_in', spriteResolve:'d5_dog_out',
      telegraphMs:1400, graceMs:1000, escalationMs:9000, cooldownMs:5500,
      scoreWeight:1.1, introNight:3,
    },
    sleepiness: {
      id:'sleepiness', displayName:"Falling Asleep", icon:'☕',
      alertText:"You're fading — drink coffee!", shortText:"Drink coffee",
      x:409, y:274, w:64, h:64, accent:'olive', highlight:'ellipse',
      spriteIdle:'d5_mug_steam', spriteActive:'d5_mug_fog', spriteResolve:'d5_mug_empty',
      telegraphMs:1500, graceMs:1200, escalationMs:7000, cooldownMs:6000,
      scoreWeight:1.1, introNight:4,
    },
  },
};

// ── Night 6: Starship Deck (art) — event objects still use the Café set ──────
const NIGHT6: LocationDef = {
  // Art: starship deck. Anchors: galaxy viewport (window), right airlock panel
  // (door), right console screens (router), desk mug/laptop, open deck for pests.
  key: 'cafe', background: 'bg_day6', vignette: 0x0a0e1c,
  nightId: 6, locationName: 'Starship Deck', integratedArt: true,
  events: {
    phone: {
      id:'phone', displayName:"Buzzing Phone", icon:'📱',
      alertText:"Silence the buzzing phone!", shortText:"Silence phone",
      x:445, y:300, w:80, h:52, accent:'steel', highlight:'ellipse',
      spriteIdle:'d6_phone_idle', spriteActive:'d6_phone_glow', spriteResolve:'d6_phone_buzz',
      telegraphMs:1100, graceMs:800, escalationMs:6500, cooldownMs:3800,
      scoreWeight:1.0, introNight:1,
    },
    door: {
      id:'door', displayName:"Café Doorbell", icon:'🔔',
      alertText:"Customer ringing the bell — focus!", shortText:"Ignore bell",
      x:905, y:240, w:92, h:250, accent:'lamp', highlight:'rect',
      spriteIdle:'d6_door_closed', spriteActive:'d6_door_ajar', spriteResolve:'d6_door_open',
      spriteScale:0.78,
      telegraphMs:1500, graceMs:1000, escalationMs:8000, cooldownMs:5000,
      scoreWeight:1.0, introNight:1,
    },
    wasp: {
      id:'wasp', displayName:"Angry Wasp", icon:'🐝',
      alertText:"A wasp is buzzing you — swat it!", shortText:"Swat wasp",
      x:485, y:175, w:70, h:70, accent:'danger', highlight:'ellipse',
      spriteIdle:'d6_wasp_a', spriteActive:'d6_wasp_b',
      move:'roam', moveRx:150, moveRy:58,
      telegraphMs:800, graceMs:600, escalationMs:6000, cooldownMs:3500,
      scoreWeight:1.2, introNight:1,
    },
    router: {
      id:'router', displayName:"Café Wi-Fi Drop", icon:'📡',
      alertText:"Café Wi-Fi dropped!", shortText:"Restart Wi-Fi",
      x:780, y:175, w:100, h:60, accent:'olive', highlight:'rect',
      spriteIdle:'d6_router_ok', spriteActive:'d6_router_bad',
      telegraphMs:1000, graceMs:700, escalationMs:8000, cooldownMs:5000,
      scoreWeight:1.0, introNight:2,
    },
    window: {
      id:'window', displayName:"Street Noise", icon:'🌬️',
      alertText:"Street noise flooding in — close window!", shortText:"Close window",
      x:480, y:100, w:300, h:118, accent:'steel', highlight:'rect',
      spriteIdle:'d6_window_closed', spriteActive:'d6_window_open',
      telegraphMs:1200, graceMs:900, escalationMs:9000, cooldownMs:4500,
      scoreWeight:0.9, introNight:2,
    },
    charger: {
      id:'charger', displayName:"Low Battery", icon:'🔋',
      alertText:"Battery low — plug in charger!", shortText:"Plug in charger",
      x:350, y:372, w:66, h:78, accent:'lamp', highlight:'rect',
      spriteIdle:'d6_charger_loose', spriteActive:'d6_battery_low', spriteResolve:'d6_charger_plugged',
      telegraphMs:1000, graceMs:800, escalationMs:7500, cooldownMs:4000,
      scoreWeight:1.0, introNight:3,
    },
    pigeon: {
      id:'pigeon', displayName:"Street Pigeon", icon:'🐦',
      alertText:"A pigeon landed on your table — shoo it!", shortText:"Shoo pigeon",
      x:610, y:250, w:110, h:80, accent:'lamp', highlight:'ellipse',
      spriteIdle:'d6_pigeon_in', spriteResolve:'d6_pigeon_out',
      telegraphMs:1400, graceMs:1000, escalationMs:9000, cooldownMs:5500,
      scoreWeight:1.1, introNight:3,
    },
    sleepiness: {
      id:'sleepiness', displayName:"Falling Asleep", icon:'☕',
      alertText:"You're fading — drink coffee!", shortText:"Drink coffee",
      x:409, y:270, w:64, h:64, accent:'olive', highlight:'ellipse',
      spriteIdle:'d6_mug_steam', spriteActive:'d6_mug_fog', spriteResolve:'d6_mug_empty',
      telegraphMs:1500, graceMs:1200, escalationMs:7000, cooldownMs:6000,
      scoreWeight:1.1, introNight:4,
    },
  },
};

// ── Night 7: Exam Hall (art) — event objects still use the Storm set ─────────
const NIGHT7: LocationDef = {
  // Art: exam hall (school desk, no laptop/mug). Anchors onto real fixtures:
  // ceiling light (window), standing invigilator (door), a right-side desk
  // device (router), player's desk + a neighbouring desk for phone/charger/coffee.
  key: 'storm', background: 'bg_day7', vignette: 0x0c0e14,
  nightId: 7, locationName: 'Exam Hall', integratedArt: true,
  events: {
    phone: {
      id:'phone', displayName:"Buzzing Phone", icon:'📱',
      alertText:"Silence the buzzing phone!", shortText:"Silence phone",
      x:445, y:300, w:80, h:52, accent:'steel', highlight:'ellipse',
      spriteIdle:'d7_phone_idle', spriteActive:'d7_phone_glow', spriteResolve:'d7_phone_buzz',
      telegraphMs:1000, graceMs:700, escalationMs:6000, cooldownMs:3500,
      scoreWeight:1.0, introNight:1,
    },
    door: {
      id:'door', displayName:"Mom at the Door", icon:'🚪',
      alertText:"Mom's at the door — close it!", shortText:"Close door",
      x:890, y:300, w:90, h:210, accent:'lamp', highlight:'ellipse',
      spriteIdle:'d7_door_closed', spriteActive:'d7_door_ajar', spriteResolve:'d7_door_open',
      spriteScale:0.78,
      telegraphMs:1300, graceMs:900, escalationMs:7500, cooldownMs:4500,
      scoreWeight:1.0, introNight:1,
    },
    mosquito: {
      id:'mosquito', displayName:"Mosquito", icon:'🦟',
      alertText:"Swat the mosquito!", shortText:"Swat mosquito",
      x:485, y:215, w:64, h:64, accent:'danger', highlight:'ellipse',
      spriteIdle:'d7_mosquito_a', spriteActive:'d7_mosquito_b', spriteResolve:'d7_mosquito_splat',
      move:'roam', moveRx:160, moveRy:55,
      telegraphMs:700, graceMs:500, escalationMs:5500, cooldownMs:3000,
      scoreWeight:1.2, introNight:1,
    },
    router: {
      id:'router', displayName:"Wi-Fi Drop", icon:'📡',
      alertText:"Storm knocked out Wi-Fi!", shortText:"Restart Wi-Fi",
      x:765, y:235, w:96, h:56, accent:'olive', highlight:'rect',
      spriteIdle:'d7_router_ok', spriteActive:'d7_router_bad',
      telegraphMs:900, graceMs:600, escalationMs:7500, cooldownMs:4500,
      scoreWeight:1.0, introNight:2,
    },
    window: {
      id:'window', displayName:"Storm Window", icon:'⚡',
      alertText:"Storm raging — close the window!", shortText:"Close window",
      x:255, y:62, w:150, h:64, accent:'steel', highlight:'rect',
      spriteIdle:'d7_window_closed', spriteActive:'d7_window_open',
      telegraphMs:1000, graceMs:700, escalationMs:8000, cooldownMs:4000,
      scoreWeight:1.1, introNight:2,
    },
    charger: {
      id:'charger', displayName:"Low Battery", icon:'🔋',
      alertText:"Battery low — plug in charger!", shortText:"Plug in charger",
      x:400, y:400, w:66, h:78, accent:'lamp', highlight:'rect',
      spriteIdle:'d7_charger_loose', spriteActive:'d7_battery_low', spriteResolve:'d7_charger_plugged',
      telegraphMs:900, graceMs:700, escalationMs:7000, cooldownMs:3500,
      scoreWeight:1.0, introNight:3,
    },
    cat: {
      id:'cat', displayName:"Cat on Desk", icon:'🐱',
      alertText:"Cat's on your desk — shoo it!", shortText:"Shoo cat",
      x:585, y:272, w:108, h:80, accent:'lamp', highlight:'ellipse',
      spriteIdle:'d7_cat_in', spriteResolve:'d7_cat_out', spriteYOffset:-6,
      telegraphMs:1200, graceMs:900, escalationMs:8500, cooldownMs:5000,
      scoreWeight:1.1, introNight:3,
    },
    sleepiness: {
      id:'sleepiness', displayName:"Falling Asleep", icon:'☕',
      alertText:"You're fading — drink coffee!", shortText:"Drink coffee",
      x:300, y:340, w:64, h:64, accent:'olive', highlight:'ellipse',
      spriteIdle:'d7_mug_steam', spriteActive:'d7_mug_fog', spriteResolve:'d7_mug_empty',
      telegraphMs:1400, graceMs:1100, escalationMs:6500, cooldownMs:5500,
      scoreWeight:1.1, introNight:4,
    },
  },
};

// ── Doom Sprint: Rooftop (all events unlocked) ────────────────────────────────
export const ROOFTOP: LocationDef = {
  key: 'rooftop', background: 'bg_day2', vignette: 0x141420,
  nightId: 0, locationName: 'Rooftop',
  events: {
    phone: {
      id:'phone', displayName:"Buzzing Phone", icon:'📱',
      alertText:"Silence the buzzing phone!", shortText:"Silence phone",
      x:405, y:236, w:90, h:62, accent:'steel', highlight:'ellipse',
      spriteIdle:'d2_phone_idle', spriteActive:'d2_phone_glow', spriteResolve:'d2_phone_buzz',
      telegraphMs:1100, graceMs:800, escalationMs:6500, cooldownMs:3800,
      scoreWeight:1.0, introNight:1,
    },
    crow: {
      id:'crow', displayName:"Thieving Crow", icon:'🐦',
      alertText:"A crow's after your notes!", shortText:"Shoo crow",
      x:760, y:130, w:150, h:130, accent:'danger', highlight:'ellipse',
      spriteIdle:'d2_crow_a', spriteActive:'d2_crow_b', spriteResolve:'d2_crow_flap',
      move:'hover', moveRx:44, moveRy:28,
      telegraphMs:1300, graceMs:900, escalationMs:8200, cooldownMs:5500,
      scoreWeight:1.2, introNight:1,
    },
    shirt: {
      id:'shirt', displayName:"Flying Laundry", icon:'👕',
      alertText:"Laundry blowing away — grab it!", shortText:"Grab laundry",
      x:214, y:150, w:108, h:90, accent:'olive', highlight:'rect',
      spriteIdle:'d2_shirt_hung', spriteActive:'d2_shirt_blown',
      telegraphMs:1200, graceMs:900, escalationMs:7500, cooldownMs:4200,
      scoreWeight:1.0, introNight:1,
    },
    textbook: {
      id:'textbook', displayName:"Scattering Notes", icon:'📕',
      alertText:"Notes flying off — grab them!", shortText:"Grab notes",
      x:618, y:244, w:96, h:78, accent:'lamp', highlight:'rect',
      spriteIdle:'d2_textbook_closed', spriteActive:'d2_textbook_open',
      telegraphMs:1100, graceMs:800, escalationMs:7000, cooldownMs:4200,
      scoreWeight:1.0, introNight:1,
    },
    drone: {
      id:'drone', displayName:"Nosy Drone", icon:'🚁',
      alertText:"A nosy drone! Wave it off!", shortText:"Shoo drone",
      x:648, y:98, w:120, h:82, accent:'steel', highlight:'ellipse',
      spriteIdle:'d2_drone_a', spriteActive:'d2_drone_b',
      move:'hover', moveRx:60, moveRy:26,
      telegraphMs:1300, graceMs:900, escalationMs:8000, cooldownMs:5000,
      scoreWeight:1.1, introNight:1,
    },
    hatch: {
      id:'hatch', displayName:"Roof Hatch", icon:'🚪',
      alertText:"Someone coming up the hatch — shut it!", shortText:"Shut hatch",
      x:840, y:340, w:120, h:90, accent:'lamp', highlight:'rect',
      spriteIdle:'d2_hatch_closed', spriteActive:'d2_hatch_ajar', spriteResolve:'d2_hatch_open',
      spriteScale:0.85,
      telegraphMs:1500, graceMs:1000, escalationMs:8000, cooldownMs:5000,
      scoreWeight:1.0, introNight:1,
    },
  },
};

// ── Campaign location map ─────────────────────────────────────────────────────
export const CAMPAIGN_LOCATIONS: LocationDef[] = [
  NIGHT1, NIGHT2, NIGHT3, NIGHT4, NIGHT5, NIGHT6, NIGHT7,
];

export const LOCATIONS: Record<string, LocationDef> = {
  bedroom: NIGHT1, rooftop: ROOFTOP,
  library: NIGHT3, kitchen: NIGHT4,
  dorm: NIGHT5, cafe: NIGHT6, storm: NIGHT7,
};

export const DOOM_EVENTS = ['crow','phone','shirt','textbook','drone','hatch'];
