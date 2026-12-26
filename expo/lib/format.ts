// Pure wording and rule helpers for Rifi screens. No react-native imports: tested with `bun test`.

export type Transport = "bike" | "scooty" | "car" | "auto" | "cab" | "any" | "__unknown__";
export type Kind = "ride" | "group" | "request" | "__unknown__";
export type ListingStatus =
  | "open"
  | "forming"
  | "full"
  | "ready_to_arrange"
  | "arranged"
  | "completed"
  | "cancelled"
  | "__unknown__";
export type MemberStatus = "pending" | "accepted" | "rejected" | "cancelled" | "__unknown__";

export interface ListingFacts {
  kind: Kind;
  transport: Transport;
  status: ListingStatus;
  seatsTotal: number;
  seatsTaken: number;
  isMine: boolean;
  myRequestStatus: MemberStatus | null;
  departAt: string;
  contributionAmount: number | null;
  contributionKind: "estimate" | "agreed" | "__unknown__";
}

const TRANSPORT: Record<Transport, string> = {
  bike: "Bike",
  scooty: "Scooty",
  car: "Car",
  auto: "Auto",
  cab: "Cab",
  any: "Any vehicle",
  __unknown__: "Other",
};

export function transportLabel(t: Transport): string {
  return TRANSPORT[t] ?? "Other";
}

export function kindLabel(kind: Kind, transport: Transport): string {
  if (kind === "ride") return `${transportLabel(transport)} ride`;
  if (kind === "group") return `${transportLabel(transport)} group`;
  if (kind === "request") return "Ride request";
  return "Journey";
}

const STATUS: Record<ListingStatus, string> = {
  open: "Open",
  forming: "Forming",
  full: "Full",
  ready_to_arrange: "Ready to arrange",
  arranged: "Arranged by organiser",
  completed: "Completed",
  cancelled: "Cancelled",
  __unknown__: "Other",
};

export function statusLabel(status: ListingStatus): string {
  return STATUS[status] ?? "Other";
}

export function seatsLeft(l: Pick<ListingFacts, "seatsTotal" | "seatsTaken">): number {
  return Math.max(0, l.seatsTotal - l.seatsTaken);
}

export function seatsLabel(l: Pick<ListingFacts, "seatsTotal" | "seatsTaken" | "kind">): string {
  const left = seatsLeft(l);
  if (l.kind === "request") return left > 0 ? "Looking for a ride" : "Offer accepted";
  if (left === 0) return "No seats left";
  return `${left} of ${l.seatsTotal} seat${l.seatsTotal === 1 ? "" : "s"} open`;
}

/** Contributions are shown only; Rifi never collects them. An estimate is never worded as an agreed amount. */
export function contributionLabel(l: Pick<ListingFacts, "contributionAmount" | "contributionKind">): string {
  if (l.contributionAmount === null) return "No contribution listed";
  const amount = `₹${Number.isInteger(l.contributionAmount) ? l.contributionAmount : l.contributionAmount.toFixed(2)}`;
  return l.contributionKind === "agreed" ? `Agreed ${amount} per person` : `Estimate ${amount} per person`;
}

/** What my own request means. Only an accepted request is a confirmed seat. */
export function myRequestLabel(kind: Kind, status: MemberStatus | null): string | null {
  if (status === null) return null;
  if (status === "pending") return "Waiting for the organiser to accept";
  if (status === "accepted") {
    if (kind === "group") return "You are in this group";
    if (kind === "request") return "Your offer was accepted";
    return "Seat confirmed by the ride provider";
  }
  if (status === "rejected") return "The organiser declined your request";
  if (status === "cancelled") return "You withdrew your request";
  return "Request updated";
}

export interface JoinState {
  canAsk: boolean;
  label: string;
}

/** Whether the Ask to join control is offered, and what it says. Asking never confirms a seat. */
export function joinState(l: ListingFacts, now: number, verified: boolean): JoinState {
  if (l.isMine) return { canAsk: false, label: "This is your journey" };
  if (l.myRequestStatus === "pending") return { canAsk: false, label: "Request sent · waiting for the organiser" };
  if (l.myRequestStatus === "accepted") return { canAsk: false, label: myRequestLabel(l.kind, "accepted") ?? "" };
  if (l.myRequestStatus === "rejected") return { canAsk: false, label: "The organiser declined your request" };
  if (l.status !== "open" && l.status !== "forming") return { canAsk: false, label: "Not accepting requests" };
  if (Date.parse(l.departAt) < now) return { canAsk: false, label: "This journey has left" };
  if (seatsLeft(l) < 1) return { canAsk: false, label: "No seats left" };
  if (!verified) return { canAsk: false, label: "Verify your student status to ask" };
  if (l.kind === "request") return { canAsk: true, label: "Offer to take this student" };
  if (l.kind === "group") return { canAsk: true, label: "Ask to join this group" };
  return { canAsk: true, label: "Ask for a seat" };
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function timeLabel(date: Date): string {
  const h = date.getHours();
  const m = String(date.getMinutes()).padStart(2, "0");
  return `${h % 12 === 0 ? 12 : h % 12}:${m} ${h < 12 ? "AM" : "PM"}`;
}

function dayStart(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

export function departLabel(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Time not set";
  const days = Math.round((dayStart(date) - dayStart(now)) / 86_400_000);
  const day =
    days === 0 ? "Today" : days === 1 ? "Tomorrow" : days === -1 ? "Yesterday" : `${DAYS[date.getDay()]} ${date.getDate()} ${MONTHS[date.getMonth()]}`;
  return `${day}, ${timeLabel(date)}`;
}

export function shortDay(isoDay: string): string {
  const [y, m, d] = isoDay.split("-").map(Number);
  if (!y || !m || !d) return "";
  return DAYS[new Date(y, m - 1, d).getDay()] ?? "";
}

export function reviewedLabel(isoDate: string): string {
  const [y, m] = isoDate.split("-").map(Number);
  if (!y || !m) return "review date not recorded";
  return `reviewed ${MONTHS[m - 1]} ${y}`;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "S";
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "")).toUpperCase();
}

/** A sentence the person can act on, from a failed call. Never a status code or stack. */
export function failureMessage(error: unknown, fallback: string): string {
  if (error && typeof error === "object") {
    const e = error as { status?: number; body?: unknown; name?: string };
    if (e.name === "BackendUnavailableError") return "Rifi's service is not reachable from this preview.";
    const body = e.body as { error?: unknown } | undefined;
    if (typeof e.status === "number" && e.status >= 400 && e.status < 500 && typeof body?.error === "string") {
      if (e.status === 401) return "Sign in to continue.";
      if (body.error === "Invalid input") return "Check the details and try again.";
      return body.error;
    }
  }
  return fallback;
}
