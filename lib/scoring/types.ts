export type Sport = 'tennis' | 'padel';
export type Format = 'classic' | 'social21';
export type PlayerIndex = 0 | 1;

export interface MatchState {
  sport: Sport;
  format: Format;
  totalSets: number;
  gamesPerSet: number;
  p1Name: string;
  p2Name: string;
  points: [number, number];
  games: [number, number][];
  sets: [number, number];
  currentSet: number;
  serving: PlayerIndex;
  firstServer: PlayerIndex;
  deuceCount: number;
  tiebreak: boolean;
  tiebreakPoints: [number, number];
  matchOver: boolean;
  winner: PlayerIndex | null;
  history: string[];
  isStarPoint: boolean;
  // Social 21 fields
  socialScore: [number, number];
  socialTarget: number;
  socialTiebreak: boolean;
}

/** Snapshot stored in history stack (excludes immutable config + history itself) */
export interface MatchSnapshot {
  points: [number, number];
  games: [number, number][];
  sets: [number, number];
  currentSet: number;
  serving: PlayerIndex;
  deuceCount: number;
  tiebreak: boolean;
  tiebreakPoints: [number, number];
  matchOver: boolean;
  winner: PlayerIndex | null;
  isStarPoint: boolean;
  socialScore: [number, number];
  socialTiebreak: boolean;
}
