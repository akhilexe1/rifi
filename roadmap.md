# Open tasks

- Phone screens: wire Home, Explore, Create, Journeys, Profile and the tab screens to the shared services in `expo/lib/api.gen.ts` (currently only sample-data screens in `expo/components/rifi/screens.tsx`; `expo/app/(tabs)/` has layouts but no screen files).
- Add phone screens for sign-in/sign-up, student verification, vehicles, journey details (join requests, accept/decline, messages), notifications, transit, safety (report, block), moderation queue, privacy and account deletion.
- Mount `LovableApiGate` in `expo/app/_layout.tsx` and theme it with `useThemeColors`.
- Glassmorphism finishing pass: hero with stat chips and the 7-day departures line chart (react-native-svg).
- Make the first moderator: insert an `admin` row in `user_roles` for the account the user names.
- Verify sign-in, capacity/acceptance rules end to end, typecheck the phone app, check Quick view and a device.
