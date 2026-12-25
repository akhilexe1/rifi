import { describe, expect, it } from "vitest";

import { rankMatches, type MatchCandidate } from "@/lib/matching";

const need = {
  origin: "CMR College Gate",
  destination: "Kompally",
  departAt: "2027-01-10T10:30:00.000Z",
  windowMinutes: 30,
  partySize: 2,
  transport: "any",
};

const base: MatchCandidate = {
  id: "a",
  kind: "ride",
  transport: "car",
  origin: "CMR College Gate",
  destination: "Kompally Bus Stop",
  departAt: "2027-01-10T10:35:00.000Z",
  seatsTotal: 3,
  seatsTaken: 0,
  status: "open",
};

describe("rankMatches", () => {
  it("never suggests a journey without enough remaining capacity", () => {
    expect(rankMatches(need, [{ ...base, seatsTaken: 2 }])).toHaveLength(0);
  });

  it("only suggests active listings", () => {
    expect(rankMatches(need, [{ ...base, status: "cancelled" }, { ...base, status: "full" }])).toHaveLength(0);
  });

  it("respects the transport preference", () => {
    expect(rankMatches({ ...need, transport: "auto" }, [base])).toHaveLength(0);
  });

  it("drops journeys outside the time window", () => {
    expect(rankMatches(need, [{ ...base, departAt: "2027-01-10T13:00:00.000Z" }])).toHaveLength(0);
  });

  it("ranks exact matches first and labels approximate ones honestly", () => {
    const other = { ...base, id: "b", origin: "Kandlakoya Bus Stop" };
    const ranked = rankMatches(need, [other, base]);
    expect(ranked.map((r) => r.candidate.id)).toEqual(["a", "b"]);
    expect(ranked[0]?.approximate).toBe(false);
    expect(ranked[1]?.approximate).toBe(true);
  });
});
