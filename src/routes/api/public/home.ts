import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { Listing } from "@/lib/api-schemas/rifi";
import { blockedIds, hydrateListings } from "@/lib/rifi.server";

export const Route = createFileRoute("/api/public/home")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getHome",
        output: z.object({
          openRides: z.number(),
          openGroups: z.number(),
          openRequests: z.number(),
          unreadNotifications: z.number(),
          // Journeys leaving on each of the next 7 days (India time), oldest first.
          departures: z.array(z.object({ day: z.string(), total: z.number() })),
          upcoming: z.array(Listing),
        }),
        handler: async ({ supabase, userId }) => {
          const now = new Date().toISOString();
          const count = (kind: "ride" | "group" | "request") =>
            supabase
              .from("listings")
              .select("id", { count: "exact", head: true })
              .eq("kind", kind)
              .in("status", ["open", "forming"])
              .gte("depart_at", now);
          const blocked = await blockedIds(supabase, userId);
          let soon = supabase
            .from("listings")
            .select("*")
            .in("status", ["open", "forming"])
            .gte("depart_at", now)
            .neq("owner_id", userId)
            .order("depart_at", { ascending: true })
            .order("id", { ascending: true })
            .limit(4);
          if (blocked.length > 0) soon = soon.not("owner_id", "in", `(${blocked.join(",")})`);
          const [rides, groups, requests, unread, departures, upcoming] = await Promise.all([
            count("ride"),
            count("group"),
            count("request"),
            supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", userId).is("read_at", null),
            supabase.rpc("departures_by_day"),
            soon,
          ]);
          for (const r of [rides, groups, requests, unread, departures, upcoming]) if (r.error) throw r.error;
          const totals = new Map((departures.data ?? []).map((d) => [d.day, Number(d.total)]));
          const days: { day: string; total: number }[] = [];
          const istNow = Date.now() + 5.5 * 3600_000;
          for (let i = 0; i < 7; i++) {
            const day = new Date(istNow + i * 86_400_000).toISOString().slice(0, 10);
            days.push({ day, total: totals.get(day) ?? 0 });
          }
          return {
            openRides: rides.count ?? 0,
            openGroups: groups.count ?? 0,
            openRequests: requests.count ?? 0,
            unreadNotifications: unread.count ?? 0,
            departures: days,
            upcoming: await hydrateListings(supabase, userId, upcoming.data ?? []),
          };
        },
      }),
    ),
  },
});
