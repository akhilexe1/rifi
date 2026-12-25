import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { Ok, REPORT_CATEGORY } from "@/lib/api-schemas/rifi";

export const Route = createFileRoute("/api/public/reports")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "createReport",
        input: z.object({
          category: z.enum(REPORT_CATEGORY),
          description: z.string().trim().min(5).max(2000),
          reportedUserId: z.uuid().optional(),
          listingId: z.uuid().optional(),
        }),
        output: Ok,
        handler: async ({ input, supabase, userId }) => {
          if (input.reportedUserId === userId) throw apiError(400, "You cannot report yourself.");
          const { error } = await supabase.from("reports").insert({
            reporter_id: userId,
            category: input.category,
            description: input.description,
            reported_user_id: input.reportedUserId ?? null,
            listing_id: input.listingId ?? null,
          });
          if (error) throw error;
          return { ok: true };
        },
      }),
    ),
  },
});
