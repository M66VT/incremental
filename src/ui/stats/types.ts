export interface StatLine {
  label: string;
  value: string;
}

export interface StatEntry {
  label: string;
  value: string;
  /** One sentence saying what the stat does. */
  help: string;
  /** Where the value comes from. */
  sources?: StatLine[];
  /** Best value reachable with every upgrade. */
  max?: string;
  /** True while a Satchel item improves this stat. */
  boosted?: boolean;
}

export type StatTabId =
  | 'scythe'
  | 'water'
  | 'harvest'
  | 'giant'
  | 'golden'
  | 'wave'
  | 'butterfly'
  | 'bee'
  | 'dew'
  | 'prestige'
  | 'mill'
  | 'market'
  | 'village'
  | 'boss'
  | 'record';

export interface StatTab {
  id: StatTabId;
  label: string;
  stats: StatEntry[];
}
