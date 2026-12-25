import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { Ok, Person } from "@/lib/api-schemas/rifi";
import { loadPeople, toPerson } from "@/lib/rifi.server";

export const Route = createFileRoute("/api/public/blocks")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listBlocks",
        output: z.object({ blocked: z.array(Person) }),
        handler: async ({ supabase, userId }) => {
          const { data, error } = await supabase
            .from("blocks")
            .select("blocked_id, created_at")
            .eq("blocker_id", userId)
            .order("created_at", { ascending: false })
            .limit(200);
          if (error) throw error;
          const people = await loadPeople(
            supabase,
            data.map((b) => b.blocked_id),
          );
          return { blocked: data.map((b) => toPerson(people.get(b.blocked_id), b.blocked_id)) };
        },
      }),
      apiPost({
        name: "blockStudent",
        input: z.object({ userId: z.uuid() }),
        output: Ok,
        handler: async ({ input, supabase, userId }) => {
          if (input.userId === userId) throw apiError(400, "You cannot block yourself.");
          const { error } = await supabase.from("blocks").upsert({ blocker_id: userId, blocked_id: input.userId }, { ignoreDuplicates: true });
          if (error) throw error;
          // Blocking also withdraws anything pending between the two students.
          const { data: mine, error: mineError } = await supabase.from("listings").select("id").eq("owner_id", userId).limit(500);
          if (mineError) throw mineError;
          if (mine.length > 0) {
            const { error: declineError } = await supabase
              .from("listing_members")
              .update({ status: "rejected" })
              .eq("user_id", input.userId)
              .in("status", ["pending", "accepted"])
              .in(
                "listing_id",
                mine.map((l) => l.id),
              );
            if (declineError) throw declineError;
          }
          return { ok: true };
        },
      }),
    ),
  },
});
