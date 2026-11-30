# Portfolio Development Roadmap — Research-first and evidence-led

Status: staged implementation as of 2026-11-30. Phase 30 project version history and SEO metadata are implemented; Phase 31 Research Journey and a basic filterable Interactive Timeline are implemented; Phase 32 indexable Research Hub and a minimal curated Digital Garden are implemented. The standalone bilingual Recruiter Mode is implemented as an evidence-first fast reading route; full Engineering Case Study deep dives remain powered by existing CMS architecture and verification fields. Interactive Research Explainer and Project Demo remain approved roadmap scope, **not yet deployed**. Each phase must independently pass PR CI and Pages checks; keep the existing editorial identity.

## Product goal and visitor jobs

- **Research faculty / PhD committees:** Understand actual research questions, novelty hypothesis, methodology, evidence and unresolved limitations. Find papers when they genuinely exist, otherwise see clearly labeled research-in-progress notes.
- **Engineering recruiters:** Inspect concrete individual contributions, architecture, debugging, evaluation methodology and source demos within 1–2 clicks.
- **Collaborators and curious visitors:** Find a suitable explainer, current work, related notes and contact information without deciphering the CMS.

The homepage is **orientation**, not a feature dashboard. Archives and detail pages provide depth; optional interactive demos must degrade to readable explanations.

## Approved features and proposed implementation phases

| Sequence | Feature | Surface and visitor outcome | Data / truth boundary |
| --- | --- | --- | --- |
| 30 | **Project Evolution / Version History** | Add compact real release milestones under relevant project details; keep canonical detail page focused on current verified scope | Show only editor-entered date, change summary and optional public evidence URL. Do not fabricate old releases or claim repo commits equal product versions |
| 31 | **Engineering Case Study 2.0** | Improve project-specific trade-offs, failure handling, test and evaluation evidence with existing CMS fields | Distinguish implemented, planned and evaluated; no invented metrics |
| 32 | **Research Journey** + **Interactive Timeline** | A quiet, chronological, opt-in narrative of actual research interests, projects and milestones | Stable timeline source; no future event rendered as completed |
| 33 | **Research Hub** + **Digital Garden** | Curated writing/research notes, topic linking and easy discovery | Only published notes; cite links to source studies; no synthetic paper records |
| 34 | **Interactive Research Explainer** | Small static-fallback example of clarify / confirm / execute / abstain in an ambiguous tool-using-agent task | Illustrative decision model, not claimed experimental findings or real-world policy |
| 35 | **Interactive Project Demo** | Visitor explores one actual recorded project flow in a safe sandbox | Mock fixtures clearly labeled; no tokens, private data, unsafe external action |
| 36 | **Recruiter Mode** | Accessible focused reading route to representative work, CV and contact | Reuse verified CV and real project evidence; no fabricated performance or skills |
| Ongoing | SEO / Discoverability | Indexable summaries, accurate canonical/sitemap, optional truthful dates and breadcrumbs | Search engines decide indexing; no keyword stuffing or guaranteed rankings |

Phases can be combined only when they share a content model and do not enlarge the homepage or weaken CI. The proposed 3D feature is explicitly **not authorized** until its placement/interaction are chosen.

## Project version policy

A single **stable canonical** project URL (for example `/projects/pixelfit/`) describes current verified status. Versions are milestones within that page, not automatically a new route or independent search result. Optional CMS fields: `current_version`, `updated_on`, and `version_history[]` with `version`, `date`, bilingual `changes`, and an optional `evidence_url`.

Old versions can link to immutable GitHub tags/releases or other published archival evidence. If there is no real public historical release, the timeline stays hidden. **Do not manufacture v1.0/v2.0 history from Git commits.** Distinguish `previous`, `current` and `planned` in editorial wording; planned work must not be entered as a release.

Do not automatically build an archived site for every milestone. When a version later needs a runnable snapshot, provide a specifically approved, isolated, lightweight demo with a clearly marked historical timestamp; keep secrets and unpublished work out of this public repository.

## SEO and measurement plan

- Stable English + Traditional Chinese static Research/Projects URLs, descriptive unique page titles, canonical and actual language alternates; remain consistent with current project-prefix deployment.
- Keep the existing generated `robots.txt` + `sitemap.xml`. Use `<lastmod>` only for an explicit **substantive content update** in YYYY-MM-DD, never the build/publish timestamp, copyright year or Git commit automatically.
- Add a navigational `BreadcrumbList` with real homepage → archive → detail paths. Never label research proposals `ScholarlyArticle` or `ScholarlyArticle` publication merely to pursue rich results.
- Review real visible copy for names and terminology users actually search (Human-Centered AI, Trustworthy AI, tool-using agents, authorization, clarification, projects); avoid invisible keyword blocks.
- Search Console requires the site's owner to verify the property, submit `https://gule7309.github.io/yuhisang.lo/sitemap.xml`, inspect index coverage, and record impressions/clicks/query data over time. These are **not** verified by source-only CI. If no Search Console connection is available, do not invent traffic or rank improvements.
- Relevant public GitHub READMEs, scholar profiles and resume links should point to the stable canonical site and individual project URLs when accurate.

Google Search Central references:
- https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap
- https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls
- https://developers.google.com/search/docs/appearance/structured-data/breadcrumb
- https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics

## CI release gates

Node/Python static generation + content provenance validation, Chromium keyboard/mobile and axe checks, optional Lighthouse regression, then PR merge and Pages smoke. The CMS continues to save to public `cms-staging` and only reviewed `main` merges deploy. Branch-protection enforcement requires a separate admin action.

## Out of scope until explicitly validated

Automated GitHub-to-CMS product version inference; fabricated retroactive version histories; keyword stuffing; claiming indexed/ranked status without Search Console; public interactive demos that act on private data; unapproved 3D layouts; a redesign of the existing minimal academic identity.
