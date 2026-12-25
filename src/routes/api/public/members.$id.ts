import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPatch } from "@/lib/api-route";
import { MEMBER_STATUS } from "@/lib/api-schemas/rifi";

export const Route = createFileRoute("/api/public/members/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "respondToJoinRequest",
        input: z.object({ id: z.uuid(), action: z.enum(["accept", "decline", "withdraw"]) }),
        output: z.object({ requestId: z.uuid(), status: z.enum(MEMBER_STATUS) }),
        handler: async ({ input, supabase, userId }) => {
          const { data: member, error } = await supabase
            .from("listing_members")
            .select("id, listing_id, user_id, passenger_count, status")
            .eq("id", input.id)
            .maybeSingle();
          if (error) throw error;
          if (!member) throw apiError(404, "Request not found");
          const { data: listing, error: listingError } = await supabase
            .from("listings")
            .select("owner_id, seats_total, seats_taken, status")
            .eq("id", member.listing_id)
            .maybeSingle();
          if (listingError) throw listingError;
          if (!listing) throw apiError(404, "Journey not found");

          let next: "accepted" | "rejected" | "cancelled";
          if (input.action === "withdraw") {
            if (member.user_id !== userId) throw apiError(403, "Only the student who asked can withdraw.");
            if (member.status !== "pending" && member.status !== "accepted") throw apiError(409, "Nothing to withdraw.");
            next = "cancelled";
          } else {
            // Consent rule: only the journey's organiser can accept, and only they confirm a seat.
            if (listing.owner_id !== userId) throw apiError(403, "Only the organiser can accept or decline.");
            if (input.action === "accept") {
              if (member.status !== "pending") throw apiError(409, "This request is no longer pending.");
              if (["cancelled", "completed"].includes(listing.status)) throw apiError(409, "This journey is closed.");
              if (member.passenger_count > listing.seats_total - listing.seats_taken) {
                throw apiError(409, "Not enough seats left to accept this request.");
              }
              next = "accepted";
            } else {
              if (member.status !== "pending" && member.status !== "accepted") throw apiError(409, "Nothing to decline.");
              next = "rejected";
            }
          }
          const { error: updateError } = await supabase.from("listing_members").update({ status: next }).eq("id", member.id);
          if (updateError) {
            // The database refuses any accept that would pass capacity, even when two arrive together.
            if (updateError.code === "23514") throw apiError(409, "Not enough seats left to accept this request.");
            throw updateError;
          }
          return { requestId: member.id, status: next };
        },
      }),
    ),
  },
});
