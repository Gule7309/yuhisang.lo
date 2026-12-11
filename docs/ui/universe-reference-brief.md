# Idea Universe — approved visual and interaction brief

Date: 2026-11-30. Repository: Gule7309/yuhisang.lo. Platform: existing static HTML/CSS/ES modules, Python-generated bilingual pages. Mode: approved visual inspiration + existing site system.

## Source and scope

The owner approved the three generated images in this conversation: miniature navy-space universe, a hovering blue-white ship, and an astronaut exploring a complete sandy sphere. Copies are in `docs/ui/references/universe-{overview,landing,exploration}.webp`. These compressed copies preserve the approved composition. They are art direction, not screenshots of functioning software. Supporting references: https://bruno-simon.com/ (tactile low-poly appearance); https://oskarstalberg.com/game/planet/planet.html (radial world). Assets are original procedural meshes; Three.js is vendored under its MIT license. Do not copy third-party game models.

Must match: true spherical worlds, chunky blue-white ship/laboratory, small astronaut, soft warm illumination against navy, gentle oblique camera, visible landing/disembark sequence, sparse HTML overlays. Adaptations: deterministic procedural models; legible mobile UI; existing CMS content drives each destination; anchored/assisted flight and tap-to-walk replace difficult free flight. All dimensions/colors below are estimated from approved art, not measured design tokens.

## Geometry and UI

- Scene fills an independently opened `/universe/` route; never replaces the academic homepage.
- Navy #10243e, pale text #f4f6fc, muted text #b9c8de, accents #adc9ff, sand #e6cfac, cream #f2ebe0, grass #9caa70.
- Desktop 1440×1000 and mobile 390×844 / 320×700, DPR 1 for repeatable captures. Camera responds to aspect ratio. Controls at least 44 CSS px.
- Existing system sans-serif; small uppercase eyebrow; quiet header; one primary travel action. Destination information below scene on mobile. Exploration controls stay outside text panels.
- Shared landmarks: landing pad, lab/workshop, interactive experiment/exhibit, communications tower. Character and ship remain physically attached to the curved surface.
- States: loading, orbit/selection, approaching, landing, docked, disembarking, exploring, boarding, launching, reading, experiments, settings, recoverable errors.

## Integration and content

Homepage nav and a compact static SVG preview; generated research/project/note detail links; a persistent return-to-portfolio link. Same works/profile/writing JSON is exported into `content/universe-data.json`, with curated relations/appearance in `content/universe.json`. Published notes become idea worlds. Home world uses public profile. No fabricated private ideas, results, releases or visitor counts.

## QA

Deterministic seeded worlds; reduce motion for stable endpoint screenshots; actual animation path tested separately. Ready selector: `body[data-ready="true"]`. Test both languages, hash deep links, keyboard movement, taps, skip/return, collision, experiments, resource disposal, WebGL unavailable fallback. A browser viewport emulation is not a physical-phone performance test. Pixel differences from generative art are not a numeric fidelity score.

File scope: new universe modules/asset/data generator/metrics worker + scoped entry links in existing site generators/CMS/build workflow. Existing research-first layout, canonical URLs, text routes and publication status remain authoritative.
