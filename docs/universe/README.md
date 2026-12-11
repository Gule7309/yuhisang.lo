# Idea Universe — development and operations

The universe is the portfolio's second exploration mode at `/universe/`. Existing canonical research, project, notes, journey and recruiter pages remain ordinary static pages. The homepage loads only the small bridge and a static SVG preview; Three.js loads after entering the universe.

## Local build

Run from the repository root with Node 22+ and Python 3.12+ (ReportLab and PyYAML for the existing portfolio pipeline):

```sh
node scripts/build_homepage_data.cjs
node scripts/prerender_homepage.cjs
python scripts/build_project_pages.py
python scripts/build_research_pages.py
python scripts/build_journey_pages.py
python scripts/build_notes_pages.py
python scripts/build_recruiter_overview.py
python scripts/build_universe_data.py
node --test tests/*.test.cjs
python -m unittest discover -s tests -p 'test_*.py' -v
```

Serve the repository at the `/yuhisang.lo/` path to match GitHub Pages. The browser QA runner starts its own prefix-aware HTTP server, so it also works in isolated execution environments:

```sh
PORTFOLIO_BROWSER=/path/to/chromium node scripts/capture_universe_qa.cjs
```

The QA runner requires `playwright-core` in the development environment; the published site has no npm runtime or CDN dependency. A software-rendered browser and emulated mobile viewport verify interaction/layout, not real-phone GPU performance. Actual phone performance must be checked separately.

## Content and CMS

- `content/profile.json`: home planet.
- `content/works.json`: published research and project worlds, their status, progress, images, links and documented versions.
- `content/writing.json`: published notes become `idea-<note-slug>` worlds.
- `content/universe.json`: CMS-editable curated relations, stable landscape seeds, accent colors, starting planet and optional shared visits URL.
- `content/universe-data.json`: generated export. Regenerate it after content changes; never author the duplicate content directly.

CMS relation endpoints must name existing published worlds. Each connection needs both English and Chinese explanations. A seed gives a stable procedural landscape; changing it intentionally rearranges that world. All content in this public repository is public regardless of UI visibility.

## Interaction

- Selecting a destination rotates the miniature worlds smoothly into place; repeated selections retarget the current motion. Travel shows the same ship cruising, approaching and landing, then automatically stepping outside.
- Tap clear ground or use WASD/arrow keys. Camera follows a parallel-transported spherical frame without pole flips.
- Use landmarks or the Places list. Walk to the location, or read immediately.
- Authority-Aware Agents has a permission-boundary illustration; When2Ask has a missing-candidate illustration. Both are scripted, explicitly labeled illustrations, with no LLM calls or invented findings.
- Board and lift off, or use a curated connection for an assisted round trip. Skip buttons and reduced-motion transitions reach the same safe states.
- Optional touch movement pad is available in settings. Tap-to-walk remains available.
- `#planet=authority-aware-agents&lang=zh` selects that world; a saved position there resumes immediately, otherwise the ship arrives. Without an explicit planet, entry resumes the last stable exploration or overview selection.
- Local storage key `gule-universe-journey-v1` retains validated per-world spherical positions, orientation and heading on the current browser/device. Updates are throttled and saved on leaving/hiding the page. Storage denial falls back to ordinary exploration; no server or account synchronization is involved.
- Portfolio content links ask whether to visit Gule's personal website. Cancel/Escape preserves the reading panel and focus. Confirm saves the checkpoint before navigation. Code/demo links keep their existing behavior.
- WebGL or engine load errors expose normal reading links. Dialogs have keyboard close/focus recovery.

## Rendering and assets

All shipped game models are original procedural meshes. HY3D 3.6 is evaluated only as an offline asset pilot in [the assessment](hy3d-3.6-evaluation.md); no generated external asset is bundled. Fixed scenery is merged by material to reduce draw submissions, with per-face landmark IDs retained for picking; detailed worlds are disposed on departure. Distant worlds use simplified geometry. Low/automatic quality avoids realtime shadow maps; high quality enables them. Internal rendering resolution is capped. Automatic quality continuously evaluates active frame windows and can lower the pixel ratio from 1.35 to 1, 0.85 and 0.75 after sustained slow frames, including slowdowns later in a visit. Two slow windows are required, and one isolated compilation/GC stall does not lower quality. Resolution does not bounce upward during the same visit. Light quality fixes the cap at 0.75; UI text stays at normal CSS resolution. No physics engine or continuous AI service is required.

Three.js 0.187.0 is bundled locally from the npm package; version, SHA-256, build command and MIT license are in `universe/vendor/`. Updating the renderer should be a dedicated dependency change with fresh browser QA. Esbuild was used only to vendor the library, not at runtime.

Planet art is defined in `universe/world-themes.mjs`: each published slug has a signature landmark, biome, palette and vegetation type. The orbit LOD uses the same signature so destination identity survives takeoff. New slugs temporarily fall back to the home theme until an identity is authored. `models.mjs` assembles original beveled props, the spacecraft, character and walkable world; keep signature geometry inside the existing landmark collision footprint. `cosmos.mjs` generates a fixed CSS nebula backdrop once and two inexpensive 3D star layers; CSS cover preserves its aspect ratio in portrait mode, without a fullscreen WebGL texture pass. No downloaded model or new runtime CDN is used.

Run `PORTFOLIO_BROWSER=/path/to/chromium node scripts/capture_universe_art.cjs` to capture every published planet and verify guided walking to its station. The output includes draw counts and screenshots; current review evidence is in [the art update report](../ui/universe-art-v2-qa.md).

## Growth and shared visits

`universe/core.mjs` computes bounded growth from actual content-unit count and curated relation degree. Content adds at most 20% radius, relations at most 8%, valid shared visits at most 4%; visit growth saturates logarithmically at 1,000. The four development stages are derived from the combined score. Models remain bounded rather than allocating one NPC/tree per visit. A current scene keeps its initial snapshot.

Real shared visits are disabled until `metrics_endpoint` is configured. This is intentional: GitHub Pages cannot persist a cross-device counter. No local browser counter is presented as global popularity.

A deployable optional Cloudflare Worker + D1 implementation is provided in `services/universe-visits/`. It deduplicates anonymous planet visits per Taipei day, uses HMAC-scoped identifiers, rejects unknown planets, rate limits requests, and atomically updates totals with a SQL trigger. It does not establish a unique-human count or resist every sophisticated bot. Follow the service README when choosing to enable it.

## Evidence and review

See `docs/ui/universe-reference-brief.md` and `docs/ui/universe-qa-report.md`. Reference art is approved direction; actual screenshots are captured from the running site. The static pipeline and interaction checks do not replace real-device performance acceptance.

CI pins `playwright-core@1.62.1` and the self-contained `@sparticuz/chromium@158.0.0` QA browser, matching local 3D verification. These are test-only dependencies and are not shipped to visitors. The bundled SwiftShader libraries avoid a system Chrome/ANGLE startup failure on hosted runners.

## Mobile performance profiling

`node scripts/profile_universe_mobile.cjs` runs a sequential five-minute surface walk with six trusted CDP touch probes. It requires the same local Chromium/Playwright setup as interaction QA and records browser-frame cadence, per-minute results, long tasks, touch-event-to-observed-motion latency, heap samples, draw counts, context losses and runtime source hashes. Configuration uses `PROFILE_LABEL`, `PROFILE_PLANET`, `PROFILE_WIDTH`, `PROFILE_HEIGHT`, `PROFILE_DPR`, `PROFILE_CPU`, `PROFILE_SECONDS`, `PROFILE_QUALITY`, `PROFILE_OUTPUT` and `PORTFOLIO_BROWSER`. Results default to ignored `artifacts/uiqa/universe-performance/`; checked-in evidence and the device selection rationale are in `docs/ui/universe-mobile-performance.md`.

Run profiles sequentially without another browser or build sharing the host. CPU multipliers are relative to the executor, not calibrated phone classes. A mobile viewport with software WebGL cannot certify Android GPU behavior, thermal stability, battery consumption or Samsung Internet compatibility. Physical-phone acceptance remains separate.
