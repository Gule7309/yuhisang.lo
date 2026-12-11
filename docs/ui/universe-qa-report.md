# Idea Universe — implementation QA

**Latest art/runtime evidence: [2026-12-07 update](universe-art-v2-qa.md).** Screenshots and draw counts below are the original November implementation and are retained as historical evidence.

Date: 2026-11-30. Base: `df05805d293c61209972900c65e588a9062e1936`.

**Decision: NEEDS_REVIEW.** The implemented browser journey, static content integration, unit tests and automated accessibility checks pass. Physical-phone performance, the undeployed optional visits service and final owner art review remain unverified. This change is prepared on a feature branch; production has not been deployed.

## References and actual implementation

Approved sources and adaptations: [reference brief](universe-reference-brief.md). Original art is a generative concept at 1024×1536, rather than a pixel-exact functional UI specification. Actual tests use 390×844, 320×700 and 1440×1000 at DPR 1. Pixel mismatch ratio, overlay and diff are **not comparable** across these states/viewports; no numeric fidelity score is claimed.

The implementation uses original procedural low-poly meshes. It approximates the approved palette, scale and oblique miniature-world direction; it does not reproduce every model or the offline-rendered lighting in the concept image.

| State | Actual running-site screenshot |
| --- | --- |
| Mobile universe | [Orbit](universe-actual-orbit-390.webp) |
| Mobile exploration | [Surface](universe-actual-exploration-390.webp) |
| Desktop exploration | [Surface](universe-actual-exploration-1440.webp) |

![Mobile surface, captured from running code](universe-actual-exploration-390.webp)

These are compressed, otherwise unaltered browser captures. They show functioning code, not image-generation output. Full-resolution captures and the other journey states are produced locally under `artifacts/uiqa/universe/` by the checked-in QA runner.

## Executed checks

| Gate | Result | Evidence |
| --- | --- | --- |
| CMS/content and logic tests | PASS | `node --test tests/*.test.cjs`: 72 passed; Python discovery: 65 passed |
| Static generation | PASS | Homepage, projects, research, journey, notes, overview and universe export built successfully |
| Existing published media | PASS | `python scripts/validate_media.py`: 11 work image references validated |
| Desktop + mobile journey | PASS | [Machine-readable results](universe-journey-results.json); both sizes complete assisted arrival, disembark, spherical keyboard movement, guided walking, experiment, reset, connected travel and returning to orbit |
| Experiments change the 3D world | PASS | Permission confirmation moves documents; adding a missing candidate makes a new candidate object visible; reset restores state |
| Touch controls | PASS in emulation | Tap interactions and optional movement pad exercised through pointer input; actual touchscreen ergonomics require device review |
| Loading/engine failure | PASS | WebGL-disabled and blocked-vendor scenarios both expose usable normal-page reading links |
| Reduced motion + skip | PASS | Endpoint transitions and the non-reduced-motion approach/skip path tested separately |
| Focus/dialogs | PASS | Native modal closure, Escape, list-to-content navigation, and keyboard controls exercised |
| Automated accessibility | PASS | [Axe results](universe-accessibility-results.json): 0 WCAG 2 A/AA + 2.1 AA violations across 8 states, EN and zh-Hant |
| Narrow layout | PASS | 320×700, 390×844 and 1440×1000 have no document overflow; controls remain reachable |
| Regular homepage preservation | PASS | Opening the ordinary homepage does not request Three.js or `universe-data.json`; returning from universe restores the reading position |
| Repeated world disposal | PASS | Five successive arrivals have stable geometry counts `[49,49,49,49,49]` in each tested viewport |
| Shared visits handler/SQL | PASS locally | Actual SQLite migration + trigger tested for atomic totals, deduplication, bad origins/worlds/bodies, rate limits and Taipei date boundary |
| Shared visits production binding | NOT TESTED | Service source is supplied; no account, database or endpoint has been provisioned/deployed. UI reports visitor growth inactive |
| 5-minute physical iPhone/Android performance | NOT TESTED | No physical handset connected; cannot certify the 55–60 FPS acceptance target |
| Audio quality | NOT TESTED perceptually | Optional quiet Web Audio effects are off by default; no autoplay or external audio downloads |
| Final art approval | NEEDS REVIEW | Owner-approved concept direction is implemented with procedural models and must be judged from the actual screenshots/interactive build |

## Mobile performance follow-up (2026-12-02)

Continuous adaptive resolution replaces the initial one-time quality decision. New regression checks cover late slowdowns, frames longer than 200ms, isolated GC stalls and the resolution floor. Repeatable high-DPR mobile-viewport profiling and device-selection research are documented in [mobile performance](universe-mobile-performance.md). Software-WebGL results do not pass the physical-phone acceptance gate.

## Rendering and payload observations

Headless Chromium 158 uses software WebGL here. The representative exploration scene renders 95 calls / 7,550 triangles, following batching of repeated geometry and contact shadows. The preceding version rendered 138 calls for equivalent scenery. Global reusable materials/geometry are retained, and detailed worlds are disposed on departure.

The JSON evidence includes short-run frame samples from this software renderer. Desktop samples can be considerably slower than emulated mobile samples because the larger image is rasterized in software. Those values are diagnostics of this executor, **not real-phone benchmarks** and not a substitute for sustained-device testing.

The sum of local runtime/data files is about 0.87 MB raw, about 0.23 MB when each is locally gzipped. This is a packaging calculation, not a deployed transfer trace. No 3D code is imported on the normal homepage. Real mobile quality caps the internal pixel ratio; automatic mode can lower it further, and light mode avoids realtime shadow maps.

## Findings fixed during implementation

1. Original desktop framing cropped the globe and made the character difficult to read. Camera placement, initial spherical frame and aspect-aware framing were adjusted. Mobile labels are clamped away from viewport edges.
2. Closing the Places dialog and immediately starting a walk could race its close event. Closing now resumes movement synchronously and restores focus appropriately.
3. Two landmark entry coordinates were inside their collision footprints. They were moved outside; a regression test validates all guided entries.
4. Repeated contact shadows created unnecessary draw calls. A shared material and instanced static geometry reduced the render-call count.
5. Engine import failures previously risked an indefinite loading screen. Renderer/model imports are inside recovery handling, and context loss disposes the scene before offering reading routes.
6. Stable screenshots wait for the camera to settle. Approach screenshots intentionally capture a moving intermediate state.
7. Interaction checks wait for observed movement and experiment endpoints instead of fixed short delays, so slower software-rendered runners exercise the same behavior without racing the animation.

## Content and scope

10 published destinations: home, 2 research, 5 projects, and 2 working-note ideas. 5 explicitly explained connections are exported from CMS-owned data. For legibility, the overview focuses on the selected world plus two related/nearby destinations; the Worlds catalog always exposes all published destinations.

Normal text pages remain canonical. Project workshops show actual existing images, code/demo links and entered version history when available. Research interactions are labeled scripted illustrations, without LLM calls or invented results. No private/unwritten ideas or fake visitor counts were introduced.

Content and relationship growth is implemented. A bounded optional visitor contribution is supported by the supplied service. A current world uses a fixed snapshot; visitors do not create unbounded NPCs or decorative objects.

## Before production approval

Review the actual rendered art and interaction. Run the same journey on the intended iPhone and Android device, record browser/OS, and measure sustained performance. If shared visitor growth is desired, review and deploy its persistent backend, then configure its public HTTPS endpoint through the CMS. These are outstanding validation/deployment steps, not passed checks.
