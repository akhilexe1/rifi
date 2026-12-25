// Transparent, deterministic matching for ride requests. A match is only a suggestion: nothing here confirms a ride.

export interface MatchNeed {
  origin: string;
  destination: string;
  departAt: string;
  windowMinutes: number;
  partySize: number;
  transport: string;
}

export interface MatchCandidate {
  id: string;
  kind: string;
  transport: string;
  origin: string;
  destination: string;
  departAt: string;
  seatsTotal: number;
  seatsTaken: number;
  status: string;
}

export interface MatchResult<T extends MatchCandidate> {
  candidate: T;
  minutesApart: number;
  approximate: boolean;
  reason: string;
}

const FILLER = /\b(bus|stop|station|railway|metro|gate|circle|junction|college|road|x|cross)\b/g;

export function normalizePlace(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(FILLER, " ").replace(/\s+/g, " ").trim();
}

export function placesCompatible(a: string, b: string): boolean {
  const x = normalizePlace(a);
  const y = normalizePlace(b);
  if (!x || !y) return false;
  return x === y || x.includes(y) || y.includes(x);
}

// Minimum slack so two students leaving about the same time still see each other.
const BASE_SLACK_MINUTES = 45;

export function rankMatches<T extends MatchCandidate>(need: MatchNeed, candidates: T[]): MatchResult<T>[] {
  const needTime = Date.parse(need.departAt);
  const results: MatchResult<T>[] = [];
  for (const candidate of candidates) {
    if (candidate.status !== "open" && candidate.status !== "forming") continue;
    if (candidate.seatsTotal - candidate.seatsTaken < need.partySize) continue;
    if (need.transport !== "any" && candidate.transport !== "any" && candidate.transport !== need.transport) continue;
    if (!placesCompatible(need.destination, candidate.destination)) continue;
    const minutesApart = Math.round(Math.abs(Date.parse(candidate.departAt) - needTime) / 60000);
    if (minutesApart > need.windowMinutes + BASE_SLACK_MINUTES) continue;
    const sameOrigin = placesCompatible(need.origin, candidate.origin);
    const approximate = !sameOrigin || minutesApart > 15;
    const reason = !sameOrigin
      ? "Same destination, different pickup point"
      : minutesApart > 15
        ? `Same route, leaves ${minutesApart} min apart`
        : "Same route and time";
    results.push({ candidate, minutesApart, approximate, reason });
  }
  return results.sort(
    (a, b) => Number(a.approximate) - Number(b.approximate) || a.minutesApart - b.minutesApart || a.candidate.id.localeCompare(b.candidate.id),
  );
}
