import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/transit")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listTransit",
        // Static reference list of stops: no personal data, safe to read before sign-in.
        public: true,
        output: z.object({
          stops: z.array(
            z.object({
              id: z.uuid(),
              name: z.string(),
              stopType: z.enum(["campus", "bus", "rail", "metro"]),
              area: z.string(),
              transferNote: z.string().nullable(),
              source: z.string(),
              dataUpdatedAt: z.string(),
            }),
          ),
          routes: z.array(
            z.object({
              id: z.uuid(),
              name: z.string(),
              mode: z.enum(["bus", "rail", "metro"]),
              description: z.string(),
              stopNames: z.array(z.string()),
              source: z.string(),
              dataUpdatedAt: z.string(),
            }),
          ),
        }),
        handler: async ({ supabase }) => {
          const [stops, routes] = await Promise.all([
            supabase.from("transit_stops").select("*").order("sort_order").order("id"),
            supabase.from("transit_routes").select("*").order("sort_order").order("id"),
          ]);
          if (stops.error) throw stops.error;
          if (routes.error) throw routes.error;
          return {
            stops: stops.data.map((s) => ({
              id: s.id,
              name: s.name,
              stopType: s.stop_type as "campus" | "bus" | "rail" | "metro",
              area: s.area,
              transferNote: s.transfer_note,
              source: s.source,
              dataUpdatedAt: s.data_updated_at,
            })),
            routes: routes.data.map((r) => ({
              id: r.id,
              name: r.name,
              mode: r.mode as "bus" | "rail" | "metro",
              description: r.description,
              stopNames: r.stop_names,
              source: r.source,
              dataUpdatedAt: r.data_updated_at,
            })),
          };
        },
      }),
    ),
  },
});
