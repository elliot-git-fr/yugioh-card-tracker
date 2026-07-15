export type MatchSignals = {
  /** Exact match on the full printed code, including any trailing alternate-art letter. */
  codeExact: boolean;
  /** Exact match after stripping a trailing alternate-art letter from both sides — only meaningful when codeExact is false. */
  codeNormalizedExact: boolean;
  nameFrExact: boolean;
  nameEnExact: boolean;
  namePrefix: boolean;
  /** Highest trigram similarity (0..1) found against either name column. */
  nameSimilarity: number;
};

export type CandidateInput<T> = { card: T; signals: MatchSignals };
export type ScoredCandidate<T> = { card: T; score: number };
export type MatchResolution<T> = { candidates: ScoredCandidate<T>[]; resolved: T | null; ambiguous: boolean };

const CODE_EXACT_SCORE = 120;
const CODE_NORMALIZED_SCORE = 110;
const NAME_FR_SCORE = 90;
const NAME_EN_SCORE = 85;
const NAME_CLOSE_MAX = 65;
/** Similarity at/above which a fuzzy name match is trusted enough to scale past NAME_CLOSE_MAX, up to NAME_HIGH_SIMILARITY_MAX_SCORE — reliable enough to resolve a card by name alone, with no code at all. */
const NAME_HIGH_SIMILARITY_THRESHOLD = 0.92;
const NAME_HIGH_SIMILARITY_MAX_SCORE = 82;
const CODE_NAME_COHERENCE_BONUS = 25;
const CODE_INCOHERENT_PENALTY = 60;
/** A name match is considered "in agreement" with a code match above this trigram similarity, even without an exact/prefix hit. */
const NAME_AGREEMENT_SIMILARITY = 0.5;
/** Below this similarity (and no exact/prefix match), the name is considered to actively contradict a matched code. */
const CODE_MISMATCH_SIMILARITY = 0.2;

/**
 * Lowered from the original 75/20 so a name-only match (exact FR/EN, or a
 * near-exact trigram similarity) can resolve a card on its own without a
 * code — a code-only match (120) clears this with enormous margin either
 * way, so the change only widens what a name can do unaccompanied. Still
 * high enough that a plain prefix match (65) or a merely "close" fuzzy
 * match never resolves alone — those still require a code or land in
 * "ambiguous" for manual confirmation.
 */
const RESOLVE_THRESHOLD = 80;
const RESOLVE_MARGIN = 15;
const MAX_CANDIDATES = 5;
/**
 * Candidates scoring below this are dropped entirely before the list is
 * even shown for manual disambiguation — a code/name signal this weak is
 * indistinguishable from noise, and showing it anyway either invites a bad
 * tap or just clutters the correction screen with irrelevant guesses.
 * Clears a plain name-prefix match (65) and the normalized-code tier (110)
 * but not a low-confidence fuzzy trigram hit. When every candidate falls
 * below this, the caller sees an empty list — `unrecognized`, not a weak
 * "ambiguous" guess.
 */
const MIN_CANDIDATE_SCORE = 40;

/** Code is the priority signal (shorter, more discriminant than a name) — scored above any name match, with a penalty when a matched code's name signals actively disagree (Phase 11/13). */
export function scoreCandidate(signals: MatchSignals): number {
  let score = 0;
  let hasCodeMatch = false;

  if (signals.codeExact) {
    score += CODE_EXACT_SCORE;
    hasCodeMatch = true;
  } else if (signals.codeNormalizedExact) {
    score += CODE_NORMALIZED_SCORE;
    hasCodeMatch = true;
  }

  if (signals.nameFrExact) score += NAME_FR_SCORE;
  else if (signals.nameEnExact) score += NAME_EN_SCORE;
  else if (signals.namePrefix) score += NAME_CLOSE_MAX;
  else if (signals.nameSimilarity >= NAME_HIGH_SIMILARITY_THRESHOLD) {
    const t = (signals.nameSimilarity - NAME_HIGH_SIMILARITY_THRESHOLD) / (1 - NAME_HIGH_SIMILARITY_THRESHOLD);
    score += Math.round(NAME_CLOSE_MAX + t * (NAME_HIGH_SIMILARITY_MAX_SCORE - NAME_CLOSE_MAX));
  } else if (signals.nameSimilarity > 0) score += Math.round(signals.nameSimilarity * NAME_CLOSE_MAX);

  const nameAgrees = signals.nameFrExact || signals.nameEnExact || signals.namePrefix || signals.nameSimilarity >= NAME_AGREEMENT_SIMILARITY;
  // Zero similarity most often just means no name candidate was available
  // to compare at all (common when the name zone OCR fails) — that's not
  // "contradicting" evidence, just absent evidence. Only a *measured*,
  // low-but-nonzero similarity counts as an actual disagreement.
  const nameContradicts =
    !signals.nameFrExact &&
    !signals.nameEnExact &&
    !signals.namePrefix &&
    signals.nameSimilarity > 0 &&
    signals.nameSimilarity < CODE_MISMATCH_SIMILARITY;

  if (hasCodeMatch) {
    if (nameAgrees) score += CODE_NAME_COHERENCE_BONUS;
    else if (nameContradicts) score -= CODE_INCOHERENT_PENALTY;
  }

  return Math.max(0, score);
}

export function scoreCandidates<T>(inputs: CandidateInput<T>[]): ScoredCandidate<T>[] {
  return inputs
    .map((input) => ({ card: input.card, score: scoreCandidate(input.signals) }))
    .filter((c) => c.score >= MIN_CANDIDATE_SCORE)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_CANDIDATES);
}

/** Auto-resolves only when the top candidate clears an absolute bar AND has a clear margin over the runner-up — otherwise the UI must ask the user. */
export function resolveMatch<T>(candidates: ScoredCandidate<T>[]): MatchResolution<T> {
  if (candidates.length === 0) return { candidates, resolved: null, ambiguous: false };

  const [best, second] = candidates;
  const isResolved = best.score >= RESOLVE_THRESHOLD && (!second || best.score - second.score >= RESOLVE_MARGIN);

  return { candidates, resolved: isResolved ? best.card : null, ambiguous: !isResolved };
}
