// Desk Defender — versioned localStorage persistence with safe fallback.

export interface NightRecord {
  score: number;
  grade: string;
}

export interface SaveData {
  version: number;
  highestUnlockedNight: number; // 1..7
  doomUnlocked: boolean;
  campaignComplete: boolean;
  nightBests: Record<number, NightRecord>;
  doomBest: number;
  tutorialSeen: boolean;
  introSeen: boolean;
}

const KEY = 'desk_defender_save_v1';
const VERSION = 1;

function defaults(): SaveData {
  return {
    version: VERSION,
    highestUnlockedNight: 1,
    doomUnlocked: false,
    campaignComplete: false,
    nightBests: {},
    doomBest: 0,
    tutorialSeen: false,
    introSeen: false,
  };
}

class SaveManagerImpl {
  private data: SaveData;

  constructor() {
    this.data = this.read();
  }

  private read(): SaveData {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return defaults();
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      if (typeof parsed !== 'object' || parsed === null) return defaults();
      // merge onto defaults so missing fields are safe
      return { ...defaults(), ...parsed, nightBests: parsed.nightBests ?? {} };
    } catch {
      return defaults();
    }
  }

  private write() {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.data));
    } catch {
      /* storage unavailable / private mode — run in-memory only */
    }
  }

  get(): Readonly<SaveData> {
    return this.data;
  }

  get highestUnlockedNight() {
    return this.data.highestUnlockedNight;
  }

  get doomUnlocked() {
    return this.data.doomUnlocked;
  }

  get campaignComplete() {
    return this.data.campaignComplete;
  }

  get doomBest() {
    return this.data.doomBest;
  }

  nightBest(nightId: number): NightRecord | undefined {
    return this.data.nightBests[nightId];
  }

  markTutorialSeen() {
    this.data.tutorialSeen = true;
    this.write();
  }

  get tutorialSeen() {
    return this.data.tutorialSeen;
  }

  markIntroSeen() {
    this.data.introSeen = true;
    this.write();
  }

  get introSeen() {
    return this.data.introSeen;
  }

  /** Records a campaign night result. Returns whether it's a new best. */
  recordNight(nightId: number, score: number, grade: string, win: boolean): boolean {
    let isBest = false;
    const prev = this.data.nightBests[nightId];
    if (win && (!prev || score > prev.score)) {
      this.data.nightBests[nightId] = { score, grade };
      isBest = true;
    }
    if (win) {
      // Unlock next night
      if (nightId >= this.data.highestUnlockedNight && nightId < 7) {
        this.data.highestUnlockedNight = nightId + 1;
      }
      if (nightId === 7) {
        this.data.campaignComplete = true;
        this.data.doomUnlocked = true;
      }
    }
    this.write();
    return isBest;
  }

  /** Records a Doom Sprint score. Returns whether it's a new best. */
  recordDoom(score: number): boolean {
    let isBest = false;
    if (score > this.data.doomBest) {
      this.data.doomBest = score;
      isBest = true;
    }
    this.write();
    return isBest;
  }

  resetAll() {
    this.data = defaults();
    this.write();
  }
}

export const Save = new SaveManagerImpl();
