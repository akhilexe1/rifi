export type TransportMode = "Scooty" | "Bike" | "Car" | "Auto" | "Cab";
export type RideKind = "Private ride" | "Auto group" | "Cab group";

export type ExampleTrip = {
  id: string;
  riderName: string;
  initials: string;
  mode: TransportMode;
  kind: RideKind;
  origin: string;
  destination: string;
  minutesFromNow: number;
  seatsOpen: number;
  capacity: number;
  contributionEstimate?: number;
};

export function getExampleTrips(): ExampleTrip[] {
  return [
    {
      id: "sample-scooty-1",
      riderName: "Karthik Reddy",
      initials: "KR",
      mode: "Scooty",
      kind: "Private ride",
      origin: "CMR College Gate",
      destination: "Medchal",
      minutesFromNow: 28,
      seatsOpen: 1,
      capacity: 1,
      contributionEstimate: 20,
    },
    {
      id: "sample-group-1",
      riderName: "Saanvi Rao",
      initials: "SR",
      mode: "Auto",
      kind: "Auto group",
      origin: "CMR College Gate",
      destination: "Kompally",
      minutesFromNow: 42,
      seatsOpen: 2,
      capacity: 4,
      contributionEstimate: 35,
    },
    {
      id: "sample-car-1",
      riderName: "Arjun Kumar",
      initials: "AK",
      mode: "Car",
      kind: "Private ride",
      origin: "Kandlakoya Junction",
      destination: "Suchitra Circle",
      minutesFromNow: 56,
      seatsOpen: 2,
      capacity: 3,
    },
  ];
}

export const exampleTransitStops = [
  { id: "cmr-gate", name: "CMR College Gate", kind: "Campus pickup point", direction: "Kandlakoya" },
  { id: "kandlakoya-junction", name: "Kandlakoya Junction", kind: "Bus point", direction: "Medchal / Kompally" },
  { id: "medchal-station", name: "Medchal Station", kind: "Rail connection", direction: "Medchal" },
] as const;

export const transitFreshness = "Rifi pilot example list · reviewed Dec 2026 · not live arrivals";