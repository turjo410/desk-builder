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
}

// ── Night 1: Bedroom ─────────────────────────────────────────────────────────
const NIGHT1: LocationDef = {
  key: 'bedroom', background: 'bg_day1', vignette: 0x0c0b14,
  nightId: 1, locationName: 'Your Bedroom',
  events: {
    phone: {
      id:'phone', displayName:"Buzzing Phone", icon:'📱',
      alertText:"Silence the buzzing phone!", shortText:"Silence phone",
      x:186, y:300, w:96, h:66, accent:'steel', highlight:'rect',
      spriteIdle:'d1_phone_idle', spriteActive:'d1_phone_glow', spriteResolve:'d1_phone_buzz',
      telegraphMs:1200, graceMs:800, escalationMs:7000, cooldownMs:4000,
      scoreWeight:1.0, introNight:1,
    },
    door: {
      id:'door', displayName:"Mom's at the Door", icon:'🚪',
      alertText:"Mom's at the door — close it!", shortText:"Close door",
      x:900, y:220, w:110, h:300, accent:'lamp', highlight:'rect',
      spriteIdle:'d1_door_closed', spriteActive:'d1_door_ajar', spriteResolve:'d1_door_open',
      spriteScale:0.9,
      telegraphMs:1500, graceMs:1000, escalationMs:8000, cooldownMs:5000,
      scoreWeight:1.0, introNight:1,
    },
    mosquito: {
      id:'mosquito', displayName:"Mosquito", icon:'🦟',
      alertText:"Swat the mosquito!", shortText:"Swat mosquito",
      x:470, y:185, w:66, h:66, accent:'danger', highlight:'ellipse',
      spriteIdle:'d1_mosquito_a', spriteActive:'d1_mosquito_b', spriteResolve:'d1_mosquito_splat',
      move:'roam', moveRx:165, moveRy:78,
      telegraphMs:800, graceMs:600, escalationMs:6000, cooldownMs:3500,
      scoreWeight:1.2, introNight:1,
    },
    router: {
      id:'router', displayName:"Wi-Fi Drop", icon:'📡',
      alertText:"Wi-Fi dropped — restart it!", shortText:"Restart Wi-Fi",
      x:742, y:88, w:98, h:62, accent:'olive', highlight:'rect',
      spriteIdle:'d1_router_ok', spriteActive:'d1_router_bad',
      telegraphMs:1000, graceMs:700, escalationMs:8000, cooldownMs:5000,
      scoreWeight:1.0, introNight:2,
    },
    window: {
      id:'window', displayName:"Windy Window", icon:'🌬️',
      alertText:"Wind's getting in — close it!", shortText:"Close window",
      x:490, y:104, w:272, h:152, accent:'steel', highlight:'rect',
      spriteIdle:'d1_window_closed', spriteActive:'d1_window_open',
      telegraphMs:1200, graceMs:900, escalationMs:9000, cooldownMs:4500,
      scoreWeight:0.9, introNight:2,
    },
    charger: {
      id:'charger', displayName:"Low Battery", icon:'🔋',
      alertText:"Battery low — plug it in!", shortText:"Plug in charger",
      x:332, y:226, w:66, h:82, accent:'lamp', highlight:'rect',
      spriteIdle:'d1_charger_loose', spriteActive:'d1_battery_low', spriteResolve:'d1_charger_plugged',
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
      spriteIdle:'d1_mug_steam', spriteActive:'d1_mug_fog', spriteResolve:'d1_mug_empty',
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
      x:405, y:236, w:90, h:62, accent:'steel', highlight:'ellipse',
      spriteIdle:'d2_phone_idle', spriteActive:'d2_phone_glow', spriteResolve:'d2_phone_buzz',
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
      scoreWeight:1.0, introNight:1,
    },
    crow: {
      id:'crow', displayName:"Thieving Crow", icon:'🐦',
      alertText:"A crow's after your notes — shoo it!", shortText:"Shoo crow",
      x:760, y:130, w:150, h:130, accent:'danger', highlight:'ellipse',
      spriteIdle:'d2_crow_a', spriteActive:'d2_crow_b', spriteResolve:'d2_crow_flap',
      move:'hover', moveRx:44, moveRy:28,
      telegraphMs:1300, graceMs:900, escalationMs:8200, cooldownMs:5500,
      scoreWeight:1.2, introNight:1,
    },
    router: {
      id:'router', displayName:"Wi-Fi Drop", icon:'📡',
      alertText:"Wi-Fi dropped — restart it!", shortText:"Restart Wi-Fi",
      x:580, y:140, w:100, h:60, accent:'olive', highlight:'rect',
      spriteIdle:'d2_router_ok', spriteActive:'d2_router_bad',
      telegraphMs:1000, graceMs:700, escalationMs:8000, cooldownMs:5000,
      scoreWeight:1.0, introNight:2,
    },
    shirt: {
      id:'shirt', displayName:"Flying Laundry", icon:'👕',
      alertText:"Laundry's blowing away — grab it!", shortText:"Grab laundry",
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
      scoreWeight:1.1, introNight:2,
    },
    sleepiness: {
      id:'sleepiness', displayName:"Falling Asleep", icon:'☕',
      alertText:"You're fading — drink coffee!", shortText:"Drink coffee",
      x:415, y:270, w:70, h:70, accent:'olive', highlight:'ellipse',
      spriteIdle:'d2_mug_steam', spriteActive:'d2_mug_fog', spriteResolve:'d2_mug_empty',
      telegraphMs:1500, graceMs:1200, escalationMs:7000, cooldownMs:6000,
      scoreWeight:1.1, introNight:3,
    },
  },
};

// ── Night 3: Library (evening) ────────────────────────────────────────────────
const NIGHT3: LocationDef = {
  key: 'library', background: 'bg_day3', vignette: 0x0a0c18,
  nightId: 3, locationName: 'Library',
  events: {
    phone: {
      id:'phone', displayName:"Buzzing Phone", icon:'📱',
      alertText:"Silence the buzzing phone!", shortText:"Silence phone",
      x:560, y:300, w:90, h:62, accent:'steel', highlight:'ellipse',
      spriteIdle:'d3_phone_idle', spriteActive:'d3_phone_glow', spriteResolve:'d3_phone_buzz',
      telegraphMs:1200, graceMs:800, escalationMs:7000, cooldownMs:4000,
      scoreWeight:1.0, introNight:1,
    },
    door: {
      id:'door', displayName:"Librarian Coming", icon:'🚪',
      alertText:"Librarian approaching — stay quiet!", shortText:"Stay quiet",
      x:60, y:250, w:90, h:280, accent:'lamp', highlight:'rect',
      spriteIdle:'d3_door_closed', spriteActive:'d3_door_ajar', spriteResolve:'d3_door_open',
      spriteScale:0.85,
      telegraphMs:1500, graceMs:1000, escalationMs:8000, cooldownMs:5000,
      scoreWeight:1.0, introNight:1,
    },
    fly: {
      id:'fly', displayName:"Annoying Fly", icon:'🪰',
      alertText:"A fly is buzzing you — swat it!", shortText:"Swat fly",
      x:480, y:200, w:66, h:66, accent:'danger', highlight:'ellipse',
      spriteIdle:'d3_fly_a', spriteActive:'d3_fly_b', spriteResolve:'d3_fly_splat',
      move:'roam', moveRx:160, moveRy:70,
      telegraphMs:800, graceMs:600, escalationMs:6000, cooldownMs:3500,
      scoreWeight:1.2, introNight:1,
    },
    router: {
      id:'router', displayName:"Wi-Fi Drop", icon:'📡',
      alertText:"Library Wi-Fi dropped!", shortText:"Restart Wi-Fi",
      x:760, y:100, w:100, h:60, accent:'olive', highlight:'rect',
      spriteIdle:'d3_router_ok', spriteActive:'d3_router_bad',
      telegraphMs:1000, graceMs:700, escalationMs:8000, cooldownMs:5000,
      scoreWeight:1.0, introNight:2,
    },
    window: {
      id:'window', displayName:"Windy Window", icon:'🌬️',
      alertText:"Window rattling — close it!", shortText:"Close window",
      x:820, y:140, w:120, h:160, accent:'steel', highlight:'rect',
      spriteIdle:'d3_window_closed', spriteActive:'d3_window_open',
      telegraphMs:1200, graceMs:900, escalationMs:9000, cooldownMs:4500,
      scoreWeight:0.9, introNight:2,
    },
    charger: {
      id:'charger', displayName:"Low Battery", icon:'🔋',
      alertText:"Battery low — plug in charger!", shortText:"Plug in charger",
      x:200, y:320, w:80, h:80, accent:'lamp', highlight:'rect',
      spriteIdle:'d3_charger_loose', spriteActive:'d3_battery_low', spriteResolve:'d3_charger_plugged',
      telegraphMs:1000, graceMs:800, escalationMs:7500, cooldownMs:4000,
      scoreWeight:1.0, introNight:3,
    },
    cat: {
      id:'cat', displayName:"Library Cat", icon:'🐱',
      alertText:"The library cat is on your table!", shortText:"Shoo cat",
      x:460, y:260, w:130, h:90, accent:'lamp', highlight:'ellipse',
      spriteIdle:'d3_cat_in', spriteResolve:'d3_cat_out',
      telegraphMs:1400, graceMs:1000, escalationMs:9000, cooldownMs:5500,
      scoreWeight:1.1, introNight:3,
    },
    sleepiness: {
      id:'sleepiness', displayName:"Falling Asleep", icon:'☕',
      alertText:"You're fading — drink coffee!", shortText:"Drink coffee",
      x:400, y:280, w:70, h:70, accent:'olive', highlight:'ellipse',
      spriteIdle:'d3_mug_steam', spriteActive:'d3_mug_fog', spriteResolve:'d3_mug_empty',
      telegraphMs:1500, graceMs:1200, escalationMs:7000, cooldownMs:6000,
      scoreWeight:1.1, introNight:4,
    },
  },
};

// ── Night 4: Late-night Kitchen ───────────────────────────────────────────────
const NIGHT4: LocationDef = {
  key: 'kitchen', background: 'bg_day4', vignette: 0x120a08,
  nightId: 4, locationName: 'Kitchen',
  events: {
    phone: {
      id:'phone', displayName:"Buzzing Phone", icon:'📱',
      alertText:"Silence the buzzing phone!", shortText:"Silence phone",
      x:540, y:310, w:90, h:62, accent:'steel', highlight:'ellipse',
      spriteIdle:'d4_phone_idle', spriteActive:'d4_phone_glow', spriteResolve:'d4_phone_buzz',
      telegraphMs:1200, graceMs:800, escalationMs:7000, cooldownMs:4000,
      scoreWeight:1.0, introNight:1,
    },
    fridge: {
      id:'fridge', displayName:"Fridge Left Open", icon:'🧊',
      alertText:"Roommate left the fridge open — close it!", shortText:"Close fridge",
      x:115, y:200, w:130, h:280, accent:'steel', highlight:'rect',
      spriteIdle:'d4_fridge_closed', spriteActive:'d4_fridge_ajar', spriteResolve:'d4_fridge_open',
      spriteScale:0.9,
      telegraphMs:1500, graceMs:1000, escalationMs:8000, cooldownMs:5000,
      scoreWeight:1.0, introNight:1,
    },
    moth: {
      id:'moth', displayName:"Kitchen Moth", icon:'🦋',
      alertText:"A moth is circling the light — swat it!", shortText:"Swat moth",
      x:480, y:180, w:70, h:70, accent:'danger', highlight:'ellipse',
      spriteIdle:'d4_moth_a', spriteActive:'d4_moth_b', spriteResolve:'d4_moth_splat',
      move:'roam', moveRx:150, moveRy:65,
      telegraphMs:800, graceMs:600, escalationMs:6000, cooldownMs:3500,
      scoreWeight:1.2, introNight:1,
    },
    router: {
      id:'router', displayName:"Wi-Fi Drop", icon:'📡',
      alertText:"Kitchen Wi-Fi dropped!", shortText:"Restart Wi-Fi",
      x:810, y:160, w:100, h:60, accent:'olive', highlight:'rect',
      spriteIdle:'d4_router_ok', spriteActive:'d4_router_bad',
      telegraphMs:1000, graceMs:700, escalationMs:8000, cooldownMs:5000,
      scoreWeight:1.0, introNight:2,
    },
    window: {
      id:'window', displayName:"Windy Window", icon:'🌬️',
      alertText:"Kitchen window banging — close it!", shortText:"Close window",
      x:420, y:90, w:140, h:130, accent:'steel', highlight:'rect',
      spriteIdle:'d4_window_closed', spriteActive:'d4_window_open',
      telegraphMs:1200, graceMs:900, escalationMs:9000, cooldownMs:4500,
      scoreWeight:0.9, introNight:2,
    },
    charger: {
      id:'charger', displayName:"Low Battery", icon:'🔋',
      alertText:"Battery low — plug in charger!", shortText:"Plug in charger",
      x:750, y:340, w:80, h:80, accent:'lamp', highlight:'rect',
      spriteIdle:'d4_charger_loose', spriteActive:'d4_battery_low', spriteResolve:'d4_charger_plugged',
      telegraphMs:1000, graceMs:800, escalationMs:7500, cooldownMs:4000,
      scoreWeight:1.0, introNight:3,
    },
    cat: {
      id:'cat', displayName:"Cat on Counter", icon:'🐱',
      alertText:"Cat jumped on the counter — shoo it!", shortText:"Shoo cat",
      x:640, y:250, w:120, h:90, accent:'lamp', highlight:'ellipse',
      spriteIdle:'d4_cat_in', spriteResolve:'d4_cat_out',
      telegraphMs:1400, graceMs:1000, escalationMs:9000, cooldownMs:5500,
      scoreWeight:1.1, introNight:3,
    },
    sleepiness: {
      id:'sleepiness', displayName:"Falling Asleep", icon:'☕',
      alertText:"You're fading — drink coffee!", shortText:"Drink coffee",
      x:400, y:300, w:70, h:70, accent:'olive', highlight:'ellipse',
      spriteIdle:'d4_mug_steam', spriteActive:'d4_mug_fog', spriteResolve:'d4_mug_empty',
      telegraphMs:1500, graceMs:1200, escalationMs:7000, cooldownMs:6000,
      scoreWeight:1.1, introNight:4,
    },
  },
};

// ── Night 5: Dorm Common Room ─────────────────────────────────────────────────
const NIGHT5: LocationDef = {
  // day5.png contains baked-in numbered markers and placeholder blocks. Use the
  // clean bedroom composition until the approved dorm background is regenerated.
  key: 'dorm', background: 'bg_day1', vignette: 0x0c0c18,
  nightId: 5, locationName: 'Dorm Common Room',
  events: {
    phone: {
      id:'phone', displayName:"Buzzing Phone", icon:'📱',
      alertText:"Silence the buzzing phone!", shortText:"Silence phone",
      x:300, y:330, w:90, h:62, accent:'steel', highlight:'ellipse',
      spriteIdle:'d5_phone_idle', spriteActive:'d5_phone_glow', spriteResolve:'d5_phone_buzz',
      telegraphMs:1100, graceMs:800, escalationMs:6500, cooldownMs:3800,
      scoreWeight:1.0, introNight:1,
    },
    door: {
      id:'door', displayName:"Roommate Barging In", icon:'🚪',
      alertText:"Roommate's barging in — stop them!", shortText:"Block door",
      x:900, y:220, w:110, h:300, accent:'lamp', highlight:'rect',
      spriteIdle:'d5_door_closed', spriteActive:'d5_door_ajar', spriteResolve:'d5_door_open',
      spriteScale:0.9,
      telegraphMs:1500, graceMs:1000, escalationMs:8000, cooldownMs:5000,
      scoreWeight:1.0, introNight:1,
    },
    mosquito: {
      id:'mosquito', displayName:"Mosquito", icon:'🦟',
      alertText:"Swat the mosquito!", shortText:"Swat mosquito",
      x:480, y:190, w:66, h:66, accent:'danger', highlight:'ellipse',
      spriteIdle:'d5_mosquito_a', spriteActive:'d5_mosquito_b', spriteResolve:'d5_mosquito_splat',
      move:'roam', moveRx:165, moveRy:78,
      telegraphMs:800, graceMs:600, escalationMs:6000, cooldownMs:3500,
      scoreWeight:1.2, introNight:1,
    },
    router: {
      id:'router', displayName:"Wi-Fi Drop", icon:'📡',
      alertText:"Dorm Wi-Fi dropped!", shortText:"Restart Wi-Fi",
      x:680, y:380, w:100, h:60, accent:'olive', highlight:'rect',
      spriteIdle:'d5_router_ok', spriteActive:'d5_router_bad',
      telegraphMs:1000, graceMs:700, escalationMs:8000, cooldownMs:5000,
      scoreWeight:1.0, introNight:2,
    },
    window: {
      id:'window', displayName:"Windy Window", icon:'🌬️',
      alertText:"Window open — close it!", shortText:"Close window",
      x:480, y:100, w:200, h:120, accent:'steel', highlight:'rect',
      spriteIdle:'d5_window_closed', spriteActive:'d5_window_open',
      telegraphMs:1200, graceMs:900, escalationMs:9000, cooldownMs:4500,
      scoreWeight:0.9, introNight:2,
    },
    charger: {
      id:'charger', displayName:"Low Battery", icon:'🔋',
      alertText:"Battery low — plug in charger!", shortText:"Plug in charger",
      x:200, y:390, w:80, h:80, accent:'lamp', highlight:'rect',
      spriteIdle:'d5_charger_loose', spriteActive:'d5_battery_low', spriteResolve:'d5_charger_plugged',
      telegraphMs:1000, graceMs:800, escalationMs:7500, cooldownMs:4000,
      scoreWeight:1.0, introNight:3,
    },
    dog: {
      id:'dog', displayName:"Dog Distraction", icon:'🐕',
      alertText:"Someone's dog is on your stuff — shoo it!", shortText:"Shoo dog",
      x:640, y:460, w:130, h:100, accent:'lamp', highlight:'ellipse',
      spriteIdle:'d5_dog_in', spriteResolve:'d5_dog_out',
      telegraphMs:1400, graceMs:1000, escalationMs:9000, cooldownMs:5500,
      scoreWeight:1.1, introNight:3,
    },
    sleepiness: {
      id:'sleepiness', displayName:"Falling Asleep", icon:'☕',
      alertText:"You're fading — drink coffee!", shortText:"Drink coffee",
      x:500, y:380, w:70, h:70, accent:'olive', highlight:'ellipse',
      spriteIdle:'d5_mug_steam', spriteActive:'d5_mug_fog', spriteResolve:'d5_mug_empty',
      telegraphMs:1500, graceMs:1200, escalationMs:7000, cooldownMs:6000,
      scoreWeight:1.1, introNight:4,
    },
  },
};

// ── Night 6: Corner Café ──────────────────────────────────────────────────────
const NIGHT6: LocationDef = {
  key: 'cafe', background: 'bg_day6', vignette: 0x14100a,
  nightId: 6, locationName: 'Corner Café',
  events: {
    phone: {
      id:'phone', displayName:"Buzzing Phone", icon:'📱',
      alertText:"Silence the buzzing phone!", shortText:"Silence phone",
      x:520, y:300, w:90, h:62, accent:'steel', highlight:'ellipse',
      spriteIdle:'d6_phone_idle', spriteActive:'d6_phone_glow', spriteResolve:'d6_phone_buzz',
      telegraphMs:1100, graceMs:800, escalationMs:6500, cooldownMs:3800,
      scoreWeight:1.0, introNight:1,
    },
    door: {
      id:'door', displayName:"Café Doorbell", icon:'🔔',
      alertText:"Customer ringing the bell — focus!", shortText:"Ignore bell",
      x:100, y:180, w:130, h:280, accent:'lamp', highlight:'rect',
      spriteIdle:'d6_door_closed', spriteActive:'d6_door_ajar', spriteResolve:'d6_door_open',
      spriteScale:0.85,
      telegraphMs:1500, graceMs:1000, escalationMs:8000, cooldownMs:5000,
      scoreWeight:1.0, introNight:1,
    },
    wasp: {
      id:'wasp', displayName:"Angry Wasp", icon:'🐝',
      alertText:"A wasp is buzzing you — swat it!", shortText:"Swat wasp",
      x:480, y:180, w:70, h:70, accent:'danger', highlight:'ellipse',
      spriteIdle:'d6_wasp_a', spriteActive:'d6_wasp_b',
      move:'roam', moveRx:155, moveRy:70,
      telegraphMs:800, graceMs:600, escalationMs:6000, cooldownMs:3500,
      scoreWeight:1.2, introNight:1,
    },
    router: {
      id:'router', displayName:"Café Wi-Fi Drop", icon:'📡',
      alertText:"Café Wi-Fi dropped!", shortText:"Restart Wi-Fi",
      x:780, y:140, w:100, h:60, accent:'olive', highlight:'rect',
      spriteIdle:'d6_router_ok', spriteActive:'d6_router_bad',
      telegraphMs:1000, graceMs:700, escalationMs:8000, cooldownMs:5000,
      scoreWeight:1.0, introNight:2,
    },
    window: {
      id:'window', displayName:"Street Noise", icon:'🌬️',
      alertText:"Street noise flooding in — close window!", shortText:"Close window",
      x:200, y:100, w:240, h:160, accent:'steel', highlight:'rect',
      spriteIdle:'d6_window_closed', spriteActive:'d6_window_open',
      telegraphMs:1200, graceMs:900, escalationMs:9000, cooldownMs:4500,
      scoreWeight:0.9, introNight:2,
    },
    charger: {
      id:'charger', displayName:"Low Battery", icon:'🔋',
      alertText:"Battery low — plug in charger!", shortText:"Plug in charger",
      x:720, y:330, w:80, h:80, accent:'lamp', highlight:'rect',
      spriteIdle:'d6_charger_loose', spriteActive:'d6_battery_low', spriteResolve:'d6_charger_plugged',
      telegraphMs:1000, graceMs:800, escalationMs:7500, cooldownMs:4000,
      scoreWeight:1.0, introNight:3,
    },
    pigeon: {
      id:'pigeon', displayName:"Street Pigeon", icon:'🐦',
      alertText:"A pigeon landed on your table — shoo it!", shortText:"Shoo pigeon",
      x:350, y:180, w:120, h:90, accent:'lamp', highlight:'ellipse',
      spriteIdle:'d6_pigeon_in', spriteResolve:'d6_pigeon_out',
      telegraphMs:1400, graceMs:1000, escalationMs:9000, cooldownMs:5500,
      scoreWeight:1.1, introNight:3,
    },
    sleepiness: {
      id:'sleepiness', displayName:"Falling Asleep", icon:'☕',
      alertText:"You're fading — drink coffee!", shortText:"Drink coffee",
      x:450, y:290, w:70, h:70, accent:'olive', highlight:'ellipse',
      spriteIdle:'d6_mug_steam', spriteActive:'d6_mug_fog', spriteResolve:'d6_mug_empty',
      telegraphMs:1500, graceMs:1200, escalationMs:7000, cooldownMs:6000,
      scoreWeight:1.1, introNight:4,
    },
  },
};

// ── Night 7: Stormy Bedroom – Exam Eve ────────────────────────────────────────
const NIGHT7: LocationDef = {
  key: 'storm', background: 'bg_day7', vignette: 0x080814,
  nightId: 7, locationName: 'Bedroom (Storm)',
  events: {
    phone: {
      id:'phone', displayName:"Buzzing Phone", icon:'📱',
      alertText:"Silence the buzzing phone!", shortText:"Silence phone",
      x:186, y:300, w:96, h:66, accent:'steel', highlight:'rect',
      spriteIdle:'d7_phone_idle', spriteActive:'d7_phone_glow', spriteResolve:'d7_phone_buzz',
      telegraphMs:1000, graceMs:700, escalationMs:6000, cooldownMs:3500,
      scoreWeight:1.0, introNight:1,
    },
    door: {
      id:'door', displayName:"Mom at the Door", icon:'🚪',
      alertText:"Mom's at the door — close it!", shortText:"Close door",
      x:900, y:220, w:110, h:300, accent:'lamp', highlight:'rect',
      spriteIdle:'d7_door_closed', spriteActive:'d7_door_ajar', spriteResolve:'d7_door_open',
      spriteScale:0.9,
      telegraphMs:1300, graceMs:900, escalationMs:7500, cooldownMs:4500,
      scoreWeight:1.0, introNight:1,
    },
    mosquito: {
      id:'mosquito', displayName:"Mosquito", icon:'🦟',
      alertText:"Swat the mosquito!", shortText:"Swat mosquito",
      x:470, y:185, w:66, h:66, accent:'danger', highlight:'ellipse',
      spriteIdle:'d7_mosquito_a', spriteActive:'d7_mosquito_b', spriteResolve:'d7_mosquito_splat',
      move:'roam', moveRx:165, moveRy:78,
      telegraphMs:700, graceMs:500, escalationMs:5500, cooldownMs:3000,
      scoreWeight:1.2, introNight:1,
    },
    router: {
      id:'router', displayName:"Wi-Fi Drop", icon:'📡',
      alertText:"Storm knocked out Wi-Fi!", shortText:"Restart Wi-Fi",
      x:742, y:88, w:98, h:62, accent:'olive', highlight:'rect',
      spriteIdle:'d7_router_ok', spriteActive:'d7_router_bad',
      telegraphMs:900, graceMs:600, escalationMs:7500, cooldownMs:4500,
      scoreWeight:1.0, introNight:2,
    },
    window: {
      id:'window', displayName:"Storm Window", icon:'⚡',
      alertText:"Storm raging — close the window!", shortText:"Close window",
      x:490, y:104, w:272, h:152, accent:'danger', highlight:'rect',
      spriteIdle:'d7_window_closed', spriteActive:'d7_window_open',
      telegraphMs:1000, graceMs:700, escalationMs:8000, cooldownMs:4000,
      scoreWeight:1.1, introNight:2,
    },
    charger: {
      id:'charger', displayName:"Low Battery", icon:'🔋',
      alertText:"Battery low — plug in charger!", shortText:"Plug in charger",
      x:332, y:226, w:66, h:82, accent:'lamp', highlight:'rect',
      spriteIdle:'d7_charger_loose', spriteActive:'d7_battery_low', spriteResolve:'d7_charger_plugged',
      telegraphMs:900, graceMs:700, escalationMs:7000, cooldownMs:3500,
      scoreWeight:1.0, introNight:3,
    },
    cat: {
      id:'cat', displayName:"Cat on Desk", icon:'🐱',
      alertText:"Cat's on your desk — shoo it!", shortText:"Shoo cat",
      x:452, y:250, w:132, h:96, accent:'lamp', highlight:'ellipse',
      spriteIdle:'d7_cat_in', spriteResolve:'d7_cat_out', spriteYOffset:-6,
      telegraphMs:1200, graceMs:900, escalationMs:8500, cooldownMs:5000,
      scoreWeight:1.1, introNight:3,
    },
    sleepiness: {
      id:'sleepiness', displayName:"Falling Asleep", icon:'☕',
      alertText:"You're fading — drink coffee!", shortText:"Drink coffee",
      x:416, y:276, w:74, h:74, accent:'olive', highlight:'ellipse',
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
