import { z } from "zod/v4";

export const KIND = ["ride", "group", "request"] as const;
export const TRANSPORT = ["bike", "scooty", "car", "auto", "cab", "any"] as const;
export const LISTING_STATUS = ["open", "forming", "full", "ready_to_arrange", "arranged", "completed", "cancelled"] as const;
export const MEMBER_STATUS = ["pending", "accepted", "rejected", "cancelled"] as const;
export const AVATAR_TONES = ["burgundy", "rose", "sand", "clay", "plum", "olive"] as const;
export const REPORT_CATEGORY = ["safety", "harassment", "no_show", "fake_listing", "other"] as const;

const iso = z.iso.datetime({ offset: true });

export const Person = z.object({
  id: z.uuid(),
  displayName: z.string(),
  avatarTone: z.string(),
  verified: z.boolean(),
  department: z.string().nullable(),
  yearOfStudy: z.number().nullable(),
});

export const Listing = z.object({
  id: z.uuid(),
  kind: z.enum(KIND),
  transport: z.enum(TRANSPORT),
  origin: z.string(),
  destination: z.string(),
  departAt: iso,
  windowMinutes: z.number(),
  seatsTotal: z.number(),
  seatsTaken: z.number(),
  partySize: z.number(),
  contributionAmount: z.number().nullable(),
  contributionKind: z.enum(["estimate", "agreed"]),
  splitMethod: z.string().nullable(),
  notes: z.string().nullable(),
  vehicleLabel: z.string().nullable(),
  status: z.enum(LISTING_STATUS),
  owner: Person,
  isMine: z.boolean(),
  myRequestId: z.uuid().nullable(),
  myRequestStatus: z.enum(MEMBER_STATUS).nullable(),
  createdAt: iso,
});

export const Member = z.object({
  id: z.uuid(),
  person: Person,
  passengerCount: z.number(),
  status: z.enum(MEMBER_STATUS),
  note: z.string().nullable(),
  createdAt: iso,
});

export const Vehicle = z.object({
  id: z.uuid(),
  vehicleType: z.enum(["bike", "scooty", "car"]),
  makeModel: z.string(),
  registrationRef: z.string(),
  passengerCapacity: z.number(),
  reviewStatus: z.enum(["pending", "approved", "rejected"]),
});

export const Me = z.object({
  id: z.uuid(),
  displayName: z.string(),
  department: z.string().nullable(),
  yearOfStudy: z.number().nullable(),
  avatarTone: z.string(),
  campusName: z.string().nullable(),
  verification: z.enum(["unverified", "pending", "verified", "rejected"]),
  verificationNote: z.string().nullable(),
  accountStatus: z.enum(["active", "suspended"]),
  isModerator: z.boolean(),
  vehicles: z.array(Vehicle),
});

export const Ok = z.object({ ok: z.boolean() });
export { iso };
