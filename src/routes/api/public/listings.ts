import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { KIND, Listing, TRANSPORT } from "@/lib/api-schemas/rifi";
import { blockedIds, hydrateListings, requireVerified } from "@/lib/rifi.server";

const PAGE = 30;

export const Route = createFileRoute("/api/public/listings")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listListings",
        input: z.object({
          kind: z.enum(KIND).optional(),
          transport: z.enum(TRANSPORT).optional(),
          q: z.string().trim().max(60).optional(),
          offset: z.number().int().min(0).max(5000).optional(),
        }),
        output: z.object({ listings: z.array(Listing), hasMore: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          const offset = input.offset ?? 0;
          let query = supabase
            .from("listings")
            .select("*")
            .in("status", ["open", "forming"])
            .gte("depart_at", new Date().toISOString())
            .order("depart_at", { ascending: true })
            .order("id", { ascending: true })
            .range(offset, offset + PAGE);
          if (input.kind) query = query.eq("kind", input.kind);
          if (input.transport) query = query.eq("transport", input.transport);
          const needle = (input.q ?? "").replace(/[^\p{L}\p{N} ]/gu, " ").trim();
          if (needle) query = query.or(`origin.ilike.%${needle}%,destination.ilike.%${needle}%`);
          const blocked = await blockedIds(supabase, userId);
          if (blocked.length > 0) query = query.not("owner_id", "in", `(${blocked.join(",")})`);
          const { data, error } = await query;
          if (error) throw error;
          return { listings: await hydrateListings(supabase, userId, data.slice(0, PAGE)), hasMore: data.length > PAGE };
        },
      }),
      apiPost({
        name: "createListing",
        input: z.object({
          kind: z.enum(KIND),
          transport: z.enum(TRANSPORT),
          origin: z.string().trim().min(2).max(80),
          destination: z.string().trim().min(2).max(80),
          departAt: z.iso.datetime({ offset: true }),
          windowMinutes: z.number().int().min(0).max(240).optional(),
          // Seats open to other students (ride, group). A request always accepts one offer.
          seats: z.number().int().min(1).max(6),
          partySize: z.number().int().min(1).max(6).optional(),
          vehicleId: z.uuid().optional(),
          contributionAmount: z.number().min(0).max(100000).optional(),
          contributionKind: z.enum(["estimate", "agreed"]).optional(),
          splitMethod: z.string().trim().max(120).optional(),
          notes: z.string().trim().max(400).optional(),
        }),
        output: Listing,
        handler: async ({ input, supabase, userId }) => {
          await requireVerified(supabase, userId);
          if (Date.parse(input.departAt) <= Date.now()) throw apiError(400, "Choose a departure time in the future.");
          if (input.origin.toLowerCase() === input.destination.toLowerCase()) {
            throw apiError(400, "Starting point and destination must differ.");
          }
          let transport = input.transport;
          let seats = input.seats;
          let vehicleLabel: string | null = null;
          if (input.kind === "ride") {
            if (!input.vehicleId) throw apiError(400, "Add a vehicle before offering a ride.");
            const { data: vehicle, error } = await supabase
              .from("vehicles")
              .select("id, vehicle_type, make_model, passenger_capacity, review_status")
              .eq("id", input.vehicleId)
              .eq("owner_id", userId)
              .maybeSingle();
            if (error) throw error;
            if (!vehicle) throw apiError(404, "Vehicle not found");
            if (vehicle.review_status === "rejected") throw apiError(403, "This vehicle was not approved by a moderator.");
            if (seats > vehicle.passenger_capacity) {
              throw apiError(400, `This vehicle can legally carry ${vehicle.passenger_capacity} passenger(s).`);
            }
            transport = vehicle.vehicle_type as "bike" | "scooty" | "car";
            vehicleLabel = vehicle.make_model;
          } else if (input.kind === "group") {
            if (transport !== "auto" && transport !== "cab") throw apiError(400, "Choose auto or cab for a group.");
            const max = transport === "auto" ? 3 : 6;
            if (seats + (input.partySize ?? 1) > max) {
              throw apiError(400, `A shared ${transport} group can have at most ${max} people including you.`);
            }
          } else {
            seats = 1;
          }
          const { data, error } = await supabase
            .from("listings")
            .insert({
              kind: input.kind,
              owner_id: userId,
              vehicle_id: input.kind === "ride" ? (input.vehicleId ?? null) : null,
              vehicle_label: vehicleLabel,
              transport,
              origin: input.origin,
              destination: input.destination,
              depart_at: input.departAt,
              window_minutes: input.windowMinutes ?? 0,
              seats_total: seats,
              party_size: input.partySize ?? 1,
              contribution_amount: input.contributionAmount ?? null,
              contribution_kind: input.contributionKind ?? "estimate",
              split_method: input.splitMethod || null,
              notes: input.notes || null,
            })
            .select("*")
            .single();
          if (error) throw error;
          const [listing] = await hydrateListings(supabase, userId, [data]);
          if (!listing) throw apiError(500, "Could not load the new journey");
          return listing;
        },
      }),
    ),
  },
});
