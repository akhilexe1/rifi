import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { Ok } from "@/lib/api-schemas/rifi";

export const Route = createFileRoute("/api/public/verification")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "submitVerification",
        input: z.object({
          rollNumber: z.string().trim().min(4).max(30),
          collegeEmail: z.email().max(120).optional(),
        }),
        output: Ok,
        handler: async ({ input, supabase, userId }) => {
          const { data: profile, error: profileError } = await supabase
            .from("profiles")
            .select("verification_status")
            .eq("id", userId)
            .maybeSingle();
          if (profileError) throw profileError;
          if (profile?.verification_status === "verified") throw apiError(409, "You are already verified.");
          const { error } = await supabase.from("verification_submissions").insert({
            user_id: userId,
            roll_number: input.rollNumber,
            college_email: input.collegeEmail ?? null,
          });
          if (error) {
            if (error.code === "23505") throw apiError(409, "Your details are already waiting for review.");
            throw error;
          }
          return { ok: true };
        },
      }),
    ),
  },
});
