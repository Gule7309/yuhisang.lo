# Idea Universe — art update and verification

Date: 2026-12-07. Previous branch head: `7559869d9dac2786a00b417759445c1498bac626`. **Decision: needs owner art review and physical-phone acceptance.** This is an implemented, tested feature-branch update, not a production release or a claim of matching Bruno Simon's production quality.

## Actual appearance

[Source-grounded brief](universe-art-direction-v2.md) · [All ten worlds](universe-art-v2/all-worlds.webp) · [Phone surface](universe-art-v2/exploration-390.webp) · [Phone universe](universe-art-v2/orbit-390.webp)

![Four representative worlds, captured from the running app](universe-art-v2/four-worlds.webp)

The per-world images are unaltered browser captures compressed as WebP. Contact sheets only resize, arrange and label these captures. They are not generated concept images. Same 2.5D camera, navigation and content; distinct landmark silhouettes, palettes and biomes now differentiate the worlds. The common round planet and navigation layout remain intentional. References guide tactile forms, warm/cool light and vegetation clusters, not a numeric pixel match to an offline concept render.

| Destination | Identity |
| --- | --- |
| Home | Harbor cottage, pink trees and garden seating |
| Authority-Aware Agents | Twin-tower permission gate, slate terrain, conifers and solar equipment |
| When2Ask | Ice-blue domed observatory, telescope, crystals and orbit rings |
| Trading Radar | Ochre desert, satellite dish, cactus and field equipment |
| VR Dementia | Memory garden, flower pergola, benches and pink groves |
| PixelFit | Coral atelier, awnings and color-swatch facade |
| Tavi | Mint travel outpost, open hangar, windsock and palms |
| GPTL | Compact city buildings, window grids and crosswalk |
| Asking-before-acting idea | Ochre threshold arch and access terminal |
| Missing-hypothesis idea | Purple orrery, orbital hoops and crystal landscape |

Ship additions include mechanical paneling, vents, engine collars and navigation lights. The astronaut has a collar, ear pieces, backpack tanks and suit controls. Chunky components receive beveled geometry; small thin slats/leaves use simpler geometry to avoid spending most of the mesh budget on invisible bevels. Paving, grouped foliage and theme-specific field equipment add depth without changing landmark entry coordinates.

The cosmos combines a still, aspect-preserving CSS nebula with two spatial star layers. Canvas gradient grid artifacts were fixed before capture with a one-time smoothing/grain pass. The sky is baked once, without per-frame noise or postprocessing.

## Verification

- Full browser journey: **PASS**, 1440×1000 and 390×844; 320px layout, animated arrival/skip, keyboard/touch walking, both scripted experiments, fallback and homepage return included.
- All **10** themed worlds: guided station walk passes. Three raycast probes per world verify that merged model faces retain station, experiment and tower identities.
- Automated accessibility: **0 violations across 8 EN/zh states**.
- Repeated world visits retain stable geometry allocations: `[84, 84, 84, 84, 84]` desktop and `[84, 84, 84, 84, 84]` mobile.
- Per-world capture draw counts: **64–72**. Static parts sharing a material are combined, rather than submitted as many small individual meshes. Moving limbs, hatch, ramp, thrusters and experiment objects stay movable.
- Final local logic/content suite: 72 Node and 65 Python checks passed after the rendering changes; media validation also passes. Full PR CI validates the submitted commit separately.

Raw evidence: [journey](universe-art-v2/journey-results.json), [worlds and picking](universe-art-v2/world-results.json), [accessibility](universe-art-v2/accessibility.json), [runtime source hashes](universe-art-v2/source-hashes.json).

## Software rendering observations

Sequential Chromium 158 / SwiftShader runs on this executor, 390×844 CSS pixels, DPR 3, 4× CPU throttling, automatic quality, 60 seconds each after warmup. These are diagnostics of software rendering, **not Pixel 10 or Android emulator/device results**. CPU multiplication is not a phone calibration. The December 7 baseline was rerun after the environment resumed; older December 4 and November figures are not used as the current baseline.

| Scenario | Average FPS | P95 frame | Frames >100ms | Final draw calls | Final triangles | Final pixel ratio |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Previous art, same-session baseline | 56.7 | 33.2 ms | 0 | 95 | 7,550 | 0.75 |
| New art, before material batching | 36.3 | 50.0 ms | 0 | 105 | 21,070 | 0.75 |
| Authority, final art | 50.9 | 33.4 ms | 0 | 69 | 17,474 | 0.75 |
| Tavi, final art / dense palms | 48.3 | 33.4 ms | 0 | 71 | 20,092 | 0.75 |

The first art pass regressed rendering cadence. Combining static geometry by material, avoiding redundant full-scene matrix updates, simplifying thin geometry and compositing the stationary sky reduced work. The final art still has more geometry than the old prototype; these single runs do not establish statistically significant speed differences or handset acceptance. Any remaining long frames are explicitly counted above. Profile scope is warmed exploration; flight/loading are functionally tested, not included in the average FPS.

All retained profiles record runtime source hashes, errors/context losses and input observations. Raw profiles: [baseline](universe-art-v2/baseline-dec07.json), [before batching](universe-art-v2/authority-before-batching.json), [final Authority](universe-art-v2/authority-final.json), [final Tavi](universe-art-v2/tavi-final.json). Input probes are a small sample. Some runs record fewer than the six attempted touch probes; missing motion samples are not treated as passed responses. These observations are not a broad latency guarantee. Actual five-minute Pixel 10, Samsung/other Android, thermal and battery testing remains unperformed.

## HY3D 3.6 assessment

[Assessment and concrete pilot brief](../universe/hy3d-3.6-evaluation.md). The recommended first asset is the When2Ask observatory, generated separately from its planet and then cleaned, reduced, baked and measured. No HY3D API call, purchase, generated mesh or loader has been added. It can assist asset production; it does not automatically supply navigation, character animation, consistent art direction or mobile performance.

## Remaining review

The worlds remain procedural miniatures. Their broad shapes and identities are much more distinct, but author-level model polish, material finish and composition still need owner judgment; no Bruno-equivalence is claimed. Production remains unchanged. Shared visit growth still requires its separately undeployed backend.
