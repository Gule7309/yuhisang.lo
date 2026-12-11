# HY3D 3.6 for Idea Universe

Checked 2026-12-07. Decision: useful for an **offline landmark asset pilot**, not a replacement for the running world, navigation or mobile optimization. No generation request, account activation or purchase has been made, and no generated HY3D asset is included in this branch.

## What the official documentation confirms

[API guide](https://www.tencentcloud.com/document/product/1300/86390): text, single-image and multiview input; default results include GLB; optional PBR; 2K/4K/8K textures. The target face count ranges from 1,000 to 2,000,000 and defaults to 2,000,000; strict face targeting is an option. Target faces are not a substitute for measuring the delivered mesh's triangulated draw cost. PBR defaults off, texture resolution defaults to 4K. For image inputs, encode the art direction in the input artwork: the `style` parameter is text-only. Do not pass `result_format=glb`; GLB is part of the default result group.

[Tencent's announcement](https://www.prnewswire.com/news-releases/tencent-launches-hy3d-3-6-to-advance-professional-3d-asset-generation-302952420.html) describes improved high-poly structures/materials. Its quality comparison is the vendor's own evaluation; it is not evidence of this portfolio's asset quality or handset speed.

## Best fit for this site (design judgment)

| Asset | Fit | Preparation still required |
| --- | --- | --- |
| When2Ask observatory | First pilot: recognizable dome, telescope, door and platform | Clean silhouette, underside, UVs, mesh budget and existing collision footprint |
| Authority gateway / Trading Radar station | Good second candidates for distinctive world identities | Consistent scale, palette and materials across generated assets |
| Ship | Useful source mesh, after the landmark pilot | Separate hatch, ramp, landing legs and thrusters for existing animations |
| Astronaut | Later | Rig/skin, walk cycle and contact alignment; a static generated mesh is insufficient |
| Whole walkable planet | Poor first target | Ground topology, landing clearance and navigation must remain predictable |
| Space backdrop | Little benefit | Existing baked backdrop + inexpensive star layers serve this role |

## One-asset pilot

Create original front/side/back artwork of a compact ivory-and-ice-blue observatory with a chunky blue dome, short telescope, warm brass trim, framed windows and a readable entry. Rounded, simplified miniature forms; few large material regions; no tiny lettering, noisy surfaces, terrain, star background or surrounding buildings. Use the same object and proportions in every view. Bruno Simon is a direction for tactile shapes and composition, not a source of copied game models.

Generate the **station alone**, clean it in Blender, reduce/rebuild topology, bake useful detail, and export a GLB. Use a removable asset slot at the existing station anchor, keeping the current procedural landmark as fallback. Do not change landing, walking, research content or URLs for the pilot.

Proposed project budgets, not HY3D guarantees: start at 3–6k delivered triangles, 1–2 material slots, 1K texture atlas (2K only if the real viewing distance justifies it), plus a 0.5–1.5k distant LOD. Inspect normals, UV seams, rear/underside geometry, door clearance, texture memory and transferred bytes. Generated high-poly source and 8K textures should stay out of the published mobile bundle. Compare screenshots at the real 2.5D camera and profile the full landing/walk scene on Pixel 10 and the selected Android tiers before expanding to other planets.

This is an assessment and pilot brief. A loader, generated model, retopology result and physical-phone acceptance are **not implemented/verified by this document**.

## Access, costs and terms

Official [international pricing](https://www.tencentcloud.com/document/product/1300/78937), checked Dec 7, lists USD 0.02/credit: single-image geometry 30 credits (USD 0.60), single-image geometry+texture 70 (USD 1.40), multiview geometry+texture 100 (USD 2.00). These exclude retries, additional processing and applicable tax. The [mainland Dec 8 change](https://cloud.tencent.com/announce/detail/2611) is a different pricing notice; do not mix its credit table with international prices.

The [trial page](https://www.tencentcloud.com/document/product/1300/80423) lists 100 Hy3D 3.6 credits for eligible new accounts, but activation/eligibility must be checked in the actual account. No balance or trial availability was checked here.

The service is governed by [TokenHub terms](https://www.tencentcloud.com/document/product/301/78869), the linked AI service terms and any applicable platform-specific terms. Do not apply a past Hunyuan open-weight model license to this hosted API. An actual asset release needs its input provenance and applicable export/use terms recorded; the vendor does not warrant non-infringement or exclusive output. No credentials belong in the website or public repository.
