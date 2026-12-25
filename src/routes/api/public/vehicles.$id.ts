import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiHandlers } from "@/lib/api-route";
import { Ok } from "@/lib/api-schemas/rifi";

export const Route = createFileRoute("/api/public/vehicles/$id")({
  server: {
    handlers: apiHandlers(
      apiDelete({
        name: "removeVehicle",
        input: z.object({ id: z.uuid() }),
        output: Ok,
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase.from("vehicles").delete().eq("id", input.id).eq("owner_id", userId).select("id");
          if (error) throw error;
          if (data.length === 0) throw apiError(404, "Vehicle not found");
          return { ok: true };
        },
      }),
    ),
  },
});
