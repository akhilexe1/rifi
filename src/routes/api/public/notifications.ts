import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { iso, Ok } from "@/lib/api-schemas/rifi";

export const Route = createFileRoute("/api/public/notifications")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listNotifications",
        output: z.object({
          notifications: z.array(
            z.object({
              id: z.uuid(),
              kind: z.string(),
              title: z.string(),
              body: z.string(),
              listingId: z.uuid().nullable(),
              read: z.boolean(),
              createdAt: iso,
            }),
          ),
        }),
        handler: async ({ supabase, userId }) => {
          const { data, error } = await supabase
            .from("notifications")
            .select("id, kind, title, body, listing_id, read_at, created_at")
            .eq("user_id", userId)
            .order("created_at", { ascending: false })
            .order("id", { ascending: false })
            .limit(50);
          if (error) throw error;
          return {
            notifications: data.map((n) => ({
              id: n.id,
              kind: n.kind,
              title: n.title,
              body: n.body,
              listingId: n.listing_id,
              read: n.read_at !== null,
              createdAt: new Date(n.created_at).toISOString(),
            })),
          };
        },
      }),
      apiPost({
        name: "markNotificationsRead",
        output: Ok,
        handler: async ({ supabase, userId }) => {
          const { error } = await supabase
            .from("notifications")
            .update({ read_at: new Date().toISOString() })
            .eq("user_id", userId)
            .is("read_at", null);
          if (error) throw error;
          return { ok: true };
        },
      }),
    ),
  },
});
