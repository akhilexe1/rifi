// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

// An enum value in a response that this build was not generated with reaches screens as this literal.
export const UNKNOWN_ENUM_VALUE = "__unknown__";

interface EnumShape {
  enum?: unknown[];
  props?: Record<string, EnumShape>;
  items?: EnumShape;
  anyOf?: Record<string, EnumShape>;
}

function _knownEnums(value: unknown, shape: EnumShape): unknown {
  if (shape.enum) return shape.enum.includes(value) ? value : UNKNOWN_ENUM_VALUE;
  if (shape.anyOf) {
    const branch = shape.anyOf[value === null ? "null" : Array.isArray(value) ? "array" : typeof value];
    return branch ? _knownEnums(value, branch) : value;
  }
  if (Array.isArray(value)) {
    const items = shape.items;
    return items ? value.map((item) => _knownEnums(item, items)) : value;
  }
  if (value !== null && typeof value === "object" && shape.props) {
    const record = value as Record<string, unknown>;
    for (const [key, prop] of Object.entries(shape.props)) {
      if (Object.prototype.hasOwnProperty.call(record, key)) record[key] = _knownEnums(record[key], prop);
    }
  }
  return value;
}

export interface AddVehicleInput {
  vehicleType: "bike" | "scooty" | "car";
  makeModel: string;
  registrationRef: string;
  passengerCapacity: number;
}
export interface AddVehicleOutput {
  id: string;
  vehicleType: "bike" | "scooty" | "car" | "__unknown__";
  makeModel: string;
  registrationRef: string;
  passengerCapacity: number;
  reviewStatus: "pending" | "approved" | "rejected" | "__unknown__";
}
export function addVehicle(input: AddVehicleInput): Promise<AddVehicleOutput> {
  return api.post<AddVehicleOutput>(`/api/public/vehicles`, input).then((data) => _knownEnums(data, {"props":{"vehicleType":{"enum":["bike","scooty","car"]},"reviewStatus":{"enum":["pending","approved","rejected"]}}}) as AddVehicleOutput);
}

export interface BlockStudentInput {
  userId: string;
}
export interface BlockStudentOutput {
  ok: boolean;
}
export function blockStudent(input: BlockStudentInput): Promise<BlockStudentOutput> {
  return api.post<BlockStudentOutput>(`/api/public/blocks`, input);
}

export interface CreateListingInput {
  kind: "ride" | "group" | "request";
  transport: "bike" | "scooty" | "car" | "auto" | "cab" | "any";
  origin: string;
  destination: string;
  departAt: string;
  windowMinutes?: number;
  seats: number;
  partySize?: number;
  vehicleId?: string;
  contributionAmount?: number;
  contributionKind?: "estimate" | "agreed";
  splitMethod?: string;
  notes?: string;
}
export interface CreateListingOutput {
  id: string;
  kind: "ride" | "group" | "request" | "__unknown__";
  transport: "bike" | "scooty" | "car" | "auto" | "cab" | "any" | "__unknown__";
  origin: string;
  destination: string;
  departAt: string;
  windowMinutes: number;
  seatsTotal: number;
  seatsTaken: number;
  partySize: number;
  contributionAmount: number | null;
  contributionKind: "estimate" | "agreed" | "__unknown__";
  splitMethod: string | null;
  notes: string | null;
  vehicleLabel: string | null;
  status: "open" | "forming" | "full" | "ready_to_arrange" | "arranged" | "completed" | "cancelled" | "__unknown__";
  owner: {
    id: string;
    displayName: string;
    avatarTone: string;
    verified: boolean;
    department: string | null;
    yearOfStudy: number | null;
  };
  isMine: boolean;
  myRequestId: string | null;
  myRequestStatus: ("pending" | "accepted" | "rejected" | "cancelled" | "__unknown__") | null;
  createdAt: string;
}
export function createListing(input: CreateListingInput): Promise<CreateListingOutput> {
  return api.post<CreateListingOutput>(`/api/public/listings`, input).then((data) => _knownEnums(data, {"props":{"kind":{"enum":["ride","group","request"]},"transport":{"enum":["bike","scooty","car","auto","cab","any"]},"contributionKind":{"enum":["estimate","agreed"]},"status":{"enum":["open","forming","full","ready_to_arrange","arranged","completed","cancelled"]},"myRequestStatus":{"anyOf":{"string":{"enum":["pending","accepted","rejected","cancelled"]}}}}}) as CreateListingOutput);
}

export interface CreateReportInput {
  category: "safety" | "harassment" | "no_show" | "fake_listing" | "other";
  description: string;
  reportedUserId?: string;
  listingId?: string;
}
export interface CreateReportOutput {
  ok: boolean;
}
export function createReport(input: CreateReportInput): Promise<CreateReportOutput> {
  return api.post<CreateReportOutput>(`/api/public/reports`, input);
}

export interface DeleteAccountOutput {
  ok: boolean;
}
export function deleteAccount(): Promise<DeleteAccountOutput> {
  return api.delete<DeleteAccountOutput>(`/api/public/me`);
}

export interface GetHomeOutput {
  openRides: number;
  openGroups: number;
  openRequests: number;
  unreadNotifications: number;
  departures: {
    day: string;
    total: number;
  }[];
  upcoming: {
    id: string;
    kind: "ride" | "group" | "request" | "__unknown__";
    transport: "bike" | "scooty" | "car" | "auto" | "cab" | "any" | "__unknown__";
    origin: string;
    destination: string;
    departAt: string;
    windowMinutes: number;
    seatsTotal: number;
    seatsTaken: number;
    partySize: number;
    contributionAmount: number | null;
    contributionKind: "estimate" | "agreed" | "__unknown__";
    splitMethod: string | null;
    notes: string | null;
    vehicleLabel: string | null;
    status: "open" | "forming" | "full" | "ready_to_arrange" | "arranged" | "completed" | "cancelled" | "__unknown__";
    owner: {
      id: string;
      displayName: string;
      avatarTone: string;
      verified: boolean;
      department: string | null;
      yearOfStudy: number | null;
    };
    isMine: boolean;
    myRequestId: string | null;
    myRequestStatus: ("pending" | "accepted" | "rejected" | "cancelled" | "__unknown__") | null;
    createdAt: string;
  }[];
}
export function getHome(): Promise<GetHomeOutput> {
  return api.get<GetHomeOutput>(`/api/public/home`).then((data) => _knownEnums(data, {"props":{"upcoming":{"items":{"props":{"kind":{"enum":["ride","group","request"]},"transport":{"enum":["bike","scooty","car","auto","cab","any"]},"contributionKind":{"enum":["estimate","agreed"]},"status":{"enum":["open","forming","full","ready_to_arrange","arranged","completed","cancelled"]},"myRequestStatus":{"anyOf":{"string":{"enum":["pending","accepted","rejected","cancelled"]}}}}}}}}) as GetHomeOutput);
}

export interface GetListingInput {
  id: string;
}
export interface GetListingOutput {
  listing: {
    id: string;
    kind: "ride" | "group" | "request" | "__unknown__";
    transport: "bike" | "scooty" | "car" | "auto" | "cab" | "any" | "__unknown__";
    origin: string;
    destination: string;
    departAt: string;
    windowMinutes: number;
    seatsTotal: number;
    seatsTaken: number;
    partySize: number;
    contributionAmount: number | null;
    contributionKind: "estimate" | "agreed" | "__unknown__";
    splitMethod: string | null;
    notes: string | null;
    vehicleLabel: string | null;
    status: "open" | "forming" | "full" | "ready_to_arrange" | "arranged" | "completed" | "cancelled" | "__unknown__";
    owner: {
      id: string;
      displayName: string;
      avatarTone: string;
      verified: boolean;
      department: string | null;
      yearOfStudy: number | null;
    };
    isMine: boolean;
    myRequestId: string | null;
    myRequestStatus: ("pending" | "accepted" | "rejected" | "cancelled" | "__unknown__") | null;
    createdAt: string;
  };
  members: {
    id: string;
    person: {
      id: string;
      displayName: string;
      avatarTone: string;
      verified: boolean;
      department: string | null;
      yearOfStudy: number | null;
    };
    passengerCount: number;
    status: "pending" | "accepted" | "rejected" | "cancelled" | "__unknown__";
    note: string | null;
    createdAt: string;
  }[];
  canMessage: boolean;
  suggestions: {
    listing: {
      id: string;
      kind: "ride" | "group" | "request" | "__unknown__";
      transport: "bike" | "scooty" | "car" | "auto" | "cab" | "any" | "__unknown__";
      origin: string;
      destination: string;
      departAt: string;
      windowMinutes: number;
      seatsTotal: number;
      seatsTaken: number;
      partySize: number;
      contributionAmount: number | null;
      contributionKind: "estimate" | "agreed" | "__unknown__";
      splitMethod: string | null;
      notes: string | null;
      vehicleLabel: string | null;
      status: "open" | "forming" | "full" | "ready_to_arrange" | "arranged" | "completed" | "cancelled" | "__unknown__";
      owner: {
        id: string;
        displayName: string;
        avatarTone: string;
        verified: boolean;
        department: string | null;
        yearOfStudy: number | null;
      };
      isMine: boolean;
      myRequestId: string | null;
      myRequestStatus: ("pending" | "accepted" | "rejected" | "cancelled" | "__unknown__") | null;
      createdAt: string;
    };
    minutesApart: number;
    approximate: boolean;
    reason: string;
  }[];
}
export function getListing(input: GetListingInput): Promise<GetListingOutput> {
  const { id, ...rest } = input;
  return api.get<GetListingOutput>(`/api/public/listings/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"listing":{"props":{"kind":{"enum":["ride","group","request"]},"transport":{"enum":["bike","scooty","car","auto","cab","any"]},"contributionKind":{"enum":["estimate","agreed"]},"status":{"enum":["open","forming","full","ready_to_arrange","arranged","completed","cancelled"]},"myRequestStatus":{"anyOf":{"string":{"enum":["pending","accepted","rejected","cancelled"]}}}}},"members":{"items":{"props":{"status":{"enum":["pending","accepted","rejected","cancelled"]}}}},"suggestions":{"items":{"props":{"listing":{"props":{"kind":{"enum":["ride","group","request"]},"transport":{"enum":["bike","scooty","car","auto","cab","any"]},"contributionKind":{"enum":["estimate","agreed"]},"status":{"enum":["open","forming","full","ready_to_arrange","arranged","completed","cancelled"]},"myRequestStatus":{"anyOf":{"string":{"enum":["pending","accepted","rejected","cancelled"]}}}}}}}}}}) as GetListingOutput);
}

export interface GetMeOutput {
  id: string;
  displayName: string;
  department: string | null;
  yearOfStudy: number | null;
  avatarTone: string;
  campusName: string | null;
  verification: "unverified" | "pending" | "verified" | "rejected" | "__unknown__";
  verificationNote: string | null;
  accountStatus: "active" | "suspended" | "__unknown__";
  isModerator: boolean;
  vehicles: {
    id: string;
    vehicleType: "bike" | "scooty" | "car" | "__unknown__";
    makeModel: string;
    registrationRef: string;
    passengerCapacity: number;
    reviewStatus: "pending" | "approved" | "rejected" | "__unknown__";
  }[];
}
export function getMe(): Promise<GetMeOutput> {
  return api.get<GetMeOutput>(`/api/public/me`).then((data) => _knownEnums(data, {"props":{"verification":{"enum":["unverified","pending","verified","rejected"]},"accountStatus":{"enum":["active","suspended"]},"vehicles":{"items":{"props":{"vehicleType":{"enum":["bike","scooty","car"]},"reviewStatus":{"enum":["pending","approved","rejected"]}}}}}}) as GetMeOutput);
}

export interface GetModerationQueueOutput {
  verifications: {
    id: string;
    person: {
      id: string;
      displayName: string;
      avatarTone: string;
      verified: boolean;
      department: string | null;
      yearOfStudy: number | null;
    };
    rollNumber: string;
    collegeEmail: string | null;
    createdAt: string;
  }[];
  vehicles: {
    id: string;
    person: {
      id: string;
      displayName: string;
      avatarTone: string;
      verified: boolean;
      department: string | null;
      yearOfStudy: number | null;
    };
    vehicleType: string;
    makeModel: string;
    registrationRef: string;
    passengerCapacity: number;
  }[];
  reports: {
    id: string;
    reporter: {
      id: string;
      displayName: string;
      avatarTone: string;
      verified: boolean;
      department: string | null;
      yearOfStudy: number | null;
    };
    reported: {
      id: string;
      displayName: string;
      avatarTone: string;
      verified: boolean;
      department: string | null;
      yearOfStudy: number | null;
    } | null;
    listingId: string | null;
    category: string;
    description: string;
    createdAt: string;
  }[];
}
export function getModerationQueue(): Promise<GetModerationQueueOutput> {
  return api.get<GetModerationQueueOutput>(`/api/public/moderation`);
}

export interface ListBlocksOutput {
  blocked: {
    id: string;
    displayName: string;
    avatarTone: string;
    verified: boolean;
    department: string | null;
    yearOfStudy: number | null;
  }[];
}
export function listBlocks(): Promise<ListBlocksOutput> {
  return api.get<ListBlocksOutput>(`/api/public/blocks`);
}

export interface ListListingsInput {
  kind?: "ride" | "group" | "request";
  transport?: "bike" | "scooty" | "car" | "auto" | "cab" | "any";
  q?: string;
  offset?: number;
}
export interface ListListingsOutput {
  listings: {
    id: string;
    kind: "ride" | "group" | "request" | "__unknown__";
    transport: "bike" | "scooty" | "car" | "auto" | "cab" | "any" | "__unknown__";
    origin: string;
    destination: string;
    departAt: string;
    windowMinutes: number;
    seatsTotal: number;
    seatsTaken: number;
    partySize: number;
    contributionAmount: number | null;
    contributionKind: "estimate" | "agreed" | "__unknown__";
    splitMethod: string | null;
    notes: string | null;
    vehicleLabel: string | null;
    status: "open" | "forming" | "full" | "ready_to_arrange" | "arranged" | "completed" | "cancelled" | "__unknown__";
    owner: {
      id: string;
      displayName: string;
      avatarTone: string;
      verified: boolean;
      department: string | null;
      yearOfStudy: number | null;
    };
    isMine: boolean;
    myRequestId: string | null;
    myRequestStatus: ("pending" | "accepted" | "rejected" | "cancelled" | "__unknown__") | null;
    createdAt: string;
  }[];
  hasMore: boolean;
}
export function listListings(input: ListListingsInput = {}): Promise<ListListingsOutput> {
  return api.get<ListListingsOutput>(`/api/public/listings` + "?input=" + encodeURIComponent(JSON.stringify(input))).then((data) => _knownEnums(data, {"props":{"listings":{"items":{"props":{"kind":{"enum":["ride","group","request"]},"transport":{"enum":["bike","scooty","car","auto","cab","any"]},"contributionKind":{"enum":["estimate","agreed"]},"status":{"enum":["open","forming","full","ready_to_arrange","arranged","completed","cancelled"]},"myRequestStatus":{"anyOf":{"string":{"enum":["pending","accepted","rejected","cancelled"]}}}}}}}}) as ListListingsOutput);
}

export interface ListMessagesInput {
  id: string;
}
export interface ListMessagesOutput {
  messages: {
    id: string;
    senderId: string;
    senderName: string;
    isMine: boolean;
    body: string;
    createdAt: string;
  }[];
}
export function listMessages(input: ListMessagesInput): Promise<ListMessagesOutput> {
  const { id, ...rest } = input;
  return api.get<ListMessagesOutput>(`/api/public/listings/${encodeURIComponent(String(id))}/messages` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface ListMyJourneysOutput {
  journeys: {
    listing: {
      id: string;
      kind: "ride" | "group" | "request" | "__unknown__";
      transport: "bike" | "scooty" | "car" | "auto" | "cab" | "any" | "__unknown__";
      origin: string;
      destination: string;
      departAt: string;
      windowMinutes: number;
      seatsTotal: number;
      seatsTaken: number;
      partySize: number;
      contributionAmount: number | null;
      contributionKind: "estimate" | "agreed" | "__unknown__";
      splitMethod: string | null;
      notes: string | null;
      vehicleLabel: string | null;
      status: "open" | "forming" | "full" | "ready_to_arrange" | "arranged" | "completed" | "cancelled" | "__unknown__";
      owner: {
        id: string;
        displayName: string;
        avatarTone: string;
        verified: boolean;
        department: string | null;
        yearOfStudy: number | null;
      };
      isMine: boolean;
      myRequestId: string | null;
      myRequestStatus: ("pending" | "accepted" | "rejected" | "cancelled" | "__unknown__") | null;
      createdAt: string;
    };
    pendingRequests: number;
  }[];
}
export function listMyJourneys(): Promise<ListMyJourneysOutput> {
  return api.get<ListMyJourneysOutput>(`/api/public/journeys`).then((data) => _knownEnums(data, {"props":{"journeys":{"items":{"props":{"listing":{"props":{"kind":{"enum":["ride","group","request"]},"transport":{"enum":["bike","scooty","car","auto","cab","any"]},"contributionKind":{"enum":["estimate","agreed"]},"status":{"enum":["open","forming","full","ready_to_arrange","arranged","completed","cancelled"]},"myRequestStatus":{"anyOf":{"string":{"enum":["pending","accepted","rejected","cancelled"]}}}}}}}}}}) as ListMyJourneysOutput);
}

export interface ListNotificationsOutput {
  notifications: {
    id: string;
    kind: string;
    title: string;
    body: string;
    listingId: string | null;
    read: boolean;
    createdAt: string;
  }[];
}
export function listNotifications(): Promise<ListNotificationsOutput> {
  return api.get<ListNotificationsOutput>(`/api/public/notifications`);
}

export interface ListTransitOutput {
  stops: {
    id: string;
    name: string;
    stopType: "campus" | "bus" | "rail" | "metro" | "__unknown__";
    area: string;
    transferNote: string | null;
    source: string;
    dataUpdatedAt: string;
  }[];
  routes: {
    id: string;
    name: string;
    mode: "bus" | "rail" | "metro" | "__unknown__";
    description: string;
    stopNames: string[];
    source: string;
    dataUpdatedAt: string;
  }[];
}
export function listTransit(): Promise<ListTransitOutput> {
  return api.get<ListTransitOutput>(`/api/public/transit`).then((data) => _knownEnums(data, {"props":{"stops":{"items":{"props":{"stopType":{"enum":["campus","bus","rail","metro"]}}}},"routes":{"items":{"props":{"mode":{"enum":["bus","rail","metro"]}}}}}}) as ListTransitOutput);
}

export interface MarkNotificationsReadOutput {
  ok: boolean;
}
export function markNotificationsRead(): Promise<MarkNotificationsReadOutput> {
  return api.post<MarkNotificationsReadOutput>(`/api/public/notifications`);
}

export interface ModerateInput {
  target: "verification" | "vehicle" | "report";
  id: string;
  approve: boolean;
  note?: string;
}
export interface ModerateOutput {
  ok: boolean;
}
export function moderate(input: ModerateInput): Promise<ModerateOutput> {
  return api.patch<ModerateOutput>(`/api/public/moderation`, input);
}

export interface RemoveVehicleInput {
  id: string;
}
export interface RemoveVehicleOutput {
  ok: boolean;
}
export function removeVehicle(input: RemoveVehicleInput): Promise<RemoveVehicleOutput> {
  const { id, ...rest } = input;
  return api.delete<RemoveVehicleOutput>(`/api/public/vehicles/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface RequestToJoinInput {
  id: string;
  passengerCount: number;
  note?: string;
}
export interface RequestToJoinOutput {
  requestId: string;
  status: "pending" | "accepted" | "rejected" | "cancelled" | "__unknown__";
}
export function requestToJoin(input: RequestToJoinInput): Promise<RequestToJoinOutput> {
  const { id, ...rest } = input;
  return api.post<RequestToJoinOutput>(`/api/public/listings/${encodeURIComponent(String(id))}/join`, rest).then((data) => _knownEnums(data, {"props":{"status":{"enum":["pending","accepted","rejected","cancelled"]}}}) as RequestToJoinOutput);
}

export interface RespondToJoinRequestInput {
  id: string;
  action: "accept" | "decline" | "withdraw";
}
export interface RespondToJoinRequestOutput {
  requestId: string;
  status: "pending" | "accepted" | "rejected" | "cancelled" | "__unknown__";
}
export function respondToJoinRequest(input: RespondToJoinRequestInput): Promise<RespondToJoinRequestOutput> {
  const { id, ...rest } = input;
  return api.patch<RespondToJoinRequestOutput>(`/api/public/members/${encodeURIComponent(String(id))}`, rest).then((data) => _knownEnums(data, {"props":{"status":{"enum":["pending","accepted","rejected","cancelled"]}}}) as RespondToJoinRequestOutput);
}

export interface SendMessageInput {
  id: string;
  body: string;
}
export interface SendMessageOutput {
  id: string;
  senderId: string;
  senderName: string;
  isMine: boolean;
  body: string;
  createdAt: string;
}
export function sendMessage(input: SendMessageInput): Promise<SendMessageOutput> {
  const { id, ...rest } = input;
  return api.post<SendMessageOutput>(`/api/public/listings/${encodeURIComponent(String(id))}/messages`, rest);
}

export interface SubmitVerificationInput {
  rollNumber: string;
  collegeEmail?: string;
}
export interface SubmitVerificationOutput {
  ok: boolean;
}
export function submitVerification(input: SubmitVerificationInput): Promise<SubmitVerificationOutput> {
  return api.post<SubmitVerificationOutput>(`/api/public/verification`, input);
}

export interface UnblockStudentInput {
  id: string;
}
export interface UnblockStudentOutput {
  ok: boolean;
}
export function unblockStudent(input: UnblockStudentInput): Promise<UnblockStudentOutput> {
  const { id, ...rest } = input;
  return api.delete<UnblockStudentOutput>(`/api/public/blocks/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface UpdateListingInput {
  id: string;
  status?: "cancelled" | "completed" | "arranged";
  contributionAmount?: number | null;
  contributionKind?: "estimate" | "agreed";
  splitMethod?: string | null;
}
export interface UpdateListingOutput {
  id: string;
  kind: "ride" | "group" | "request" | "__unknown__";
  transport: "bike" | "scooty" | "car" | "auto" | "cab" | "any" | "__unknown__";
  origin: string;
  destination: string;
  departAt: string;
  windowMinutes: number;
  seatsTotal: number;
  seatsTaken: number;
  partySize: number;
  contributionAmount: number | null;
  contributionKind: "estimate" | "agreed" | "__unknown__";
  splitMethod: string | null;
  notes: string | null;
  vehicleLabel: string | null;
  status: "open" | "forming" | "full" | "ready_to_arrange" | "arranged" | "completed" | "cancelled" | "__unknown__";
  owner: {
    id: string;
    displayName: string;
    avatarTone: string;
    verified: boolean;
    department: string | null;
    yearOfStudy: number | null;
  };
  isMine: boolean;
  myRequestId: string | null;
  myRequestStatus: ("pending" | "accepted" | "rejected" | "cancelled" | "__unknown__") | null;
  createdAt: string;
}
export function updateListing(input: UpdateListingInput): Promise<UpdateListingOutput> {
  const { id, ...rest } = input;
  return api.patch<UpdateListingOutput>(`/api/public/listings/${encodeURIComponent(String(id))}`, rest).then((data) => _knownEnums(data, {"props":{"kind":{"enum":["ride","group","request"]},"transport":{"enum":["bike","scooty","car","auto","cab","any"]},"contributionKind":{"enum":["estimate","agreed"]},"status":{"enum":["open","forming","full","ready_to_arrange","arranged","completed","cancelled"]},"myRequestStatus":{"anyOf":{"string":{"enum":["pending","accepted","rejected","cancelled"]}}}}}) as UpdateListingOutput);
}

export interface UpdateProfileInput {
  displayName?: string;
  department?: string | null;
  yearOfStudy?: number | null;
  avatarTone?: "burgundy" | "rose" | "sand" | "clay" | "plum" | "olive";
}
export interface UpdateProfileOutput {
  id: string;
  displayName: string;
  department: string | null;
  yearOfStudy: number | null;
  avatarTone: string;
  campusName: string | null;
  verification: "unverified" | "pending" | "verified" | "rejected" | "__unknown__";
  verificationNote: string | null;
  accountStatus: "active" | "suspended" | "__unknown__";
  isModerator: boolean;
  vehicles: {
    id: string;
    vehicleType: "bike" | "scooty" | "car" | "__unknown__";
    makeModel: string;
    registrationRef: string;
    passengerCapacity: number;
    reviewStatus: "pending" | "approved" | "rejected" | "__unknown__";
  }[];
}
export function updateProfile(input: UpdateProfileInput = {}): Promise<UpdateProfileOutput> {
  return api.patch<UpdateProfileOutput>(`/api/public/me`, input).then((data) => _knownEnums(data, {"props":{"verification":{"enum":["unverified","pending","verified","rejected"]},"accountStatus":{"enum":["active","suspended"]},"vehicles":{"items":{"props":{"vehicleType":{"enum":["bike","scooty","car"]},"reviewStatus":{"enum":["pending","approved","rejected"]}}}}}}) as UpdateProfileOutput);
}
