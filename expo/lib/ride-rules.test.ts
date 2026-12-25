import { describe, expect, it } from "bun:test";

import { canAddGroupMembers, canRequestSeats, confirmationForJoinRequest } from "./ride-rules";

describe("Rifi ride rules", () => {
  it("never allows a private-ride request to exceed available seats", () => {
    expect(canRequestSeats(2, 2)).toBe(true);
    expect(canRequestSeats(1, 2)).toBe(false);
    expect(canRequestSeats(0, 1)).toBe(false);
    expect(canRequestSeats(2, 0)).toBe(false);
  });

  it("keeps a ride pending until its provider accepts the request", () => {
    expect(confirmationForJoinRequest("pending")).toBe("pending");
    expect(confirmationForJoinRequest("rejected")).toBe("pending");
    expect(confirmationForJoinRequest("accepted")).toBe("confirmed");
  });

  it("keeps a shared group within its target capacity", () => {
    expect(canAddGroupMembers(4, 2, 2)).toBe(true);
    expect(canAddGroupMembers(4, 3, 2)).toBe(false);
    expect(canAddGroupMembers(4, 4, 1)).toBe(false);
  });
});