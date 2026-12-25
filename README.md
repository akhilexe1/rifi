# Rifi 

Build me an iPhone and Android app. Read the documentation of my project and design a complete working mobile model app and ui design to be look like as in the reference photo given with given color palates in the documentation.

Attached: Rifi_Project_Documentation.pdf (the full project spec: Rifi, "Your Ride. Your Route. Our Journey.", a campus mobility platform for CMR College students, Kandlakoya, Telangana) and a reference photo (Dashboard UI – Glassmorphism Style).

## Locked
- Platform: native iPhone and Android mobile app (Expo), per the user's request.
- Colour palette from the documentation: background warm beige #f5dabf, typography deep burgundy #6c151e. The user asked for "given color palates in the documentation".
- Visual style: look like the reference photo, a glassmorphism dashboard with frosted translucent rounded cards, a large bold geometric sans headline, a hero card with stat chips (big numbers with small coloured labels), smooth line-chart and sparkline cards, list rows on glass cards with thumbnails, pill buttons and circular icon buttons. Adapt that glass style to the beige/burgundy palette rather than the photo's dark colours.
- Product scope, screens and rules come from the documentation: the four core modules (private bike/scooty/car pooling, group auto/cab pooling, campus-to-transit connections, demand-based ride requests), the screens in section 10, and the mobile bottom navigation the doc suggests: Home, Explore, Create, Journeys, Profile, with Transit as a Home shortcut and an item within Explore.
- Respect the documentation's rules. A match is only a suggestion and never auto-confirms a ride. A ride is confirmed only after the provider accepts. Capacity can't be exceeded. Rifi doesn't claim an auto/cab is booked. No payment processing: contributions are display-only, and estimates are marked apart from agreed amounts. Transit data is never shown as live arrivals, and its source and freshness are labelled. SOS is not described as an emergency service. Report and block are included.

## Open
- Architecture, backend, data model (follow the doc's section 12 where sensible), sign-in and student verification flow, seed/sample data for the CMR College area, states such as empty, loading and pending, accessibility, and any steps the flows need to work end to end.

Build a real working app, not a clickable prototype. The reference photo shows look and layout style only and is never code to copy. Replace the photo's people with generated imagery suited to Rifi.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/1b24efb2-5cae-40f0-a021-31cd90be8aa1).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
