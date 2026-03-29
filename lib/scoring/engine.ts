import type { MatchState, MatchSnapshot, PlayerIndex, Sport, Format } from './types';

const POINT_NAMES = ['0', '15', '30', '40'] as const;
const SPOKEN_POINTS = ['love', 'fifteen', 'thirty', 'forty'] as const;

// ─── Factory ────────────────────────────────────────────────────────────────

export function createMatch(
  sport: Sport,
  format: Format,
  sets: number,
  gamesPerSet: number,
  p1Name: string,
  p2Name: string,
  firstServer: PlayerIndex = 0,
): MatchState {
  return {
    sport,
    format,
    totalSets: format === 'social21' ? 1 : sets,
    gamesPerSet,
    p1Name: p1Name || 'Player 1',
    p2Name: p2Name || 'Player 2',
    points: [0, 0],
    games: [[0, 0]],
    sets: [0, 0],
    currentSet: 0,
    serving: firstServer,
    firstServer,
    deuceCount: 0,
    tiebreak: false,
    tiebreakPoints: [0, 0],
    matchOver: false,
    winner: null,
    history: [],
    isStarPoint: false,
    socialScore: [0, 0],
    socialTarget: 21,
    socialTiebreak: false,
  };
}

// ─── Internal helpers ────────────────────────────────────────────────────────

function cloneMatch(m: MatchState): MatchState {
  return {
    ...m,
    points: [...m.points] as [number, number],
    games: m.games.map((s) => [...s] as [number, number]),
    sets: [...m.sets] as [number, number],
    tiebreakPoints: [...m.tiebreakPoints] as [number, number],
    socialScore: [...m.socialScore] as [number, number],
    history: [...m.history],
  };
}

function saveSnapshot(m: MatchState): string {
  const snap: MatchSnapshot = {
    points: [...m.points] as [number, number],
    games: m.games.map((s) => [...s] as [number, number]),
    sets: [...m.sets] as [number, number],
    currentSet: m.currentSet,
    serving: m.serving,
    deuceCount: m.deuceCount,
    tiebreak: m.tiebreak,
    tiebreakPoints: [...m.tiebreakPoints] as [number, number],
    matchOver: m.matchOver,
    winner: m.winner,
    isStarPoint: m.isStarPoint,
    socialScore: [...m.socialScore] as [number, number],
    socialTiebreak: m.socialTiebreak,
  };
  return JSON.stringify(snap);
}

// ─── Score routing ───────────────────────────────────────────────────────────

export function scorePoint(match: MatchState, playerIdx: PlayerIndex): MatchState {
  if (match.matchOver) return match;
  const m = cloneMatch(match);
  m.history.push(saveSnapshot(match));

  if (m.format === 'social21') return scoreSocial21Point(m, playerIdx);
  if (m.tiebreak) return scoreTiebreakPoint(m, playerIdx);
  return scoreRegularPoint(m, playerIdx);
}

// ─── Social 21 ───────────────────────────────────────────────────────────────

function scoreSocial21Point(m: MatchState, pi: PlayerIndex): MatchState {
  m.socialScore[pi]++;
  const total = m.socialScore[0] + m.socialScore[1];
  const target = m.socialTarget;

  if (total >= target) {
    if (m.socialScore[0] > m.socialScore[1]) {
      m.matchOver = true;
      m.winner = 0;
    } else if (m.socialScore[1] > m.socialScore[0]) {
      m.matchOver = true;
      m.winner = 1;
    } else {
      // Tied at 21 — sudden death continues
      m.socialTiebreak = true;
    }
    if (m.matchOver) return m;
  }

  // Sudden death: next point wins
  if (m.socialTiebreak && m.socialScore[0] !== m.socialScore[1]) {
    m.matchOver = true;
    m.winner = m.socialScore[0] > m.socialScore[1] ? 0 : 1;
    return m;
  }

  // Serve rotation: every 5 points; 21st point returns to firstServer
  if (total === target - 1) {
    m.serving = m.firstServer;
  } else if (total % 5 === 0) {
    m.serving = (1 - m.serving) as PlayerIndex;
  }

  return m;
}

// ─── Classic / Padel ─────────────────────────────────────────────────────────

function scoreRegularPoint(m: MatchState, pi: PlayerIndex): MatchState {
  const oi = (1 - pi) as PlayerIndex;

  if (m.points[0] >= 3 && m.points[1] >= 3) {
    // Star point: sudden death
    if (m.sport === 'padel' && m.isStarPoint) {
      winGame(m, pi);
      return m;
    }
    // Player has advantage → win game
    if (m.points[pi] === 4) {
      winGame(m, pi);
      return m;
    }
    // Opponent had advantage → back to deuce
    if (m.points[oi] === 4) {
      m.points[0] = 3;
      m.points[1] = 3;
      if (m.sport === 'padel') {
        m.deuceCount++;
        if (m.deuceCount >= 2) m.isStarPoint = true;
      }
      return m;
    }
    // Both at 40 → give advantage
    m.points[pi] = 4;
    return m;
  }

  // Player already at 40 (no deuce) → win game
  if (m.points[pi] >= 3) {
    winGame(m, pi);
    return m;
  }

  m.points[pi]++;

  // Reset deuce counter when first reaching 40-40 in padel
  if (m.points[0] === 3 && m.points[1] === 3 && m.sport === 'padel') {
    m.deuceCount = 0;
  }

  return m;
}

function scoreTiebreakPoint(m: MatchState, pi: PlayerIndex): MatchState {
  m.tiebreakPoints[pi]++;
  const tp = m.tiebreakPoints;
  const total = tp[0] + tp[1];

  // Serve change: after 1st point, then every 2 points
  if (total === 1 || (total > 1 && (total - 1) % 2 === 0)) {
    m.serving = (1 - m.serving) as PlayerIndex;
  }

  if (tp[pi] >= 7 && tp[pi] - tp[(1 - pi) as PlayerIndex] >= 2) {
    winGame(m, pi);
  }

  return m;
}

// ─── Game / Set completion (mutate cloned object in place) ───────────────────

function winGame(m: MatchState, pi: PlayerIndex): void {
  const cs = m.currentSet;
  if (!m.games[cs]) m.games[cs] = [0, 0];
  m.games[cs][pi]++;
  m.points = [0, 0];
  m.deuceCount = 0;
  m.isStarPoint = false;
  m.serving = (1 - m.serving) as PlayerIndex;

  const g = m.games[cs];
  const target = m.gamesPerSet;

  if (m.tiebreak) {
    m.tiebreak = false;
    m.tiebreakPoints = [0, 0];
    winSet(m, pi);
    return;
  }

  if (g[pi] >= target && g[pi] - g[(1 - pi) as PlayerIndex] >= 2) {
    winSet(m, pi);
    return;
  }

  if (g[0] === target && g[1] === target) {
    m.tiebreak = true;
    m.tiebreakPoints = [0, 0];
  }
}

function winSet(m: MatchState, pi: PlayerIndex): void {
  m.sets[pi]++;
  const setsNeeded = Math.ceil(m.totalSets / 2);
  if (m.sets[pi] >= setsNeeded) {
    m.matchOver = true;
    m.winner = pi;
    return;
  }
  m.currentSet++;
  m.games.push([0, 0]);
  m.tiebreak = false;
  m.tiebreakPoints = [0, 0];
}

// ─── Undo ────────────────────────────────────────────────────────────────────

export function undoPoint(match: MatchState): MatchState {
  if (match.history.length === 0) return match;
  const m = cloneMatch(match);
  const prev = JSON.parse(m.history.pop()!) as MatchSnapshot;
  return {
    ...m,
    ...prev,
    history: m.history,
    // immutable config preserved
    sport: match.sport,
    format: match.format,
    totalSets: match.totalSets,
    gamesPerSet: match.gamesPerSet,
    p1Name: match.p1Name,
    p2Name: match.p2Name,
    firstServer: match.firstServer,
    socialTarget: match.socialTarget,
  };
}

// ─── Display helpers ─────────────────────────────────────────────────────────

export function getPointDisplay(m: MatchState, pi: PlayerIndex): string {
  if (m.format === 'social21') return String(m.socialScore[pi]);
  if (m.tiebreak) return String(m.tiebreakPoints[pi]);
  if (m.matchOver) return '-';
  const p = m.points[pi];
  const oi = (1 - pi) as PlayerIndex;
  if (m.isStarPoint && m.points[0] >= 3 && m.points[1] >= 3) return '★';
  if (p <= 3) return POINT_NAMES[p];
  if (p === 4) return m.points[oi] === 4 ? '40' : 'AD';
  return String(p);
}

export function isDeuce(m: MatchState): boolean {
  if (m.format === 'social21') return false;
  return !m.tiebreak && m.points[0] >= 3 && m.points[1] >= 3 && m.points[0] === m.points[1];
}

export function isAdvantage(m: MatchState): boolean {
  if (m.format === 'social21') return false;
  return (
    !m.tiebreak &&
    (m.points[0] === 4 || m.points[1] === 4) &&
    m.points[0] !== m.points[1]
  );
}

export function isSocialMatchPoint(m: MatchState): boolean {
  if (m.format !== 'social21') return false;
  const total = m.socialScore[0] + m.socialScore[1];
  return total === m.socialTarget - 1 || m.socialTiebreak;
}

export function socialProgress(m: MatchState): number {
  if (m.format !== 'social21') return 0;
  return (m.socialScore[0] + m.socialScore[1]) / m.socialTarget;
}

// ─── Announcements ───────────────────────────────────────────────────────────

export function getAnnouncement(m: MatchState, prev: MatchSnapshot | null): string {
  if (!prev) return '';

  // Social 21
  if (m.format === 'social21') {
    if (m.matchOver) {
      const w = m.winner === 0 ? m.p1Name : m.p2Name;
      return `Game over. ${w} wins, ${m.socialScore[0]} to ${m.socialScore[1]}.`;
    }
    if (m.socialTiebreak) {
      return `Tied at ${m.socialScore[0]} all. Sudden death.`;
    }
    const total = m.socialScore[0] + m.socialScore[1];
    if (total === m.socialTarget - 1) {
      return `Last point. ${m.socialScore[0]}, ${m.socialScore[1]}.`;
    }
    if (prev.serving !== m.serving) {
      const server = m.serving === 0 ? m.p1Name : m.p2Name;
      return `${m.socialScore[0]}, ${m.socialScore[1]}. ${server} to serve.`;
    }
    return `${m.socialScore[0]}, ${m.socialScore[1]}.`;
  }

  // Match over
  if (m.matchOver) {
    const w = m.winner === 0 ? m.p1Name : m.p2Name;
    return `Game, set, and match, ${w}. ${m.sets[0]} sets to ${m.sets[1]}.`;
  }

  // Set won
  if (m.sets[0] !== prev.sets[0] || m.sets[1] !== prev.sets[1]) {
    const setWinner = m.sets[0] !== prev.sets[0] ? 0 : 1;
    const name = setWinner === 0 ? m.p1Name : m.p2Name;
    const prevSetIdx = m.currentSet - 1;
    const sg = m.games[prevSetIdx] ?? m.games[m.currentSet];
    let t = `Game and set, ${name}. ${sg[0]} games to ${sg[1]}.`;
    t += ` ${m.p1Name} ${m.sets[0]}, ${m.p2Name} ${m.sets[1]}.`;
    if (m.tiebreak) t += ' Tiebreak.';
    return t;
  }

  // Game won
  const prevGames = prev.games[prev.currentSet];
  const curGames = m.games[m.currentSet];
  if (curGames && prevGames && (curGames[0] !== prevGames[0] || curGames[1] !== prevGames[1])) {
    const server = m.serving === 0 ? m.p1Name : m.p2Name;
    if (m.tiebreak) return `Game. Tiebreak. ${server} to serve.`;
    return `Game. ${curGames[0]}, ${curGames[1]}. ${server} to serve.`;
  }

  // Tiebreak points
  if (m.tiebreak) return `${m.tiebreakPoints[0]}, ${m.tiebreakPoints[1]}.`;

  // Star point
  if (m.isStarPoint && m.points[0] >= 3 && m.points[1] >= 3) return 'Star point. Sudden death.';

  // Deuce / Advantage
  if (isDeuce(m)) return 'Deuce.';
  if (isAdvantage(m)) {
    const advName = m.points[0] === 4 ? m.p1Name : m.p2Name;
    return `Advantage, ${advName}.`;
  }

  // Regular point: announce from server's perspective
  const si = m.serving;
  const ri = (1 - si) as PlayerIndex;
  const sp = SPOKEN_POINTS[m.points[si]] ?? String(m.points[si]);
  const rp = SPOKEN_POINTS[m.points[ri]] ?? String(m.points[ri]);
  if (m.points[si] === m.points[ri] && m.points[si] > 0) return `${sp} all.`;
  return `${sp}, ${rp}.`;
}

/** Extract a snapshot (for passing to getAnnouncement as prev) */
export function snapshotOf(m: MatchState): MatchSnapshot {
  return {
    points: [...m.points] as [number, number],
    games: m.games.map((s) => [...s] as [number, number]),
    sets: [...m.sets] as [number, number],
    currentSet: m.currentSet,
    serving: m.serving,
    deuceCount: m.deuceCount,
    tiebreak: m.tiebreak,
    tiebreakPoints: [...m.tiebreakPoints] as [number, number],
    matchOver: m.matchOver,
    winner: m.winner,
    isStarPoint: m.isStarPoint,
    socialScore: [...m.socialScore] as [number, number],
    socialTiebreak: m.socialTiebreak,
  };
}
