import { describe, expect, test } from "bun:test";

import { contributionLabel, departLabel, failureMessage, joinState, myRequestLabel, seatsLabel, type ListingFacts } from "./format";

const base: ListingFacts = {
  kind: "ride",
  transport: "scooty",
  status: "open",
  seatsTotal: 1,
  seatsTaken: 0,
  isMine: false,
  myRequestStatus: null,
  departAt: "2030-01-01T10:00:00.000Z",
  contributionAmount: 20,
  contributionKind: "estimate",
};
const now = Date.parse("2029-12-31T10:00:00.000Z");

describe("ride rules in wording", () => {
  test("a pending request is never worded as confirmed", () => {
    expect(myRequestLabel("ride", "pending")).toBe("Waiting for the organiser to accept");
    expect(joinState({ ...base, myRequestStatus: "pending" }, now, true)).toEqual({
      canAsk: false,
      label: "Request sent · waiting for the organiser",
    });
  });
  test("a ride is confirmed only after the provider accepts", () => {
    expect(myRequestLabel("ride", "accepted")).toBe("Seat confirmed by the ride provider");
  });
  test("joining a group never says a vehicle is booked", () => {
    expect(myRequestLabel("group", "accepted")).toBe("You are in this group");
  });
  test("no request when capacity is used up", () => {
    expect(joinState({ ...base, seatsTaken: 1 }, now, true).canAsk).toBe(false);
    expect(seatsLabel({ ...base, seatsTaken: 1 })).toBe("No seats left");
  });
  test("unverified students cannot ask", () => {
    expect(joinState(base, now, false)).toEqual({ canAsk: false, label: "Verify your student status to ask" });
    expect(joinState(base, now, true)).toEqual({ canAsk: true, label: "Ask for a seat" });
  });
  test("closed or departed journeys take no requests", () => {
    expect(joinState({ ...base, status: "cancelled" }, now, true).canAsk).toBe(false);
    expect(joinState(base, Date.parse("2030-01-02T00:00:00Z"), true).canAsk).toBe(false);
  });
  test("an estimate is kept apart from an agreed amount", () => {
    expect(contributionLabel(base)).toBe("Estimate ₹20 per person");
    expect(contributionLabel({ ...base, contributionKind: "agreed" })).toBe("Agreed ₹20 per person");
    expect(contributionLabel({ ...base, contributionAmount: null })).toBe("No contribution listed");
  });
});

test("departure wording", () => {
  const at = new Date(2030, 0, 1, 16, 30);
  expect(departLabel(at.toISOString(), new Date(2030, 0, 1, 9, 0))).toBe("Today, 4:30 PM");
  expect(departLabel(at.toISOString(), new Date(2029, 11, 31, 9, 0))).toBe("Tomorrow, 4:30 PM");
});

test("failure wording hides technical detail", () => {
  expect(failureMessage({ status: 409, body: { error: "Not enough seats left to accept this request." } }, "x")).toBe(
    "Not enough seats left to accept this request.",
  );
  expect(failureMessage({ status: 500, body: { error: "Internal error" } }, "Could not load.")).toBe("Could not load.");
});
