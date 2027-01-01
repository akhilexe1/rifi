import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPatch, withoutUndefined } from "@/lib/api-route";
import { Listing, Member, MEMBER_STATUS } from "@/lib/api-schemas/rifi";
import { rankMatches } from "@/lib/matching";
import { blockedIds, hydrateListings, loadPeople, toPerson } from "@/lib/rifi.server";

const Suggestion = z.object({ listing: Listing, minutesApart: z.number(), approximate: z.boolean(), reason: z.string() });

export const Route = createFileRoute("/api/public/listings/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getListing",
        input: z.object({ id: z.uuid() }),
        output: z.object({
          listing: Listing,
          members: z.array(Member),
          canMessage: z.boolean(),
          // Compatible journeys for a ride request. Suggestions only: none of them is a confirmed ride.
          suggestions: z.array(Suggestion),
        }),
        handler: async ({ input, supabase, userId }) => {
          const { data: row, error } = await supabase.from("listings").select("*").eq("id", input.id).maybeSingle();
          if (error) throw error;
          if (!row) throw apiError(404, "Journey not found");
          const [listing] = await hydrateListings(supabase, userId, [row]);
          if (!listing) throw apiError(404, "Journey not found");

          const { data: memberRows, error: memberError } = await supabase
            .from("listing_members")
            .select("id, user_id, passenger_count, status, note, created_at")
            .eq("listing_id", input.id)
            .order("created_at", { ascending: true });
          if (memberError) throw memberError;
          // Passengers see who else is confirmed, without each other's notes.
          if (!listing.isMine) {
            const { data: confirmed, error: confirmedError } = await supabase.rpc("journey_members", { _listing_id: input.id });
            if (confirmedError) throw confirmedError;
            const seen = new Set(memberRows.map((m) => m.id));
            for (const m of confirmed) if (!seen.has(m.id)) memberRows.push({ ...m, note: null });
            memberRows.sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
          }
          const people = await loadPeople(
            supabase,
            memberRows.map((m) => m.user_id),
          );
          const members = memberRows
            .filter((m) => listing.isMine || m.status === "accepted" || m.user_id === userId)
            .map((m) => ({
              id: m.id,
              person: toPerson(people.get(m.user_id), m.user_id),
              passengerCount: m.passenger_count,
              status: m.status as (typeof MEMBER_STATUS)[number],
              note: listing.isMine || m.user_id === userId ? m.note : null,
              createdAt: new Date(m.created_at).toISOString(),
            }));

          let suggestions: z.input<typeof Suggestion>[] = [];
          if (listing.kind === "request" && listing.isMine && (listing.status === "open" || listing.status === "forming")) {
            const from = new Date(Date.parse(listing.departAt) - 5 * 3600_000).toISOString();
            const to = new Date(Date.parse(listing.departAt) + 5 * 3600_000).toISOString();
            let query = supabase
              .from("listings")
              .select("*")
              .in("kind", ["ride", "group"])
              .in("status", ["open", "forming"])
              .neq("owner_id", userId)
              .gte("depart_at", from > new Date().toISOString() ? from : new Date().toISOString())
              .lte("depart_at", to)
              .order("depart_at", { ascending: true })
              .order("id", { ascending: true })
              .limit(100);
            const blocked = await blockedIds(supabase, userId);
            if (blocked.length > 0) query = query.not("owner_id", "in", `(${blocked.join(",")})`);
            const { data: candidates, error: candidateError } = await query;
            if (candidateError) throw candidateError;
            const hydrated = await hydrateListings(supabase, userId, candidates);
            suggestions = rankMatches(
              {
                origin: listing.origin,
                destination: listing.destination,
                departAt: listing.departAt,
                windowMinutes: listing.windowMinutes,
                partySize: listing.partySize,
                transport: listing.transport,
              },
              hydrated,
            )
              .slice(0, 5)
              .map((m) => ({ listing: m.candidate, minutesApart: m.minutesApart, approximate: m.approximate, reason: m.reason }));
          }
          return {
            listing,
            members,
            canMessage: listing.isMine || listing.myRequestStatus === "accepted",
            suggestions,
          };
        },
      }),
      apiPatch({
        name: "updateListing",
        input: z.object({
          id: z.uuid(),
          status: z.enum(["cancelled", "completed", "arranged"]).optional(),
          contributionAmount: z.number().min(0).max(100000).nullable().optional(),
          contributionKind: z.enum(["estimate", "agreed"]).optional(),
          splitMethod: z.string().trim().max(120).nullable().optional(),
        }),
        output: Listing,
        handler: async ({ input, supabase, userId }) => {
          const { data: current, error: currentError } = await supabase
            .from("listings")
            .select("id, kind, owner_id, status")
            .eq("id", input.id)
            .maybeSingle();
          if (currentError) throw currentError;
          if (!current) throw apiError(404, "Journey not found");
          if (current.owner_id !== userId) throw apiError(403, "Only the organiser can change this journey.");
          if (current.status === "cancelled" || current.status === "completed") {
            throw apiError(409, "This journey is already closed.");
          }
          // "Arranged" is the organiser's own statement that a vehicle was arranged outside Rifi; groups only.
          if (input.status === "arranged" && current.kind !== "group") {
            throw apiError(400, "Only an auto or cab group can be marked as arranged.");
          }
          const patch = withoutUndefined({
            status: input.status,
            contribution_amount: input.contributionAmount,
            contribution_kind: input.contributionKind,
            split_method: input.splitMethod,
          });
          const { data, error } = await supabase.from("listings").update(patch).eq("id", input.id).select("*").single();
          if (error) throw error;
          const [listing] = await hydrateListings(supabase, userId, [data]);
          if (!listing) throw apiError(404, "Journey not found");
          return listing;
        },
      }),
    ),
  },
});
