import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { MEMBER_STATUS } from "@/lib/api-schemas/rifi";
import { requireVerified } from "@/lib/rifi.server";

export const Route = createFileRoute("/api/public/listings/$id/join")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "requestToJoin",
        input: z.object({
          id: z.uuid(),
          passengerCount: z.number().int().min(1).max(6),
          note: z.string().trim().max(200).optional(),
        }),
        // Always "pending": a request is never a confirmed seat until the organiser accepts it.
        output: z.object({ requestId: z.uuid(), status: z.enum(MEMBER_STATUS) }),
        handler: async ({ input, supabase, userId }) => {
          await requireVerified(supabase, userId);
          const { data: listing, error } = await supabase
            .from("listings")
            .select("id, owner_id, status, depart_at, seats_total, seats_taken")
            .eq("id", input.id)
            .maybeSingle();
          if (error) throw error;
          if (!listing) throw apiError(404, "Journey not found");
          if (listing.owner_id === userId) throw apiError(400, "This is your own journey.");
          if (!["open", "forming"].includes(listing.status) || Date.parse(listing.depart_at) < Date.now()) {
            throw apiError(409, "This journey is no longer accepting requests.");
          }
          if (input.passengerCount > listing.seats_total - listing.seats_taken) {
            throw apiError(409, "Not enough seats left for that many passengers.");
          }
          const { data: existing, error: existingError } = await supabase
            .from("listing_members")
            .select("id, status, passenger_count")
            .eq("listing_id", input.id)
            .eq("user_id", userId)
            .maybeSingle();
          if (existingError) throw existingError;
          if (existing) {
            if (existing.status === "pending" || existing.status === "accepted") {
              throw apiError(409, "You have already asked to join this journey.");
            }
            if (existing.status === "rejected") throw apiError(409, "The organiser declined your earlier request.");
            const { error: updateError } = await supabase
              .from("listing_members")
              .update({
                status: "pending",
                passenger_count: input.passengerCount,
                note: input.note || null,
              })
              .eq("id", existing.id);
            if (updateError) throw updateError;
            return { requestId: existing.id, status: "pending" as const };
          }
          const { data, error: insertError } = await supabase
            .from("listing_members")
            .insert({ listing_id: input.id, user_id: userId, passenger_count: input.passengerCount, note: input.note || null })
            .select("id")
            .single();
          if (insertError) throw insertError;
          return { requestId: data.id, status: "pending" as const };
        },
      }),
    ),
  },
});
