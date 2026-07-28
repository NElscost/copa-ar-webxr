# Copa AR WebXR

An experimental tabletop football replay experience for Meta Quest 3. It uses
WebXR passthrough, hit testing and anchors to place an animated pitch in the
room, alongside a match-control dashboard with score, events, substitutions,
charts and estimated player movement.

**Live demo:** https://copa-ar-quest-webxr.elscost.chatgpt.site/

## Try it on Meta Quest

1. Open the live demo in the Meta Quest Browser.
2. Choose a match under **Match for playback**.
3. Select **Enter passthrough** and allow the immersive AR session.
4. Aim at a flat surface and confirm the placement once the hit-test reticle is
   stable.

Desktop browsers can be used to explore the match selection and dashboard, but
the immersive passthrough experience requires a compatible WebXR device.

## Features

- WebXR immersive AR with passthrough, hit test and persistent placement anchor
- Football replay timeline driven by Supabase match, event and tracking data
- Animated players and ball, goals, score changes, substitutions, cards and
  goal celebrations
- Match-control panels for live tempo, team statistics, shot profile,
  discipline, impact player and heatmap
- Virtual hand masks and hand tracking on compatible devices
- English interface with Portuguese, Spanish and French translations, including
  labels rendered inside the AR scene
- Visitor analytics dashboard at `/dashboard`
- Responsive desktop/mobile landing interface and public hosted demo

## Data accuracy and current limitations

The app reconstructs a visual replay from the data available for each match.
When exact tracking coordinates or historical statistic snapshots are missing,
player positions and intermediate statistics are estimated from formations,
events and final values. These estimates are visual aids and must not be treated
as official tracking or match statistics.

The analytics endpoint stores aggregated visit information, a masked IP address
and a one-way visitor hash. Bandwidth shown by the dashboard is an estimate
derived from request and response sizes.

## Technology

- TypeScript, React and vinext
- Three.js and WebXR
- Supabase for football data
- Cloudflare Workers and D1 for the hosted analytics dashboard
- Drizzle ORM for the analytics schema

### Why the project does not use Rust yet

Rust compiled to WebAssembly can be useful for dense tracking feeds, physics,
large time-series processing or other CPU-heavy workloads. In the current
version, only a small set of players is processed and the dominant cost is GPU
rendering, transparent surfaces and texture uploads. Adding a Rust/Wasm boundary
now would increase bundle size and integration complexity without a measurable
visual performance benefit. It remains a good option if the project later gains
high-frequency optical tracking or a substantially heavier simulation.

## Local development

Requirements:

- Node.js 22.13 or newer
- npm

```bash
npm install
npm run dev
```

Build and test:

```bash
npm test
```

The WebXR immersive session requires HTTPS (or localhost) and a compatible
browser. The hosted analytics route uses the D1 binding declared in
`.openai/hosting.json`; local development can run without production analytics
data.

## Original project and acknowledgement

This WebXR adaptation was inspired by and builds on the ideas, visual direction
and original implementation of
[dshukertjr/ar-world-cup](https://github.com/dshukertjr/ar-world-cup), created by
[Daisuke Shukert](https://github.com/dshukertjr).

Special thanks to Daisuke for publishing the original iPad AR prototype. This
project would not have been possible without that initiative. The original
project is distributed under the MIT License. This repository is an independent
WebXR/Meta Quest adaptation and is not an official FIFA product.

Team names, badges, player images and other third-party football assets remain
the property of their respective owners. Anyone redistributing the application,
screenshots or recordings is responsible for the applicable usage rights.
