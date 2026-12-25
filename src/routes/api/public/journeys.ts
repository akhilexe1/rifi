import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { Listing } from "@/lib/api-schemas/rifi";
import { hydrateListings } from "@/lib/rifi.server";

export const Route = createFileRoute("/api/public/journeys")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMyJourneys",
        output: z.object({
          journeys: z.array(z.object({ listing: Listing, pendingRequests: z.number() })),
        }),
        handler: async ({ supabase, userId }) => {
          const { data: memberships, error: memberError } = await supabase
            .from("listing_members")
            .select("listing_id")
            .eq("user_id", userId)
            .order("created_at", { ascending: false })
            .limit(100);
          if (memberError) throw memberError;
          const joinedIds = memberships.map((m) => m.listing_id);
          const [owned, joined] = await Promise.all([
            supabase.from("listings").select("*").eq("owner_id", userId).order("depart_at", { ascending: false }).order("id").limit(100),
            joinedIds.length > 0
              ? supabase.from("listings").select("*").in("id", joinedIds)
              : Promise.resolve({ data: [], error: null }),
          ]);
          if (owned.error) throw owned.error;
          if (joined.error) throw joined.error;
          const rows = [...owned.data, ...joined.data].sort((a, b) => Date.parse(b.depart_at) - Date.parse(a.depart_at));
          const listings = await hydrateListings(supabase, userId, rows);
          const ownedIds = owned.data.map((l) => l.id);
          const pending = new Map<string, number>();
          if (ownedIds.length > 0) {
            const { data: waiting, error } = await supabase
              .from("listing_members")
              .select("listing_id")
              .in("listing_id", ownedIds)
              .eq("status", "pending");
            if (error) throw error;
            for (const w of waiting) pending.set(w.listing_id, (pending.get(w.listing_id) ?? 0) + 1);
          }
          return { journeys: listings.map((listing) => ({ listing, pendingRequests: pending.get(listing.id) ?? 0 })) };
        },
      }),
    ),
  },
});
