export type FocusPhase = 'warmup' | 'lockin' | 'finalpush';
export type GameMode  = 'campaign' | 'doomSprint' | 'perfectWeek';

export interface NightDef {
  id:               number;
  title:            string;
  baseTimeSeconds:  number;
  focusRateByPhase: Record<FocusPhase, number>;
  drainRate:        number;
  availableEvents:  string[];
  maxConcurrency:   number;
  spawnIntervalMs:  number;
}

export interface RunState {
  night:       number;
  score:       number;
  combo:       number;
  comboMult:   number;
  accuracy:    number; // 0-1
  resolves:    number;
  misses:      number;
  startTime:   number;
}
