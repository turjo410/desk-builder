export type DistractionId =
  | 'phone'
  | 'door'
  | 'mosquito'
  | 'router'
  | 'window'
  | 'charger'
  | 'cat'
  | 'sleepiness';

export type EventState =
  | 'available'
  | 'telegraph'
  | 'active'
  | 'resolving'
  | 'cooldown';

export interface DistractionDef {
  id:           DistractionId;
  displayName:  string;
  alertText:    string;
  shortText:    string;
  introNight:   number;
  hitX:         number; // 0-960
  hitY:         number; // 0-540
  hitW:         number;
  hitH:         number;
  telegraphMs:  number;
  graceMs:      number;
  escalationMs: number;
  cooldownMs:   number;
  scoreWeight:  number;
  icon:         string; // emoji fallback for alert icon
}
