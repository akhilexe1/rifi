import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

import { apiError } from "./api-route";
import type { KIND, LISTING_STATUS, MEMBER_STATUS, TRANSPORT } from "./api-schemas/rifi";

type Db = SupabaseClient<Database>;
type ListingRow = Database["public"]["Tables"]["listings"]["Row"];
type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];

export const PROFILE_COLUMNS = "id, display_name, avatar_tone, verification_status, department, year_of_study";
type PersonRow = Pick<ProfileRow, "id" | "display_name" | "avatar_tone" | "verification_status" | "department" | "year_of_study">;

export function toPerson(row: PersonRow | undefined, id: string) {
  return {
    id,
    displayName: row?.display_name ?? "Student",
    avatarTone: row?.avatar_tone ?? "burgundy",
    verified: row?.verification_status === "verified",
    department: row?.department ?? null,
    yearOfStudy: row?.year_of_study ?? null,
  };
}

export async function loadPeople(supabase: Db, ids: string[]): Promise<Map<string, PersonRow>> {
  const unique = [...new Set(ids)];
  const map = new Map<string, PersonRow>();
  if (unique.length === 0) return map;
  const { data, error } = await supabase.from("profiles").select(PROFILE_COLUMNS).in("id", unique);
  if (error) throw error;
  for (const row of data) map.set(row.id, row);
  return map;
}

export async function hydrateListings(supabase: Db, userId: string, rows: ListingRow[]) {
  if (rows.length === 0) return [];
  const people = await loadPeople(
    supabase,
    rows.map((r) => r.owner_id),
  );
  const { data: mine, error } = await supabase
    .from("listing_members")
    .select("id, listing_id, status")
    .eq("user_id", userId)
    .in(
      "listing_id",
      rows.map((r) => r.id),
    );
  if (error) throw error;
  const myRequests = new Map(mine.map((m) => [m.listing_id, m]));
  return rows.map((row) => {
    const request = myRequests.get(row.id);
    return {
      id: row.id,
      kind: row.kind as (typeof KIND)[number],
      transport: row.transport as (typeof TRANSPORT)[number],
      origin: row.origin,
      destination: row.destination,
      departAt: new Date(row.depart_at).toISOString(),
      windowMinutes: row.window_minutes,
      seatsTotal: row.seats_total,
      seatsTaken: row.seats_taken,
      partySize: row.party_size,
      contributionAmount: row.contribution_amount === null ? null : Number(row.contribution_amount),
      contributionKind: row.contribution_kind as "estimate" | "agreed",
      splitMethod: row.split_method,
      notes: row.notes,
      vehicleLabel: row.vehicle_label,
      status: row.status as (typeof LISTING_STATUS)[number],
      owner: toPerson(people.get(row.owner_id), row.owner_id),
      isMine: row.owner_id === userId,
      myRequestId: request?.id ?? null,
      myRequestStatus: (request?.status ?? null) as (typeof MEMBER_STATUS)[number] | null,
      createdAt: new Date(row.created_at).toISOString(),
    };
  });
}

/** Account status is private to its owner, so it is read through the signed-in user's own lookup. */
export async function myAccountStatus(supabase: Db): Promise<"active" | "suspended"> {
  const { data, error } = await supabase.rpc("my_account_status");
  if (error) throw error;
  return data === "active" ? "active" : "suspended";
}

export async function requireActive(supabase: Db): Promise<void> {
  if ((await myAccountStatus(supabase)) !== "active") throw apiError(403, "Your account is not active.");
}

export async function requireVerified(supabase: Db, userId: string): Promise<void> {
  await requireActive(supabase);
  const { data, error } = await supabase.from("profiles").select("verification_status").eq("id", userId).maybeSingle();
  if (error) throw error;
  if (!data) throw apiError(403, "Your account is not active.");
  if (data.verification_status !== "verified") {
    throw apiError(403, "Confirm your email address before posting or joining a journey.");
  }
}

export async function requireModerator(supabase: Db, userId: string): Promise<void> {
  const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (error) throw error;
  if (!data) throw apiError(403, "Moderators only.");
}

export async function blockedIds(supabase: Db, userId: string): Promise<string[]> {
  const { data, error } = await supabase.from("blocks").select("blocked_id").eq("blocker_id", userId);
  if (error) throw error;
  return data.map((b) => b.blocked_id);
}
