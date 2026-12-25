import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { iso } from "@/lib/api-schemas/rifi";
import { loadPeople } from "@/lib/rifi.server";

const Message = z.object({ id: z.uuid(), senderId: z.uuid(), senderName: z.string(), isMine: z.boolean(), body: z.string(), createdAt: iso });

export const Route = createFileRoute("/api/public/listings/$id/messages")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMessages",
        input: z.object({ id: z.uuid() }),
        output: z.object({ messages: z.array(Message) }),
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("messages")
            .select("id, sender_id, body, created_at")
            .eq("listing_id", input.id)
            .order("created_at", { ascending: false })
            .order("id", { ascending: false })
            .limit(100);
          if (error) throw error;
          const people = await loadPeople(
            supabase,
            data.map((m) => m.sender_id),
          );
          return {
            messages: data.reverse().map((m) => ({
              id: m.id,
              senderId: m.sender_id,
              senderName: people.get(m.sender_id)?.display_name ?? "Student",
              isMine: m.sender_id === userId,
              body: m.body,
              createdAt: new Date(m.created_at).toISOString(),
            })),
          };
        },
      }),
      apiPost({
        name: "sendMessage",
        input: z.object({ id: z.uuid(), body: z.string().trim().min(1).max(1000) }),
        output: Message,
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("messages")
            .insert({ listing_id: input.id, sender_id: userId, body: input.body })
            .select("id, sender_id, body, created_at")
            .single();
          if (error) {
            if (error.code === "42501") throw apiError(403, "Messages open once your place on this journey is confirmed.");
            throw error;
          }
          const people = await loadPeople(supabase, [userId]);
          return {
            id: data.id,
            senderId: data.sender_id,
            senderName: people.get(userId)?.display_name ?? "Student",
            isMine: true,
            body: data.body,
            createdAt: new Date(data.created_at).toISOString(),
          };
        },
      }),
    ),
  },
});
