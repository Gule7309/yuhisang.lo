# Portfolio Content Management Guide

**Live site:** https://gule7309.github.io/yuhisang.lo/  
**CMS:** https://gule7309.github.io/yuhisang.lo/admin/

The website is intentionally academic and selective: real, public evidence matters more than an exhaustive project list.

## How content is stored

| CMS section | Data | What to update |
| --- | --- | --- |
| Profile, Education and Experience | `content/profile.json` | Headline, biography, schools, role descriptions, socials, CV |
| Research and Projects | `content/works.json` | Research, products, image, screenshot gallery, links, ordering |
| News | `content/news.json` | Public dated updates |
| Writing & Research Notes | `content/writing.json` | Notes with bilingual summary and article body |
| Awards & Credentials | `content/achievements.json` | Evidence-backed achievements, English exams and awards |
| Beyond Research & Photography | `content/personal.json` | Small personal introduction and a photo gallery |

Sveltia CMS uses a repository-limited GitHub token with **Contents: Read and write**. Keep the token private. Every CMS save commits to `cms-staging`; the public website deploys only when a reviewed PR is merged into `main`. A new `published:false` entry is hidden from the website, but **NOT** from this public GitHub repo; keep confidential material outside this repo.

## Project testing and download links

In **Research and Projects**, select a project (for example PixelFit). The six optional fields are tester signup/group, Android beta opt-in, tester-only Android download, iOS public TestFlight, Google Play public listing, and App Store public listing. When both group and Android opt-in are present, the page shows two ordered steps and tells visitors to use the same Google account. A tester-only store link stays in the testing section until public release. The public case study renders bilingual testing and download sections only when a valid link is present. Leave fields empty until the corresponding channel is genuinely available. Android can be released while iOS remains in beta; remove the beta link when recruitment closes. Test links are not store release links. The existing project status remains separately editor-managed.

Enter only public HTTPS links approved for public sharing. Never place private invitations, individual tester emails, authentication tokens or non-public listing URLs in this public repository. Store links must point to the actual published app on the official domain; URL shape validation does not verify listing availability. Follow the usual staging review and publish workflow.

## Draft → Review → Publish (staging-branch workflow)

**CMS editor:** [Open CMS](https://gule7309.github.io/yuhisang.lo/admin/) · **Release steps:** [Publishing guide](https://gule7309.github.io/yuhisang.lo/admin/publish.html)

The existing Research and Projects collection stores multiple entries in one `content/works.json`. Sveltia CMS explicitly does **not** support Editorial Workflow for this single-file collection. Rather than breaking its editor, this site uses a **branch-level review**: the CMS GitHub backend is configured for `cms-staging`, while GitHub Pages is deployed only on pushes to `main`.

1. Edit a record and use the existing live bilingual CMS preview. **Save** writes to the public `cms-staging` branch, not `main`; this is a persistent branch draft.
2. Open [Compare main...cms-staging](https://github.com/Gule7309/yuhisang.lo/compare/main...cms-staging?expand=1) and create a PR with base `main` and head `cms-staging`. Check changed files, bilingual text, research provenance and the automated tests.
3. The staging publication gate fails if the staging branch is behind the current `main` or if its PR changes anything outside approved content JSON and CMS media paths. **This CI check is not an enforced branch protection rule** unless repository settings separately mark it required.
4. Publish **only** by deliberately merging the reviewed PR to `main`; verify GitHub Pages deployment and public Review Center. Reconcile `cms-staging` with `main` afterward. Never force-reset a branch with unpublished edits.

**Important:** There is no private drafting, per-entry isolated PR or automated publish approval here. The staging branch and all uploaded materials remain visible in the public GitHub repository. Review Center reads the **deployed** source, not pending drafts. Keep confidential information out of this repository.

**Maintenance:** If unrelated code changes reach `main`, staging may be behind. Merge the latest `main` into `cms-staging` carefully, resolve any JSON conflicts and rerun checks before publishing. Do not force-push away draft commits. If other developers are editing the same `works.json`, coordinate review because a single-file collection rewrites that shared file.

## Release status dashboard — staging review visibility

Open the [publishing dashboard](https://gule7309.github.io/yuhisang.lo/admin/publish.html) to inspect **public, read-only** GitHub data before publishing:

- The live comparison against `main...cms-staging`: branch divergence, candidate changed file paths, whether any paths fall outside CMS-approved JSON/media, and a link to any open staging publication PR.
- A separate, more reliable **effective Research / Projects content comparison** directly reads `content/works.json` from the `main` and `cms-staging` tips; it reports added, modified and removed slugs and does not confuse squash-merged history with actual content changes. Other collections still require PR inspection.
- Refresh is manual. GitHub's unauthenticated APIs may be rate limited; when either API is unavailable, follow the GitHub Compare/PR links for confirmation.
- The GitHub Compare candidate file list compares against the **merge base**. After a squash merge, history divergence may cause previously published files to reappear. It is a review aid, not a release guarantee.

**Important:** This dashboard has no GitHub Token and cannot create, approve, merge, or sync PRs. A green status does not mean academic claims, permission, CI or branch protection have been reviewed. Continue to review the full PR, enforce required checks in GitHub repository settings, and explicitly merge only when ready. Never reset a staging branch with unpublished content simply to make the dashboard green.

## CMS release lifecycle acceptance (Phase 25)

The release workflow has two separate verification layers. **Automated integration tests are safe simulations**, not an authenticated CMS session:

- `tests/cms-release-lifecycle.test.cjs` creates throwaway **local** Git repositories. It simulates a staging save without affecting main, an explicit reviewed main change, successful non-force fast-forward, divergence that preserves unpublished drafts, and stale workflow events that must not update staging. It also tests the published-content validation gate.
- `scripts/capture_cms_release_qa.cjs` checks the release dashboard in headless Chromium with **mocked GitHub API responses**. It verifies review status, candidate changed files, effective Research / Projects draft content differences, a link to an existing PR, and refresh. No real PRs or edits are created.
- The `Safely sync CMS staging after deploy` workflow now calls the same `scripts/cms_staging_sync.sh` implementation exercised by local Git tests, avoiding divergence between testing and production.

**Still requiring human acceptance:** Sign in to the real Sveltia CMS with your own restricted GitHub token; make a harmless, non-sensitive staging-only change; confirm that main and GitHub Pages are unchanged; review the actual content PR and its required checks; explicitly merge only after approval; confirm the deployed content; and inspect the staging-sync result. Do not use fake research or publish an unreviewed test record on the public site.

**Branch protection remains a separate repository administrator task.** Before relying on checks as mandatory safeguards, require the Portfolio validation, full PR checks and staging publication gate, require PR review, and block direct pushes to main. The CLI and integration tests do not change repository rulesets or security settings.

## CMS release safety — checks, synchronization, and recovery

**Before publishing:** The GitHub PR from `cms-staging` into `main` runs the existing content-file allowlist and now compares `content/works.json` against the base branch. New or modified **Published** research/projects require bilingual title, subtitle, and summary, recognized category, and (for preprints and peer-reviewed items) appropriate paper URL and venue fields. Slugs must be valid and unique, even for Hidden items. These are **structural checks only**, not proof of publication, ownership, licensing, or factual correctness. Removed published entries and changed public entries are flagged for human review. The CI report is advisory unless branch protection requires it.

**After publishing:** A successful `Publish portfolio` run starts `Safely sync CMS staging after deploy`. It reads both branch tips. If `cms-staging` is an ancestor of the deployed `main`, it attempts a **non-force fast-forward** to current main. If a new main commit appeared after the run, or staging contains any commits not present in main (including after squash merges), it skips and records a warning. This is deliberate: **never erase a draft or resolve divergent edits automatically**. Inspect the workflow Summary and [Publishing Dashboard](https://gule7309.github.io/yuhisang.lo/admin/publish.html).

**Rollback procedure:** Do not force-reset `main` or `cms-staging`. If a content release was wrong, find its merged PR and choose **Revert** on GitHub (when available), or prepare a new PR that restores an earlier **reviewed content version**. Re-run all checks, merge the corrective PR, and wait for deployment + smoke verification. Check both language variants and any generated CV. For an urgent confidential information disclosure, note that deleting or reverting public repository files does **not** erase Git history; treat exposed secrets as compromised and rotate/revoke them immediately.

**Limits:** GitHub Actions may lack permission to update a protected staging branch; in that case the sync job fails or warns without changing published data. After a squash-merged content PR, the staging history often diverges; retain edits, reconcile branches manually, review changed JSON and use a normal PR. The sync job does not automatically merge staging into main or create approval. Do not store private drafts in this public repository.

## Sveltia CMS live editing preview (Phase 15)

The **Research and Projects** editor now registers a custom bilingual preview pane using the official Sveltia CMS `registerPreviewTemplate('works', ...)` API. This preview is driven by **the current entry in the editor**, including changes not yet saved. It shows English and 中文 title, subtitle, summary and optional research questions side by side, along with a checklist for mandatory fields and missing own-paper URL/venue information. The preview is visually approximate: for final media, routing and full page styling, confirm the actual website after publishing.

Important: The preview **does not save**, publish, validate academic claims or create private drafts. CMS uses Sveltia's simple editor workflow targeting public `cms-staging`: Save does not deploy. Create a content-only GitHub PR to `main`, review it and explicitly merge to deploy. Even `published:false` content remains accessible in the public repository. Do not enter confidential evidence or private drafts.

Sveltia already controls its editor dirty/save state. We do not intercept the Save button or install an unverified global `beforeunload` handler. Use the CMS's built-in controls, check both languages in preview, save the staging draft, then review the entire diff before a separate publishing merge.

## Content Review Center — saved/public source audit

Open **[Content Review Center](https://gule7309.github.io/yuhisang.lo/admin/review.html)** from the CMS live preview's review link, or open its URL directly.

- The **live CMS preview** shows the current editor entry, including edits that have **not** been saved. The separate **Review Center** reads the latest currently deployed public `content/works.json`; it does not inspect unsaved editor state and can lag a new commit while Pages deployment runs.
- Browse saved research and projects in either language. Filter by category, published/hidden status, missing required fields or keywords, and see duplicate slugs.
- Required EN/中文 title, subtitle and summary fields are checked **independently**. An English display fallback is explicitly **not** interpreted as completed Chinese translation.
- Research declaration checks verify the *format* of a paper HTTPS URL, whether peer-reviewed status has a venue, and whether the publication status is recognized. Neither link content nor publication authenticity is certified by these checks.
- A Published record gets a link to its public detail page. Hidden means *not rendered in site listings*, **not private**: the source and Git history are publicly readable.

**Workflow:** preview current edits in CMS → confirm bilingual fields and public claims → save to `cms-staging` → open a content-only PR and review it → merge to `main` → allow Pages to deploy → inspect the saved record in Review Center → inspect the final public page. The checker does not write to GitHub, save CMS edits or prevent publication. No unverified unsaved-change interception is installed.

## CV (automatically generated)

The PDF at `/assets/generated-cv/Yu-Hsiang_Luo_CV.pdf` is generated on each Pages deployment by `scripts/generate_cv.py`. It uses **public** data from `profile.json`, `works.json`, and `achievements.json` (English fields only). No personal phone, home address, private employer documents, or experimental results are used.

To replace the automatically generated PDF with a bespoke version, open **Profile and Links → Public CV PDF**, upload a PDF, and save. Sveltia stores it under `assets/cv/`, updates the profile URL, and the site then links to your uploaded file. The generated PDF remains available but is no longer the primary CV link.

## Phone screenshot showcase

When an app has multiple **verified portrait screen captures**, set the project in **CMS → Research and Projects** to:
- Cover display: **Phone screenshots / 手機介面截圖**
- Upload a real Cover image and 2–4 genuine screenshots to the gallery, with bilingual captions
- Keep the accurate Cover label and provenance notice, e.g. “Real UI · browser QA” rather than “Android device capture”

This adds a three-screen editorial strip on the homepage and All Projects archive and arranges screenshots neatly in the project detail gallery. It does not create simulated mobile device images. The default layout stays unchanged for other works.

**PixelFit:** The four pictures are from its own October 2026 packaged web-app QA screens, not Android device captures, and show development/test data. The private source repository stays private. Do not claim these visuals prove the app has shipped on Google Play or that the numeric values are real workouts. Additional documentation: docs/media/PROVENANCE.md.

## Verified implementation traces (optional for projects & research)

Use **CMS → Research and Projects → Implementation proof / 程式碼實作證據** to connect a technical claim to *actual public source code*. Each entry needs both language descriptions, an exact excerpt, the language and a public GitHub permalink pinned to a **40-character commit SHA and line range** (for example `https://github.com/owner/repo/blob/<40-character-commit>/src/file.py#L23-L30`).

- Paste **1–14 consecutive source lines exactly**, including whitespace and comments, matching the selected `#Lx-Ly` range. There is a 1300-character excerpt budget. The site escapes code safely and shows a directly clickable source link.
- Source must be public and allowed to quote. Do **not** copy PixelFit's private code, unapproved collaborator code, credentials, private repository URLs, personal financial data, or production keys. Publishing the CMS record writes that source directly into public `content/works.json`.
- Explain what the snippet **proves and does not prove**. An implementation does not establish benchmark quality, investment returns, production reliability, or academic paper acceptance.
- The renderer omits invalid/unpinned URLs, too-long excerpts and mismatched line counts without inventing a link; records with no valid snippets show no empty section.
- When2ask's independent mechanism reconstruction still has `work_in_progress` publication status. Trading Radar is a **team repository**; snippets illustrate team system design rather than sole individual ownership.
- Source audit and exact locked revisions: [docs/engineering/SOURCE_TRACE_AUDIT.md](docs/engineering/SOURCE_TRACE_AUDIT.md).

## Engineering case-study sections (optional)

In **/admin/ → Research and Projects**, projects can include a technical deep dive without changing their original case-study layout:

1. **Architecture context + System layers:** describe a selected high-level architecture (not a measured production topology). Each layer gets EN/中文 name, short explanation and one stage: **Implemented**, **Prototype**, or **Planned**. Only select Implemented when backed by code or actual tested behavior.
2. **Engineering decisions:** add a few explicit trade-offs with EN/中文 titles and rationale. Explain why the approach was chosen and what boundary it respects; avoid generic performance/revenue claims.
3. **Tests and limitations:** a concise, source-backed set of facts. Choose **Tested** only for the exact validated scope; choose **Limited scope** for partial evidence (e.g., single live run, browser-only QA), and **Not yet validated** for claims not measured. Source URLs must be public HTTPS; don't link to a private repo.

These are optional lists; other projects do not show empty technical panels. The page automatically provides a small in-page **Explore technical details / 查看技術細節** link when layers exist. In the schema, research notes still use dedicated research fields; their accepted/preprint status is independent of these product descriptions.

**Verified examples:** PixelFit explains local-first editing, durable IndexedDB writes, isolated beta cloud and server-controlled growth receipts; the displayed captures are still browser QA and not native device screenshots. Trading Radar explains official-data screens, agent/evidence workstream and UI; the live study was a bounded demo, **not** an investment performance benchmark. Editorial evidence ledger: [docs/engineering/CASE_STUDY_EVIDENCE.md](docs/engineering/CASE_STUDY_EVIDENCE.md).

## Authentic media and clear disclosures

The latest phase adds **actual Trading Radar screenshots** and **source-grounded original diagrams** without implying benchmark results or production reliability.

- For each work under **Research and Projects**, set **Cover image**, optional **Cover label** (English and Chinese), and **Cover image context/source** (English and Chinese).
- If the screenshot uses test or mock data, explicitly say so in the label and both captions. **Trading Radar's screenshot is from a running React app + public mock API**; it is not live research data.
- **Gallery** stores extra authentic screenshots, each with bilingual captions. One screenshot may be reused as a cover and a gallery image.
- Research **Verified Figures** may include original diagrams. Label planned experimental designs as *conceptual* / *planned*, not measured findings. Provide a verifiable source for any externally derived diagram.
- If a work has no cover, the homepage can automatically display its **first available real figure/screenshot**. When no media exists, a typographic fallback remains; do not create fake app UI just to fill the space.
- CI runs `scripts/validate_media.py` to ensure all local screenshots/diagrams exist, have valid formats, fit the size budget and are safe to publish. An HTTPS external image cannot be verified by this script, so review those links manually.
- The complete media ledger with source commit SHAs, rights and skipped content is in [docs/media/PROVENANCE.md](docs/media/PROVENANCE.md).

## Project screenshots / demos

For each entry under **Research and Projects**:
1. Add a real project screenshot through **Cover image** (recommended landscape 1200×750).
2. Add up to 2–3 annotated screenshots under **Real screenshots**, with short bilingual captions.
3. Fill **Demo URL** only when a publicly accessible working demo exists.
4. Fill **Public demo video URL** for a public YouTube or video walkthrough.
5. Fill **GitHub URL** only for repositories intentionally made public.
6. Use meaningful statuses: *Research proposal*, *Research in progress*, *Prototype*, *Internal testing*, or *Released*.

If media URLs are empty, the website displays typographic project covers instead of fabricated screenshots or broken buttons.

## Status colors for new projects

Open **Research and Projects** in the CMS, create or edit an entry, and fill in the bilingual status labels. The new **Status color / 狀態顏色** dropdown controls its color and associated status icon:

| CMS stage | Visual | Example |
| --- | --- | --- |
| Exploration | Muted amber | Prototype exploration / 原型探索中 |
| Active development | Muted teal | Active prototype / 持續開發中的原型 |
| Testing | Muted indigo | Internal testing / 內部測試中 |
| Prototype | Muted blue | General prototype |
| Research | Blue | Research in progress |
| Proposal | Violet | Research proposal |
| Released | Green | Released |
| Paused | Gray | On hold |
| Auto (default) | Inferred from EN/ZH labels; neutral fallback when unknown | Future projects |

The status **text remains authoritative**: color is a visual aid, never evidence that a product is released or that research is accepted. New entries with an unrecognized label still display a generic icon and neutral badge.

## Social and professional icons

Every new social link displays an icon. The site first respects a selected **Icon** in the CMS; when set to **Auto** or left empty, it recognizes common platform names or URL domains (GitHub, LinkedIn, X, Instagram, YouTube, Google Scholar, ORCID, Discord, Substack, etc.). Unknown platforms use a generic link icon. No new code is required for supported platforms; unsupported platforms can be added to the mapping later. Missing accounts are never invented.

**Current known public links:** GitHub, LinkedIn, Instagram. To add X, Google Scholar, or ORCID, use the real profile URL only when ready.

## Evidence and public disclosure

- **Research:** When2ask and authority-aware agents are ongoing work, not accepted or peer-reviewed publications.
- **Experience:** ELAN Microelectronics GenAI internship and a 2026 QA/AI support role are summarized at a high level, without private work artifacts or unverified performance claims. Confirm official role titles before formal applications.
- **Certificates:** TOEFL iBT 99 and TOEIC 895 are taken from existing personal CV material; attach proof links only if privacy-safe.
- **Awards:** No unverified scholarship or competition win has been published. Add the award, year, issuer and public evidence before enabling `published`.
- **PixelFit/Tavi/GPTL:** Product status is labelled honestly. Do not publish internal access credentials, private builds, or unapproved screenshots.
- **Photography:** Only explicitly chosen images should be uploaded. Strip EXIF location metadata when appropriate.

## Next assets to supply

- One professional portrait or existing approved photo
- Public demos/screenshots for PixelFit, Tavi and Trading Radar (without test-account data)
- Official CV additions and relevant proof of awards / ICIM 2025 conference record
- Optional X / Google Scholar / ORCID URLs
- A public email address only when you choose to show one


## Featured homepage projects and product case studies

The homepage Projects section shows only published projects with **Featured = true**. All other published projects appear in the **All Projects** archive after deployment. Use the Project section of the CMS to change ordering, Featured, and Public visibility.

**Product case studies:** Every published project entry automatically receives its own static English and Chinese URLs:

- English: https://gule7309.github.io/yuhisang.lo/projects/{slug}/
- Traditional Chinese: https://gule7309.github.io/yuhisang.lo/zh/projects/{slug}/

The CMS now supports optional bilingual fields for My Role, Problem & Motivation, Approach, Progress & Evidence, and Next Steps. If a field is empty, the corresponding page section is not shown. Real uploaded images, screenshots, videos, and repository links appear only when present.

**Product case studies and research notes use separate templates.** The research note template was approved on 2026-10-30 (Clarity + Lil'Log inspiration). It has its own archive and truthful publication status controls.

A project edit is published by GitHub Pages Actions, which regenerates the project archive, the localized pages, and sitemap.xml from the current data. **Draft content must never be added to this public repository if it is confidential.**


## Managing research pages (Clarity + Lil'Log style)

Research notes are separate from Products and **are not automatically publications**.

- **All Research:** https://gule7309.github.io/yuhisang.lo/research/
- **Example research note:** https://gule7309.github.io/yuhisang.lo/research/when2ask/
- **Chinese:** https://gule7309.github.io/yuhisang.lo/zh/research/when2ask/
- All published research records in `content/works.json` with `category=research` receive their own pages when GitHub Pages builds.

In **CMS → Research and Projects**, select **Section: research**. The new bilingual Research fields support Question, Background, Approach, Evaluation Plan, Current Progress, Limitations, Next Steps, Verified Figures and References & Prior Work. Empty sections will be omitted. A compact table of contents is generated from the sections actually present. Uploaded figures must be authentic and have a descriptive alt text and provenance when derived from an external source.

**Publication status is distinct from website visibility.**

| CMS value | Page handling |
| --- | --- |
| Work in progress | Clearly states that it is not a published or peer-reviewed paper; does not display an Own paper button |
| Preprint | Requires an actual URL to your own manuscript; clearly labels it as not peer-reviewed |
| Peer-reviewed publication | Requires both a verified venue and the link to your own paper; displays that venue in the status note |
| Missing or incomplete publication fields | Falls back to a work-in-progress note |

The status/color pill still describes development stage (`Research in progress`, `Proposal`, etc.). The publication field describes scholarly dissemination; they are **not interchangeable**. **References to another author's published work belong in References & Prior Work, not the Own paper field.**

The seeded [When2ask](https://github.com/Gule7309/When2ask) page describes an instrumented SAGE mechanism reconstruction and planned tests. It does not claim measured benchmark improvements or coauthorship of the Suri et al. ACL 2026 paper. Authority-Aware Agents is shown as a proposal with no experiment results claimed.

On every future Pages deployment, `scripts/build_project_pages.py` runs first, then `scripts/build_research_pages.py` creates bilingual research routes and safely extends `sitemap.xml`.



## Research Journey (Phase 31)

English: https://gule7309.github.io/yuhisang.lo/journey/  
中文: https://gule7309.github.io/yuhisang.lo/zh/journey/

This is generated from **published** `content/news.json` and `content/writing.json` records with explicit YYYY-MM dates. An incomplete or hidden record will not appear. Research note links lead back to the actual Writing section; no independent article route is invented. The category filters progressively enhance existing rendered HTML; the complete chronology is readable without JavaScript. The bilingual pages have their own canonical URLs and are included in the generated sitemap.

Do not invent a month for year-only projects, dates for future planned work, or research outcomes that have not been verified. For recorded project versions, use the separate [versioning guide](docs/project-versioning.md).


## Research Hub / Digital Garden (Phase 32)

Public English archive: https://gule7309.github.io/yuhisang.lo/notes/  
中文筆記：https://gule7309.github.io/yuhisang.lo/zh/notes/

The static generator creates one indexable English and Traditional Chinese URL per **published** Writing/Research Note, preserving existing body, summary, date and related public source. A note is explicitly labeled a working note, not a peer-reviewed publication. Canonical, hreflang and breadcrumbs identify navigable URLs; only public notes are added to the sitemap. The previous Research Journey now links directly to each public note's full page.

For hand-curated cross-links, set `related_notes` to the Slugs of **other published** notes in CMS. Hidden/nonexistent/self references are never linked. The archive search works via progressive enhancement; content is readable without JavaScript. Never expose confidential notes in public staging or infer evidence from an unfinished draft.
