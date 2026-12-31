# Status & Open Tasks

## Completed in code
- Phone screens wired to `expo/lib/api.gen.ts`: Home, Explore, Create, Journeys, Profile, Sign-in, Journey Details (`listing/[id]`), Messages (`chat/[id]`), Notifications, Transit, Vehicles, Edit Profile, Safety & Privacy, Report, and Moderation Queue (`moderation.tsx`).
- `LovableApiGate` mounted in `expo/app/_layout.tsx`.
- Glassmorphism UI with warm beige (`#f5dabf`) / deep burgundy (`#6c151e`) palette, hero card, stat chips with rolling numbers, 7-day departures `LineChart` & `Sparkline`, tactile spring press feedback, drifting ambient backdrop orbs, breathing skeletons, and staggered entrance animations (all respecting Reduce Motion).
- Re-request bug fixed in `src/routes/api/public/listings.$id.join.ts` so re-applying after a withdrawal updates `passenger_count` and `note`.

## Remaining
- Make the first moderator: insert an `admin` row in `user_roles` in Lovable Cloud for your account.
- Push changes to GitHub (`main`) so they sync back to Lovable, then run `npx expo start` / check on a physical device and verify sign-in, email confirmation, capacity/acceptance rules, and chat end to end.
