import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiHandlers } from "@/lib/api-route";
import { Ok } from "@/lib/api-schemas/rifi";

export const Route = createFileRoute("/api/public/blocks/$id")({
  server: {
    handlers: apiHandlers(
      apiDelete({
        name: "unblockStudent",
        input: z.object({ id: z.uuid() }),
        output: Ok,
        handler: async ({ input, supabase, userId }) => {
          const { error } = await supabase.from("blocks").delete().eq("blocker_id", userId).eq("blocked_id", input.id);
          if (error) throw error;
          return { ok: true };
        },
      }),
    ),
  },
});
