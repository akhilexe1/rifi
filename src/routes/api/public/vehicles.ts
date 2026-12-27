import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { Vehicle } from "@/lib/api-schemas/rifi";
import { requireVerified } from "@/lib/rifi.server";

export const Route = createFileRoute("/api/public/vehicles")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "addVehicle",
        input: z.object({
          vehicleType: z.enum(["bike", "scooty", "car"]),
          makeModel: z.string().trim().min(2).max(60),
          registrationRef: z.string().trim().min(4).max(20),
          passengerCapacity: z.number().int().min(1).max(6),
        }),
        output: Vehicle,
        handler: async ({ input, supabase, userId }) => {
          await requireVerified(supabase, userId);
          if (input.vehicleType !== "car" && input.passengerCapacity !== 1) {
            throw apiError(400, "A bike or scooty can carry one passenger.");
          }
          const { data, error } = await supabase
            .from("vehicles")
            .insert({
              owner_id: userId,
              vehicle_type: input.vehicleType,
              make_model: input.makeModel,
              registration_ref: input.registrationRef.toUpperCase(),
              passenger_capacity: input.passengerCapacity,
            })
            .select("id, vehicle_type, make_model, registration_ref, passenger_capacity, review_status")
            .single();
          if (error) throw error;
          return {
            id: data.id,
            vehicleType: data.vehicle_type as "bike" | "scooty" | "car",
            makeModel: data.make_model,
            registrationRef: data.registration_ref,
            passengerCapacity: data.passenger_capacity,
            reviewStatus: data.review_status as "pending" | "approved" | "rejected",
          };
        },
      }),
    ),
  },
});
