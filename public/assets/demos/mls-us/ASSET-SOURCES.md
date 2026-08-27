# MLS US demo map asset

## `osm-arlington.webp`

- FACT — Source data: OpenStreetMap API v0.6 bounding-box extract for a residential area of Arlington, Texas, retrieved 2026-08-27.
- FACT — Request: `https://api.openstreetmap.org/api/0.6/map?bbox=-97.1835,32.6975,-97.1665,32.7075`
- FACT — Rendering: local static 1200×720 WebP produced from OSM ways and nodes; no remote tiles or runtime network references are embedded. No Property or Listing marker is baked into the image.
- FACT — Attribution displayed in the image: `© OpenStreetMap contributors`
- SOURCE CLAIM — License: OpenStreetMap data is available under the [Open Data Commons Open Database License (ODbL)](https://www.openstreetmap.org/copyright).

## Property photography

- FACT — `property-01.webp` through `property-10.webp` are AI-generated, synthetic MLS-style photographs created for this tutorial. They depict one consistent fictional North Texas home across front exterior, rear exterior, living, kitchen, dining, primary bedroom, primary bathroom, secondary bedroom, office, and laundry/mudroom views.
- FACT — `comp-01.webp` through `comp-04.webp` are AI-generated, synthetic exterior photographs of four distinct fictional comparable homes.
- FACT — Generation mode: OpenAI image generation, one image per asset, with the first subject exterior and subsequent subject-room outputs used as visual references to preserve material and architectural continuity.
- FACT — Prompt direction: sharp professional real-estate photography; North Texas residential architecture; natural daylight; no people, cars, signage, house numbers, logos, text, or watermarks.
- FACT — Optimization: resized to 1440×960 and encoded locally as WebP at quality 82. The deployed tutorial does not fetch remote image URLs at runtime.
