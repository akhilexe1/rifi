import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiGet, apiHandlers, apiPatch, withoutUndefined } from "@/lib/api-route";
import { AVATAR_TONES, Me, Ok } from "@/lib/api-schemas/rifi";
import { myAccountStatus, requireActive } from "@/lib/rifi.server";

type Db = Parameters<Parameters<typeof apiGet>[0]["handler"]>[0]["supabase"];

async function loadMe(supabase: Db, userId: string) {
  let { data: profile, error } = await supabase
    .from("profiles")
    .select("id, display_name, department, year_of_study, avatar_tone, verification_status, campus_id")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  if (!profile) {
    const created = await supabase
      .from("profiles")
      .insert({ id: userId })
      .select("id, display_name, department, year_of_study, avatar_tone, verification_status, campus_id")
      .single();
    if (created.error) throw created.error;
    profile = created.data;
  }
  const [accountStatus, campus, submission, role, vehicles] = await Promise.all([
    myAccountStatus(supabase),
    profile.campus_id
      ? supabase.from("campuses").select("name").eq("id", profile.campus_id).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    supabase
      .from("verification_submissions")
      .select("status, review_note")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase.rpc("has_role", { _user_id: userId, _role: "admin" }),
    supabase
      .from("vehicles")
      .select("id, vehicle_type, make_model, registration_ref, passenger_capacity, review_status")
      .eq("owner_id", userId)
      .order("created_at", { ascending: false }),
  ]);
  if (campus.error) throw campus.error;
  if (submission.error) throw submission.error;
  if (role.error) throw role.error;
  if (vehicles.error) throw vehicles.error;
  const verification =
    profile.verification_status === "verified"
      ? ("verified" as const)
      : submission.data?.status === "pending"
        ? ("pending" as const)
        : profile.verification_status === "rejected"
          ? ("rejected" as const)
          : ("unverified" as const);
  return {
    id: profile.id,
    displayName: profile.display_name,
    department: profile.department,
    yearOfStudy: profile.year_of_study,
    avatarTone: profile.avatar_tone,
    campusName: campus.data?.name ?? null,
    verification,
    verificationNote: verification === "rejected" ? (submission.data?.review_note ?? null) : null,
    accountStatus,
    isModerator: role.data === true,
    vehicles: vehicles.data.map((v) => ({
      id: v.id,
      vehicleType: v.vehicle_type as "bike" | "scooty" | "car",
      makeModel: v.make_model,
      registrationRef: v.registration_ref,
      passengerCapacity: v.passenger_capacity,
      reviewStatus: v.review_status as "pending" | "approved" | "rejected",
    })),
  };
}

export const Route = createFileRoute("/api/public/me")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getMe",
        output: Me,
        handler: ({ supabase, userId }) => loadMe(supabase, userId),
      }),
      apiPatch({
        name: "updateProfile",
        input: z.object({
          displayName: z.string().trim().min(1).max(60).optional(),
          department: z.string().trim().max(80).nullable().optional(),
          yearOfStudy: z.number().int().min(1).max(6).nullable().optional(),
          avatarTone: z.enum(AVATAR_TONES).optional(),
        }),
        output: Me,
        handler: async ({ input, supabase, userId }) => {
          const patch = withoutUndefined({
            display_name: input.displayName,
            department: input.department === "" ? null : input.department,
            year_of_study: input.yearOfStudy,
            avatar_tone: input.avatarTone,
          });
          if (Object.keys(patch).length > 0) {
            await requireActive(supabase);
            const { error } = await supabase.from("profiles").update(patch).eq("id", userId);
            if (error) throw error;
          }
          return loadMe(supabase, userId);
        },
      }),
      apiDelete({
        name: "deleteAccount",
        output: Ok,
        handler: async ({ userId }) => {
          // Privileged step: removes the caller's own account; their profile, journeys and requests cascade.
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);
          if (error) throw error;
          return { ok: true };
        },
      }),
    ),
  },
});
