import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPatch } from "@/lib/api-route";
import { iso, Ok, Person } from "@/lib/api-schemas/rifi";
import { loadPeople, requireModerator, toPerson } from "@/lib/rifi.server";

export const Route = createFileRoute("/api/public/moderation")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getModerationQueue",
        output: z.object({
          verifications: z.array(
            z.object({ id: z.uuid(), person: Person, rollNumber: z.string(), collegeEmail: z.string().nullable(), createdAt: iso }),
          ),
          vehicles: z.array(
            z.object({
              id: z.uuid(),
              person: Person,
              vehicleType: z.string(),
              makeModel: z.string(),
              registrationRef: z.string(),
              passengerCapacity: z.number(),
            }),
          ),
          reports: z.array(
            z.object({
              id: z.uuid(),
              reporter: Person,
              reported: Person.nullable(),
              listingId: z.uuid().nullable(),
              category: z.string(),
              description: z.string(),
              createdAt: iso,
            }),
          ),
        }),
        handler: async ({ supabase, userId }) => {
          await requireModerator(supabase, userId);
          const [verifications, vehicles, reports] = await Promise.all([
            supabase
              .from("verification_submissions")
              .select("id, user_id, roll_number, college_email, created_at")
              .eq("status", "pending")
              .order("created_at")
              .order("id")
              .limit(50),
            supabase
              .from("vehicles")
              .select("id, owner_id, vehicle_type, make_model, registration_ref, passenger_capacity")
              .eq("review_status", "pending")
              .order("created_at")
              .order("id")
              .limit(50),
            supabase
              .from("reports")
              .select("id, reporter_id, reported_user_id, listing_id, category, description, created_at")
              .eq("status", "open")
              .order("created_at")
              .order("id")
              .limit(50),
          ]);
          if (verifications.error) throw verifications.error;
          if (vehicles.error) throw vehicles.error;
          if (reports.error) throw reports.error;
          const people = await loadPeople(supabase, [
            ...verifications.data.map((v) => v.user_id),
            ...vehicles.data.map((v) => v.owner_id),
            ...reports.data.flatMap((r) => (r.reported_user_id ? [r.reporter_id, r.reported_user_id] : [r.reporter_id])),
          ]);
          return {
            verifications: verifications.data.map((v) => ({
              id: v.id,
              person: toPerson(people.get(v.user_id), v.user_id),
              rollNumber: v.roll_number,
              collegeEmail: v.college_email,
              createdAt: new Date(v.created_at).toISOString(),
            })),
            vehicles: vehicles.data.map((v) => ({
              id: v.id,
              person: toPerson(people.get(v.owner_id), v.owner_id),
              vehicleType: v.vehicle_type,
              makeModel: v.make_model,
              registrationRef: v.registration_ref,
              passengerCapacity: v.passenger_capacity,
            })),
            reports: reports.data.map((r) => ({
              id: r.id,
              reporter: toPerson(people.get(r.reporter_id), r.reporter_id),
              reported: r.reported_user_id ? toPerson(people.get(r.reported_user_id), r.reported_user_id) : null,
              listingId: r.listing_id,
              category: r.category,
              description: r.description,
              createdAt: new Date(r.created_at).toISOString(),
            })),
          };
        },
      }),
      apiPatch({
        name: "moderate",
        input: z.object({
          target: z.enum(["verification", "vehicle", "report"]),
          id: z.uuid(),
          approve: z.boolean(),
          note: z.string().trim().max(300).optional(),
        }),
        output: Ok,
        handler: async ({ input, supabase, userId }) => {
          await requireModerator(supabase, userId);
          if (input.target === "verification") {
            const { error } = await supabase
              .from("verification_submissions")
              .update({
                status: input.approve ? "approved" : "rejected",
                reviewer_id: userId,
                reviewed_at: new Date().toISOString(),
                review_note: input.note || null,
              })
              .eq("id", input.id)
              .eq("status", "pending");
            if (error) throw error;
          } else if (input.target === "vehicle") {
            const { error } = await supabase
              .from("vehicles")
              .update({ review_status: input.approve ? "approved" : "rejected" })
              .eq("id", input.id)
              .eq("review_status", "pending");
            if (error) throw error;
          } else {
            const { error } = await supabase
              .from("reports")
              .update({ status: input.approve ? "resolved" : "dismissed", resolution_note: input.note || null })
              .eq("id", input.id)
              .eq("status", "open");
            if (error) throw error;
          }
          return { ok: true };
        },
      }),
    ),
  },
});
