export type ModuleId =
  | 'dashboard'
  | 'prediction'
  | 'analytics'
  | 'forecasting'
  | 'heatmap'
  | 'admin';

export interface NationalCrimeRecord {
  year: number;
  murder: number;
  attempt_to_commit_murder: number;
  ch_not_amounting_to_murder: number;
  rape: number;
  kidnapping__abduction: number;
  dacoity: number;
  preparation__assembly_for_dacoity: number;
  robbery: number;
  burglary_housebreaking: number;
  theft: number;
  riots: number;
  criminal_breach_of_trust: number;
  cheating: number;
  counterfeiting: number;
  arson: number;
  hurt: number;
  dowry_deaths: number;
  molestation: number;
  sexual_harassment: number;
  cruelty_by_husband__relatives: number;
  importation_of_girls: number;
  causing_death_by_negligence: number;
  other_ipc_crimes: number;
  total_cognizable_crimes_under_ipc: number;
  population: number;
  total_crimes_per_million: number;
  [key: string]: number | string;
}

export interface StateCrimeRow {
  States_UT: string;
  values: Record<string, number | null>;
}

export interface StateCrimeDataset {
  years: string[];
  rows: StateCrimeRow[];
}

export type GenericRow = Record<string, string | number | null | undefined>;
