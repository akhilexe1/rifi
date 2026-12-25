export type JoinRequestStatus = "pending" | "accepted" | "rejected" | "cancelled";

export function canRequestSeats(availableSeats: number, passengerCount: number): boolean {
  return (
    Number.isInteger(availableSeats) &&
    Number.isInteger(passengerCount) &&
    availableSeats > 0 &&
    passengerCount > 0 &&
    passengerCount <= availableSeats
  );
}

export function confirmationForJoinRequest(status: JoinRequestStatus): "pending" | "confirmed" {
  return status === "accepted" ? "confirmed" : "pending";
}

export function canAddGroupMembers(targetCapacity: number, currentMembers: number, requestedMembers: number): boolean {
  return (
    Number.isInteger(targetCapacity) &&
    Number.isInteger(currentMembers) &&
    Number.isInteger(requestedMembers) &&
    targetCapacity > 0 &&
    currentMembers >= 0 &&
    requestedMembers > 0 &&
    currentMembers + requestedMembers <= targetCapacity
  );
}