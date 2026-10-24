/**
 * API client for chess problems D1 backend.
 * Replaces static JSON imports with API calls.
 */

import type { ChessProblem } from '../types';
import { PROBLEM_INDEX_VERSION } from '../data/problemIndexVersion';

const API_BASE = '/api';
// Bump the version suffix after every data import: entries have no expiry, so
// returning browsers would otherwise keep stale problem lists and solutions
// forever. Old versions are deleted below so storage doesn't accumulate.
const CACHE_NAME = 'chess-problems-genre-v2';
try {
  if (typeof caches !== 'undefined') {
    caches.delete('chess-problems-genre-v1').catch(() => {});
  }
} catch { /* Cache API unavailable */ }

/** Cached fetch: check Cache API first, fallback to network and store result */
async function cachedFetch(url: string): Promise<Response> {
  try {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(url);
    if (cached) return cached;
    const res = await fetch(url);
    // Only cache JSON API responses. A 200 that isn't JSON (e.g. an HTML
    // fallback/error page) would otherwise be served from cache forever.
    const isJson = (res.headers.get('content-type') || '').includes('application/json');
    if (res.ok && isJson) {
      // Await so quota errors surface in this try/catch instead of as an
      // unhandled promise rejection
      await cache.put(url, res.clone());
    }
    return res;
  } catch {
    // Cache API unavailable (e.g., opaque origin) — fall back to regular fetch
    return fetch(url);
  }
}

/** Problem without solutionText (list view) */
export interface ProblemMeta {
  id: number;
  fen: string;
  authors: string[];
  sourceName: string;
  sourceYear: number | null;
  stipulation: string;
  moveCount: number;
  genre: string;
  difficulty: string;
  difficultyScore: number;
  pieceCount: number;
  keywords: string[];
  award: string;
}

export interface StatsResponse {
  counts: Record<string, number>;
  moveCounts?: Record<string, Record<string, number>>;
  stipulations: string[];
  keywords: string[];
  yearRange: { min: number; max: number };
  pieceRange: { min: number; max: number };
  moveRange: { min: number; max: number };
}

/**
 * Fetch genre stats (counts, available stipulations, keywords, ranges).
 */
export async function fetchStats(genre?: string): Promise<StatsResponse> {
  const url = genre ? `${API_BASE}/stats?genre=${genre}` : `${API_BASE}/stats`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Stats API error: ${res.status}`);
  return res.json();
}

/**
 * Fetch all problems for a genre (without solutionText).
 * Fetches first page immediately, then remaining pages sequentially.
 * Optional onProgress callback for progressive loading.
 */
export async function fetchAllProblems(
  genre: string,
  onProgress?: (problems: ProblemMeta[], total: number, done: boolean) => void,
): Promise<ProblemMeta[]> {
  const PAGE_SIZE = 5000;
  const allProblems: ProblemMeta[] = [];

  // First page (cached)
  const res = await cachedFetch(`${API_BASE}/problems?genre=${genre}&pageSize=${PAGE_SIZE}&page=0&sortBy=difficulty&sortOrder=asc`);
  if (!res.ok) throw new Error(`Problems API error: ${res.status}`);
  const data: { problems: ProblemMeta[]; total: number } = await res.json();
  allProblems.push(...data.problems);

  if (allProblems.length >= data.total || data.problems.length < PAGE_SIZE) {
    onProgress?.(allProblems, data.total, true);
    return allProblems;
  }

  // Report first page immediately
  onProgress?.(allProblems, data.total, false);

  // Fetch remaining pages (cached) by keyset cursor — OFFSET pagination made
  // the server scan offset+limit rows per page, turning a full genre load
  // quadratic. The cursor pages ride an index and cost ~pageSize rows each.
  // Retry with backoff: transient 5xx used to silently truncate the whole
  // genre (empty theme cloud, wrong filter counts).
  while (allProblems.length < data.total) {
    const last = allProblems[allProblems.length - 1];
    let pageRes: Response | null = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      pageRes = await cachedFetch(`${API_BASE}/problems?genre=${genre}&pageSize=${PAGE_SIZE}&afterScore=${last.difficultyScore}&afterId=${last.id}`);
      if (pageRes.ok) break;
      await new Promise(r => setTimeout(r, 1000 * (attempt + 1)));
    }
    if (!pageRes || !pageRes.ok) break;
    const pageData: { problems: ProblemMeta[]; total: number } = await pageRes.json();
    if (pageData.problems.length === 0) break; // defensive: cursor exhausted
    allProblems.push(...pageData.problems);
    const done = allProblems.length >= data.total || pageData.problems.length < PAGE_SIZE;
    onProgress?.(allProblems, data.total, done);
    if (done) break;
  }

  return allProblems;
}

/**
 * Fetch a page of problems with optional filters.
 */
export async function fetchProblemsPage(genre: string, page: number, pageSize = 1000, filters?: Record<string, string>): Promise<{ problems: ProblemMeta[]; total: number }> {
  const params = new URLSearchParams({ genre, pageSize: String(pageSize), page: String(page), sortBy: 'difficulty', sortOrder: 'asc' });
  if (filters) {
    for (const [k, v] of Object.entries(filters)) {
      if (v) params.set(k, v);
    }
  }
  const res = await fetch(`${API_BASE}/problems?${params}`);
  if (!res.ok) throw new Error(`Problems API error: ${res.status}`);
  return res.json();
}

/**
 * Fetch a single problem with full solutionText for solving.
 */
export async function fetchProblem(id: number): Promise<ProblemMeta & { solutionText: string }> {
  const res = await cachedFetch(`${API_BASE}/problems/${id}`);
  if (!res.ok) throw new Error(`Problem ${id} not found: ${res.status}`);
  return res.json();
}

/** Fetch problem metadata only (cached, lightweight — for thumbnails/history) */
export async function fetchProblemMeta(id: number): Promise<ProblemMeta> {
  const res = await cachedFetch(`${API_BASE}/problems/${id}`);
  if (!res.ok) throw new Error(`Problem ${id} not found: ${res.status}`);
  return res.json();
}

/** Fetch multiple problems in a single request (for history/bookmarks) */
export async function fetchProblemBatch(ids: number[]): Promise<(ProblemMeta & { solutionText: string })[]> {
  if (ids.length === 0) return [];
  const res = await fetch(`${API_BASE}/problems/batch`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ids }),
  });
  if (!res.ok) throw new Error(`Batch API error: ${res.status}`);
  const data: { problems: (ProblemMeta & { solutionText: string })[] } = await res.json();
  // Cache individual results for future use
  try {
    const cache = await caches.open(CACHE_NAME);
    for (const p of data.problems) {
      const url = `${location.origin}${API_BASE}/problems/${p.id}`;
      cache.put(url, new Response(JSON.stringify(p), {
        headers: { 'Content-Type': 'application/json' },
      }));
    }
  } catch { /* cache unavailable */ }
  return data.problems;
}

/** Lightweight problem entry for lists (no FEN, no authors) */
export interface ProblemStub {
  id: number;
  stipulation: string;
  sourceYear?: number | null;
}

/**
 * Static problem index shipped with the build (public/problem-index/), in the
 * columnar shape written by scripts/build-problem-index.mjs. Served by the
 * Pages CDN, so opening a genre costs zero D1 reads.
 */
interface ProblemIndexFile {
  version: string;
  genre: string;
  count: number;
  stipulations: string[];
  ids: number[];
  stips: number[];
  years: (number | null)[];
}

function decodeProblemIndex(data: ProblemIndexFile, genre: string): ProblemStub[] {
  const { ids, stips, years, stipulations } = data;
  if (data.genre !== genre || !Array.isArray(ids) || !Array.isArray(stips) || !Array.isArray(years)
      || ids.length !== data.count || stips.length !== ids.length || years.length !== ids.length) {
    throw new Error('Problem index file is malformed');
  }
  const out: ProblemStub[] = new Array(ids.length);
  for (let i = 0; i < ids.length; i++) {
    const stipulation = stipulations[stips[i]];
    if (typeof stipulation !== 'string') throw new Error('Problem index file is malformed');
    out[i] = { id: ids[i], stipulation, sourceYear: years[i] };
  }
  return out;
}

/**
 * Fetch lightweight ID+stipulation list for a genre (cached, very fast).
 *
 * The unfiltered list comes from the static index file; if that fails for
 * any reason (missing file, bad shape, network) it falls back to the API
 * endpoint, which is the same data read live from D1.
 */
export async function fetchProblemIndex(genre: string, filters?: Record<string, string>): Promise<ProblemStub[]> {
  if (!filters || Object.values(filters).every(v => !v)) {
    try {
      const res = await cachedFetch(`/problem-index/${genre}-${PROBLEM_INDEX_VERSION}.json`);
      if (res.ok) {
        return decodeProblemIndex(await res.json() as ProblemIndexFile, genre);
      }
    } catch { /* fall through to the API */ }
  }
  // v=2: the index gained sourceYear — the version busts the edge cache and
  // every browser's Cache API copy of the year-less shape.
  const params = new URLSearchParams({ genre, sortBy: 'difficulty', sortOrder: 'asc', v: '2' });
  if (filters) {
    for (const [k, v] of Object.entries(filters)) {
      if (v) params.set(k, v);
    }
  }
  const res = await cachedFetch(`${API_BASE}/problems/ids?${params}`);
  if (!res.ok) throw new Error(`Index API error: ${res.status}`);
  const data: { problems: ProblemStub[] } = await res.json();
  return data.problems;
}

/**
 * Fetch today's daily problem (includes solutionText).
 */
export async function fetchDaily(): Promise<ProblemMeta & { solutionText: string }> {
  // Send client's local date so the daily problem matches the displayed date
  const now = new Date();
  const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  // index.html kicks off this fetch in parallel with the JS bundle download —
  // consume it (once: the Response body is single-use) if the date matches
  const w = window as unknown as { __dailyPreload?: Promise<Response | null>; __dailyPreloadDate?: string };
  if (w.__dailyPreload && w.__dailyPreloadDate === dateStr) {
    const preload = w.__dailyPreload;
    w.__dailyPreload = undefined;
    try {
      const res = await preload;
      if (res && res.ok) return res.json();
    } catch { /* fall through to a fresh fetch */ }
  }
  const res = await fetch(`${API_BASE}/daily?date=${dateStr}`);
  if (!res.ok) throw new Error(`Daily API error: ${res.status}`);
  return res.json();
}

/**
 * Fetch daily problem for a specific date (includes solutionText).
 */
export async function fetchDailyByDate(date: string): Promise<ProblemMeta & { solutionText: string }> {
  const res = await fetch(`${API_BASE}/daily?date=${date}`);
  if (!res.ok) throw new Error(`Daily API error: ${res.status}`);
  return res.json();
}

export interface DailyHistoryEntry extends ProblemMeta {
  date: string;
}

/**
 * Fetch past daily problems (last N days).
 */
export async function fetchDailyHistory(days = 30): Promise<DailyHistoryEntry[]> {
  const res = await fetch(`${API_BASE}/daily/history?days=${days}`);
  if (!res.ok) throw new Error(`Daily history API error: ${res.status}`);
  return res.json();
}

/**
 * Search problems by author name.
 */
export interface SearchResult {
  id: number;
  fen: string;
  authors: string;
  sourceName: string;
  sourceYear: number | null;
  stipulation: string;
  moveCount: number;
  genre: string;
  difficulty: string;
  difficultyScore: number;
  pieceCount: number;
  keywords: string;
  award: string;
}

/**
 * One entry of an author search's match list: id, genre letter, year,
 * stipulation, difficulty score. Deliberately an array — the biggest name in
 * the database matches 3,202 problems, and object keys would triple that.
 */
export type SearchListEntry = [number, string, number | null, string, number];

export const SEARCH_GENRE: Record<string, string> = {
  d: 'direct', h: 'help', s: 'self', e: 'study', r: 'retro',
};

/**
 * The whole match, light. One call per search — the author index is a ~21k-row
 * scan, so paging must not repeat it. Sorting, the genre filter and the page
 * cut all happen on this list; fetchSearchPage then reads only what a page
 * shows.
 */
export async function searchByAuthor(author: string): Promise<SearchListEntry[]> {
  const res = await fetch(`${API_BASE}/search?author=${encodeURIComponent(author)}`);
  if (!res.ok) throw new Error(`Search API error: ${res.status}`);
  const data: { list?: SearchListEntry[] } = await res.json();
  return data.list ?? [];
}

/** Full rows for one page of a match list, in the order given. */
export async function fetchSearchPage(ids: number[]): Promise<SearchResult[]> {
  if (ids.length === 0) return [];
  const res = await fetch(`${API_BASE}/search?ids=${ids.join(',')}`);
  if (!res.ok) throw new Error(`Search API error: ${res.status}`);
  const data: { results: SearchResult[] } = await res.json();
  return data.results;
}

/**
 * Convert ProblemMeta to ChessProblem (without solutionTree — must be built separately).
 */
/**
 * If the solution contains castling but the FEN has no castling rights,
 * infer and add the necessary castling rights based on king/rook positions.
 */
export function fixCastlingRights(fen: string, solutionText?: string): string {
  if (!solutionText) return fen;
  const parts = fen.split(' ');
  if (parts.length < 3 || parts[2] !== '-') return fen; // already has castling rights

  const hasLongCastling = /\b(O-O-O|0-0-0)\b/.test(solutionText);
  // Match O-O/0-0 but NOT O-O-O/0-0-0 (negative lookbehind + lookahead)
  const hasShortCastling = /(?<!O-)(?<!0-)\b(O-O(?!-O)|0-0(?!-0))\b/.test(solutionText);
  if (!hasShortCastling && !hasLongCastling) return fen;

  // Parse board to find king and rook positions
  const ranks = parts[0].split('/');
  let castling = '';

  const findPieces = (rank: string) => {
    const pieces: { piece: string; file: number }[] = [];
    let file = 0;
    for (const ch of rank) {
      if (ch >= '1' && ch <= '8') { file += parseInt(ch); }
      else { pieces.push({ piece: ch, file }); file++; }
    }
    return pieces;
  };

  // White (rank 1 = index 7)
  const rank1 = findPieces(ranks[7]);
  const whiteKing = rank1.find(p => p.piece === 'K');
  if (whiteKing && whiteKing.file === 4) { // King on e1
    if (hasShortCastling && rank1.find(p => p.piece === 'R' && p.file === 7)) castling += 'K';
    if (hasLongCastling && rank1.find(p => p.piece === 'R' && p.file === 0)) castling += 'Q';
  }

  // Black (rank 8 = index 0)
  const rank8 = findPieces(ranks[0]);
  const blackKing = rank8.find(p => p.piece === 'k');
  if (blackKing && blackKing.file === 4) { // King on e8
    if (hasShortCastling && rank8.find(p => p.piece === 'r' && p.file === 7)) castling += 'k';
    if (hasLongCastling && rank8.find(p => p.piece === 'r' && p.file === 0)) castling += 'q';
  }

  if (castling) {
    parts[2] = castling;
    return parts.join(' ');
  }
  return fen;
}

// ── Session ID ──

const SESSION_ID_KEY = 'cp-session-id';

function generateUUID(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  // Fallback
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

/** Get or create a persistent session ID for this browser */
export function getSessionId(): string {
  try {
    let id = localStorage.getItem(SESSION_ID_KEY);
    if (!id) {
      id = generateUUID();
      localStorage.setItem(SESSION_ID_KEY, id);
    }
    return id;
  } catch {
    return generateUUID(); // localStorage unavailable
  }
}

/** Check if dev_mode flag is set in localStorage */
export function isDevMode(): boolean {
  try {
    // Local work (npm run dev) is dev too: it talks to the staging DB and
    // used to land there as real players' records.
    const host = window.location.hostname;
    return localStorage.getItem('cp-dev-mode') === '1' || host.includes('staging') || host === 'localhost' || host === '127.0.0.1';
  } catch {
    return false;
  }
}

// ── Solve Events ──

export interface SolveEventData {
  problemId: number;
  correct: boolean;
  firstMove?: string;
  moves: string[];
  timeSpent?: number;
  hintUsed?: boolean;
  wrongMoveCount?: number;
  genre?: string;
  stipulation?: string;
  source?: string;
}

/** Submit a solve event to the API (fire-and-forget, never throws) */
export async function submitSolveEvent(data: SolveEventData): Promise<void> {
  try {
    // Dedup: don't send duplicate events for the same problem in the same session
    const dedupKey = `cp-solve-sent-${data.problemId}`;
    if (sessionStorage.getItem(dedupKey)) return;

    await fetch(`${API_BASE}/solve-event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        problemId: data.problemId,
        sessionId: getSessionId(),
        dev: isDevMode(),
        correct: data.correct,
        firstMove: data.firstMove,
        moves: data.moves,
        timeSpent: data.timeSpent,
        hintUsed: data.hintUsed,
        wrongMoveCount: data.wrongMoveCount,
        genre: data.genre,
        stipulation: data.stipulation,
        source: data.source,
      }),
    });

    sessionStorage.setItem(dedupKey, '1');
  } catch {
    // Fire-and-forget — don't block solving experience
  }
}

// ── Solve Stats ──

export interface SolveStats {
  problemId: number;
  totalAttempts: number;
  correctCount: number;
  uniqueSolvers: number;
  /** Unique players who finished an attempt (first recorded event per session) */
  players?: number;
  /** Players whose FIRST attempt was correct — retries don't count */
  firstTrySolved?: number;
  accuracyRate: number;
  avgTimeSpent: number | null;
  hintUsedCount: number;
  avgWrongMoves: number | null;
  commonWrongFirstMoves: { move: string; count: number }[];
  commonFirstMoves: { move: string; count: number }[];
  allTriedMoves: { move: string; count: number; wrongCount: number }[];
  movesByNumber: { moveNumber: number; moves: { move: string; count: number; correct: boolean }[] }[];
}

/** Fetch solve statistics for a problem */
export async function fetchSolveStats(problemId: number): Promise<SolveStats> {
  // In dev (localhost, staging) the only records are dev records, so ask
  // for them; otherwise the statistics button never appears there.
  const res = await fetch(`${API_BASE}/solve-stats/${problemId}${isDevMode() ? '?includeDev=1' : ''}`);
  if (!res.ok) throw new Error(`Stats API error: ${res.status}`);
  return res.json();
}

// ── Analytics Event Tracking ──

interface QueuedEvent {
  event: string;
  problemId?: number;
  data?: Record<string, unknown>;
}

let eventBuffer: QueuedEvent[] = [];
let flushTimer: ReturnType<typeof setTimeout> | null = null;
const FLUSH_INTERVAL = 3000; // flush every 3 seconds
const FLUSH_MAX = 50; // flush if buffer reaches this size

function flushEvents(): void {
  if (eventBuffer.length === 0) return;
  const events = eventBuffer;
  eventBuffer = [];
  if (flushTimer) { clearTimeout(flushTimer); flushTimer = null; }

  const payload = JSON.stringify({
    events,
    sessionId: getSessionId(),
    dev: isDevMode(),
  });

  // Prefer sendBeacon for reliability (works on page unload)
  if (navigator.sendBeacon) {
    navigator.sendBeacon(`${API_BASE}/analytics`, payload);
  } else {
    fetch(`${API_BASE}/analytics`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
      keepalive: true,
    }).catch(() => {});
  }
}

// Flush on page unload
if (typeof window !== 'undefined') {
  window.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushEvents();
  });
  window.addEventListener('pagehide', flushEvents);
}

/** Track an analytics event (batched, fire-and-forget) */
export function trackEvent(event: string, problemId?: number, data?: Record<string, unknown>): void {
  eventBuffer.push({ event, problemId, data });
  if (eventBuffer.length >= FLUSH_MAX) {
    flushEvents();
  } else if (!flushTimer) {
    flushTimer = setTimeout(flushEvents, FLUSH_INTERVAL);
  }
}

// Send session_start on first load
if (typeof window !== 'undefined') {
  trackEvent('session_start');
}

// ── My Progress (for migration) ──

export interface MyProgressEntry {
  correct: boolean;
  wrongMoveCount: number;
  hintUsed: boolean;
  genre: string;
}

/** Fetch all solve events for a session (latest per problem) */
export async function fetchMyProgress(sessionId: string): Promise<Record<string, MyProgressEntry>> {
  const res = await fetch(`${API_BASE}/my-progress?sessionId=${encodeURIComponent(sessionId)}`);
  if (!res.ok) throw new Error(`My progress API error: ${res.status}`);
  return res.json();
}

// ── My Rating (for Backup/Restore) ──

export interface MyRating {
  rating: number;
  rd: number;
  vol: number;
  solveCount: number;
  firstEventAt: string | null;
  lastEventAt: string | null;
}

/**
 * The three rated pools. Each keeps its own player rating and its own problem
 * ratings — a number from one pool means nothing in another, the same way a
 * blitz rating says nothing about rapid.
 */
export type RatedGenre = 'direct' | 'self' | 'help' | 'study';

export const RATED_GENRES: RatedGenre[] = ['direct', 'self', 'help', 'study'];

/**
 * Reconstruct a player's current rating from server-side rating_events.
 * Returns null if no events found for the session (i.e. invalid code or fresh session).
 */
export async function fetchMyRating(sessionId: string, genre: RatedGenre = 'direct'): Promise<MyRating | null> {
  const dev = isDevMode() ? 1 : 0;
  const res = await fetch(`${API_BASE}/my-rating?sessionId=${encodeURIComponent(sessionId)}&dev=${dev}&genre=${genre}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`My rating API error: ${res.status}`);
  return res.json();
}

// ── Full snapshot (Sync feature) ──

export type SyncGenre = 'direct' | 'help' | 'self' | 'study' | 'retro';

export interface SyncReviewCard {
  problemId: number;
  stability: number;
  difficulty: number;
  isNew: boolean;
  dueDate: string;
}

export interface MySnapshot {
  /** The direct pool. Kept alongside `ratings` so snapshots written before the
   *  genre split still restore. */
  rating: { rating: number; rd: number; vol: number; solveCount: number } | null;
  /** One entry per rated pool the account has played. */
  ratings?: Partial<Record<RatedGenre, { rating: number; rd: number; vol: number; solveCount: number }>>;
  progress: Record<SyncGenre, Record<string, 'solved' | 'failed'>>;
  timestamps: Record<string, number>;
  bookmarks: Record<SyncGenre, string[]>;
  reviewQueue: Record<string, SyncReviewCard>;
  ratedIds?: string[]; // problems played in Rated Mode (from rating_events)
}

/**
 * Fetch the full server-side snapshot for a session: rating, progress, bookmarks,
 * review queue. Used by the Sync feature to mirror an account onto another device.
 * Returns null when the session has no data (invalid code).
 */
export async function fetchMySnapshot(sessionId: string): Promise<MySnapshot | null> {
  const dev = isDevMode() ? 1 : 0;
  const res = await fetch(`${API_BASE}/my-snapshot?sessionId=${encodeURIComponent(sessionId)}&dev=${dev}`);
  // 404 = no data for this code; 400 = malformed code (e.g. too short).
  // Both mean "invalid code" to the user, not a connection problem.
  if (res.status === 404 || res.status === 400) return null;
  if (!res.ok) throw new Error(`My snapshot API error: ${res.status}`);
  return res.json();
}

// ── Player rating sync (push client value as source of truth) ──

/**
 * Push the client's current Glicko-2 rating to the server. Fire-and-forget;
 * the client's localStorage stays authoritative on this device.
 */
export function pushPlayerRating(
  rating: { rating: number; rd: number; vol: number },
  solveCount?: number,
  genre: RatedGenre = 'direct',
): void {
  const dev = isDevMode();
  fetch(`${API_BASE}/save-rating`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sessionId: getSessionId(),
      rating: rating.rating,
      rd: rating.rd,
      vol: rating.vol,
      ...(typeof solveCount === 'number' ? { solveCount } : {}),
      dev,
      genre,
    }),
    keepalive: true,
  }).catch(() => { /* ignore network errors */ });
}

// ── Bookmark sync ──

/** Push a bookmark add/remove to the server. Fire-and-forget; failures are logged but ignored. */
export function pushBookmark(genre: string, problemId: number, action: 'add' | 'remove'): void {
  const dev = isDevMode();
  fetch(`${API_BASE}/bookmark`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sessionId: getSessionId(),
      genre,
      problemId,
      action,
      dev,
    }),
    keepalive: true,
  }).catch(() => { /* ignore network errors — local state is source of truth until next sync */ });
}

// ── Review state sync ──

/** Upsert a single review card on the server. Fire-and-forget. */
export function pushReviewCard(card: SyncReviewCard): void {
  const dev = isDevMode();
  fetch(`${API_BASE}/review-state`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sessionId: getSessionId(),
      ...card,
      dev,
    }),
    keepalive: true,
  }).catch(() => { /* ignore */ });
}

// ── One-time migration upload ──

/**
 * Upload all locally stored bookmarks + review queue to the server in one call.
 * Server uses INSERT OR IGNORE so existing rows are preserved.
 */
export async function uploadLocalSyncData(payload: {
  bookmarks: Record<string, string[]>;
  reviewQueue: Record<string, SyncReviewCard>;
}): Promise<void> {
  const dev = isDevMode();
  await fetch(`${API_BASE}/sync-upload`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sessionId: getSessionId(),
      dev,
      ...payload,
    }),
  });
}

// ── Site Stats ──

export interface SiteStats {
  uniqueSolvers: number;
  uniqueProblems: number;
  timesSolved: number;
}

/** Fetch aggregate site statistics for the home page */
export async function fetchSiteStats(): Promise<SiteStats> {
  const res = await fetch(`${API_BASE}/site-stats`);
  if (!res.ok) throw new Error(`Site stats API error: ${res.status}`);
  return res.json();
}

// ── Rating Events ──

export interface RatingEventData {
  problemId: number;
  score: number; // 1.0 or 0.0
  playerRating: number;
  playerRd: number;
  playerVol?: number;
  genre?: RatedGenre;
}

export interface RatingEventResponse {
  ok: boolean;
  duplicate?: boolean;
  problemRating: { rating: number; rd: number };
}

/** Submit a rating event and return updated problem rating */
export async function submitRatingEvent(data: RatingEventData): Promise<RatingEventResponse | null> {
  try {
    const res = await fetch(`${API_BASE}/rating-event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        problemId: data.problemId,
        sessionId: getSessionId(),
        dev: isDevMode(),
        score: data.score,
        playerRating: data.playerRating,
        playerRd: data.playerRd,
        playerVol: data.playerVol ?? 0.06,
        genre: data.genre ?? 'direct',
      }),
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

// ── Rated Mode (Matchmaking) ──

export interface RatedProblemResponse extends ProblemMeta {
  solutionText: string;
  problemRating: number;
}

/** Fetch a random problem matched to the player's rating (excludes already-solved) */
export async function fetchRatedProblem(
  rating: number,
  genre: RatedGenre = 'direct',
): Promise<RatedProblemResponse> {
  const params = new URLSearchParams({
    rating: String(rating),
    sessionId: getSessionId(),
    genre,
  });
  if (isDevMode()) params.set('dev', '1');
  const res = await fetch(`${API_BASE}/rated-problem?${params}`);
  // 404 = genuinely no problems in the rating range; anything else is a
  // server/network failure and must not be reported as "no problems found"
  if (res.status === 404) throw new Error('no-problems-in-range');
  if (!res.ok) throw new Error(`Rated problem API error: ${res.status}`);
  return res.json();
}

export async function fetchProblemRating(problemId: number): Promise<{ rating: number; rd: number; source: string }> {
  const params = new URLSearchParams({ id: String(problemId) });
  if (isDevMode()) params.set('dev', '1');
  const res = await fetch(`${API_BASE}/problem-rating?${params}`);
  if (!res.ok) throw new Error(`Problem rating API error: ${res.status}`);
  return res.json();
}

export function metaToChessProblem(meta: ProblemMeta, solutionText?: string): ChessProblem {
  return {
    id: meta.id,
    fen: fixCastlingRights(meta.fen, solutionText),
    authors: meta.authors,
    sourceName: meta.sourceName,
    sourceYear: meta.sourceYear,
    stipulation: meta.stipulation,
    moveCount: meta.moveCount,
    genre: meta.genre as ChessProblem['genre'],
    difficulty: meta.difficulty,
    difficultyScore: meta.difficultyScore,
    pieceCount: meta.pieceCount,
    solutionTree: [],
    fullSolutionTree: [],
    solutionText: solutionText || '',
    keywords: meta.keywords,
    award: meta.award,
  };
}

// ── Problem reports ──

export interface ProblemFeedbackData {
  problemId: number | null;
  categories: string[];
  comment: string;
  context: Record<string, unknown>;
}

/**
 * Send a "Something looks wrong" report. Resolves to false when the send
 * fails, so the sheet can say so rather than claim a report that never left.
 */
export async function submitProblemFeedback(data: ProblemFeedbackData): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/problem-feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        problemId: data.problemId,
        sessionId: getSessionId(),
        dev: isDevMode(),
        categories: data.categories,
        comment: data.comment,
        context: data.context,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
