# Idea Universe — Android coverage and performance

**Art update 2026-12-07:** the measurements below precede the richer world models and cosmos. Current software profiles are reported in [art update QA](universe-art-v2-qa.md); do not apply these older FPS figures to the new art.

Date: 2026-12-02. **Decision: NEEDS_PHYSICAL_DEVICE.** Software-rendered mobile profiles and regression checks are evidence about this implementation on this host. They do not certify a Pixel, Galaxy, Redmi, OPPO or vivo handset. The owner reports using a Pixel 10; no physical Android device is connected in this session. The universe remains in draft PR #37, not deployed to the public portfolio.

## Which Android devices deserve priority?

The public usage data supports brand selection, not a ranking of currently active individual phone models. Statcounter measures sampled website page views, not unique phone owners, shipments or sales. The denominator below is **all mobile website traffic, including Apple**; these are not Android-only percentages or this portfolio's audience analytics.

| Android vendor | Taiwan, November 2026 | Worldwide, November 2026 |
| --- | ---: | ---: |
| Samsung | 17.81% | 21.06% |
| OPPO | 6.64% | 7.24% |
| Xiaomi | 5.64% | 10.71% |
| vivo | 4.72% | 7.13% |

Sources: [Taiwan mobile vendors](https://gs.statcounter.com/vendor-market-share/mobile/taiwan/#monthly-202611-202611-bar), [worldwide mobile vendors](https://gs.statcounter.com/vendor-market-share/mobile/worldwide/#monthly-202611-202611-bar), [measurement methodology](https://gs.statcounter.com/faq#methodology), retrieved 2026-12-02. Google not appearing among the displayed leading vendors is not a numerical estimate of Pixel usage.

The following is a **proposed test sample**, inferred from those brand distributions and the need to exercise different performance tiers. It does not claim that the named models are the most-used phones.

| Priority | Physical test candidate | Purpose | Current physical result |
| --- | --- | --- | --- |
| P0 | Owner's Pixel 10 / Chrome | Available personal-device baseline | NOT RUN; OS/browser versions not supplied |
| P0 | Galaxy A16 or A17 / Chrome + Samsung Internet | Samsung entry-tier rendering and browser behavior | NOT RUN |
| P0 | Galaxy A36 or A56 / Chrome + Samsung Internet | Samsung mid-tier usability and sustained rendering | NOT RUN |
| P1 | A 2–3-year-old Redmi Note / Chrome | Xiaomi coverage, especially worldwide visitors | NOT RUN |
| P1 | A 2–3-year-old OPPO Reno or A-series / Chrome | OPPO coverage, especially Taiwan | NOT RUN |
| P2 | Available vivo Y/V-series / Chrome | Broader Android vendor/driver coverage | NOT RUN |

Exact regional SKU, RAM, Android release, browser version and display mode must be recorded when a real phone is tested. Browser/GPU capability determines 3D availability; do not block a visitor merely by Android version or brand. Unsupported WebGL retains the ordinary reading routes.

## Reproducible software profiles

The runner is `scripts/profile_universe_mobile.cjs`. Each browser is run **sequentially**, with the same packaged Chromium 158 + SwiftShader distribution. No second browser benchmark shares the executor. After reduced-motion arrival and a three-second warmup, measurements cover the same seeded research world, six trusted CDP touch probes followed by repeated directional walking, at the requested CSS viewport and device-pixel ratio. Timed profiles cover warmed surface exploration, not cold loading or flight timing; the separate full browser journey checks the normal approach, skip, boarding and return behavior functionally.

The independent browser-frame sampler counts long frames too. FPS is the number of frame intervals divided by their total duration. P95 is the 95th percentile of frame interval. It is browser/renderer scheduling cadence, not a display scanout or phone GPU completion measurement. Touch timing runs from a trusted touch event reaching the page to observed character motion, not finger-to-photon latency. Six touch observations are too few for a broad input-latency guarantee.

CPU multipliers are relative to this host. They are not calibrated to a named handset, and do not simulate its GPU, memory bandwidth, battery or thermal throttling. See Chrome's [device-mode limitations](https://developer.chrome.com/docs/devtools/device-mode) and [real-world performance discussion](https://developer.chrome.com/blog/devtools-grounded-real-world).

The baseline is runtime source from commit `b7f4e4ebcfe1e8067012ac6d98a05144e00551a5`. The paired follow-up tests continuous automatic adaptation. Subsequent long/stress profiles use the final runtime, including the explicit light-quality cap. Follow-up JSON records SHA-256 of the loaded local runtime sources; baseline data predates that hash field. This is an exploratory single paired comparison, not a statistically controlled benchmark across handsets.

| Software profile | CSS viewport / DPR | CPU multiplier | Duration | Average FPS | P95 frame | Frames >50ms | Final pixel ratio |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| before-360-cpu4 | 360×800 / 2.625 | 4× | 120.0s | 53.5 | 33.3ms | 9 | 1.35 |
| after-360-cpu4 | 360×800 / 2.625 | 4× | 120.1s | 59.7 | 16.8ms | 0 | 1 |
| sustained-390-cpu1 | 390×844 / 3 | 1× | 300.0s | 59.4 | 16.8ms | 5 | 1 |
| stress-412-cpu6 | 412×915 / 2.625 | 6× | 60.1s | 55.4 | 33.3ms | 2 | 1 |

Five-minute run, per minute:

| Minute | Average FPS | P95 frame |
| --- | ---: | ---: |
| 1 | 57.6 | 16.8ms |
| 2 | 60.0 | 16.7ms |
| 3 | 59.7 | 16.8ms |
| 4 | 59.8 | 16.7ms |
| 5 | 59.8 | 16.7ms |

All four runs recorded zero runtime errors, context losses and frame intervals over 100ms. All six trusted-touch probes in each run produced observed motion. The five-minute world retained 43 renderer geometry allocations and 2 textures, with 95 draw calls / 7,550 triangles at each snapshot. These are observations of this host, not a phone pass or a complete GPU/native-memory leak analysis.


Raw profile JSON is retained in [universe-performance/](universe-performance/). No physical-device result is included in those files; each is labeled `physicalPhoneAcceptance: NOT_TESTED`.

## Implementation findings and fixes

1. Previously, automatic quality evaluated only when its frame buffer reached exactly 180 samples. A slowdown later in a visit could never trigger another evaluation. It also discarded frames longer than 200ms, obscuring severe slowdowns.
2. Active frame windows are now evaluated continuously, including travel and exploration. Two slow windows reduce the pixel-ratio cap through 1.35, 1, 0.85 and 0.75. One isolated compilation/GC stall is insufficient. Pausing or hiding the page resets the sampling window; the resolution does not repeatedly bounce upward.
3. Explicit light quality uses the 0.75 cap. HTML labels, text, controls, content and destinations retain their CSS resolution and behavior. High quality remains an explicit user choice.
4. Four deterministic regression tests cover late slowdowns, severe frames, isolated outliers and pause/floor behavior. The existing browser journey additionally verifies the light-quality cap and touch movement. CI records a 60-second software rendering diagnostic and uploads its JSON; no hardware-dependent FPS threshold is treated as an Android pass.

Heap samples can fluctuate with garbage collection; stable mesh counts are not proof of absence of every memory leak. No battery, surface temperature, Android thermal-throttling or Samsung Internet measurement has been made here.

## Physical acceptance still required

Proposed acceptance targets, to be validated on actual devices: baseline/mid-tier sustained exploration aims at 55–60 FPS; entry-tier light quality should retain at least a stable 30 FPS, usable touch controls and readable UI. Repeated long stalls, context loss or a crash fail acceptance even when average FPS looks acceptable. These are project targets, not results established by the software profiles.

A handset run needs a reachable reviewed build of this branch; the current public GitHub Pages site does not yet include the universe. Use a local build reachable from the phone or a separately authorized preview/release. No deployment was performed for this profiling task.

Record model/SKU, RAM, Android/browser versions, refresh mode and quality setting. Use the phone itself for interaction. For Chrome, connect using the official [Android remote debugging instructions](https://developer.chrome.com/docs/devtools/remote-debugging), then measure frame timing on the actual phone. Disable DevTools screencasting while measuring; Chrome documents its effect on frame rate. Repeat in Samsung Internet on the Samsung samples.

| Time | Activity |
| --- | --- |
| 0:00–0:30 | Select worlds and inspect the orbit view |
| 0:30–1:00 | Approach, land and disembark |
| 1:00–3:00 | Walk by tapping and movement pad; open/read/reset an experiment |
| 3:00–4:30 | Board, visit two related worlds and return |
| 4:30–5:00 | Return to the ordinary reading page and re-enter |

Report per-minute timing, visible stalls, touch failures, context loss and memory behavior; record warmer repeat runs separately. Until those handset records exist, the physical-device gate remains **NOT TESTED**.
