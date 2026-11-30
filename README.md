# Gule Luo — Research & Engineering Portfolio

A bilingual, academic-minimalist personal website for Yu-Hsiang (Gule) Luo, with a Git-based content-management interface.

**Website:** https://gule7309.github.io/yuhisang.lo/  
**CMS editor (saves to public staging):** https://gule7309.github.io/yuhisang.lo/admin/  
**Publishing guide:** https://gule7309.github.io/yuhisang.lo/admin/publish.html  
**Content Review Center:** https://gule7309.github.io/yuhisang.lo/admin/review.html  
**Detailed editing guide:** [CONTENT_GUIDE.md](CONTENT_GUIDE.md)

## Features

- English / Traditional Chinese, responsive academic researcher layout
- Accessible mobile **Sections / 選單** navigation, keyboard Escape/focus support and localized language-button states
- Lightweight homepage previews automatically derived from full CMS works data on each GitHub Pages build (never edited separately)
- About, Research, Projects, Experience, Education and News
- Writing & Research Notes (expandable bilingual essays)
- Awards & Credentials with optional evidence links
- Personal introduction and optional photography gallery
- Recognizable icons for GitHub, LinkedIn, Instagram, X, Google Scholar, ORCID, Email, and more
- Multiple real screenshots, demo/video links, technical tags and publication status per project
- Public English CV PDF auto-generated from editorial content via GitHub Actions

- Bilingual research notes with a Clarity + Lil'Log-inspired layout, collapsible TOC, truthful publication state, authentic figures and references
- Static research routes: `/research/`, `/research/when2ask/`, and corresponding `/zh/research/` pages
- Static product case studies: `/projects/`, `/projects/pixelfit/`, and corresponding `/zh/projects/` pages
- Optional evidence-led technical case-study sections: architecture layers, engineering trade-offs, scoped test results and known limitations, all bilingual and CMS-managed
- Immutable public source-code proof snippets on selected product and research details, linked to exact GitHub commit and line range; missing or unsafe links are suppressed
- Research and products are generated from CMS JSON by two Python scripts on deployment, with sitemap and canonical/hreflang tags

## Editing the website

Open **/admin/** and sign in using a GitHub fine-grained personal access token restricted to **Gule7309/yuhisang.lo** with **Contents: Read and write**. Do not share the token. The Sveltia CMS editor saves to the public `cms-staging` branch. To publish, review a content-only pull request from `cms-staging` into `main`; a merge into `main` triggers GitHub Pages. The staging branch is not a private workspace.

| Content | Source |
| --- | --- |
| Profile / Education / Experience / Social icons / CV | `content/profile.json` |
| Research / Projects / Screenshot galleries | `content/works.json` |
| News | `content/news.json` |
| Writing / Research Notes | `content/writing.json` |
| Awards / Certifications | `content/achievements.json` |
| Photography / Personal | `content/personal.json` |

The `published` boolean controls visibility on the *website only*. The repository itself is **public**; hidden entries are still publicly accessible as JSON and Git history. Do not add private drafts, confidential work, private credentials or unapproved screenshots.

## Curriculum Vitae

The GitHub Pages workflow runs `scripts/generate_cv.py`, producing an English CV at `assets/generated-cv/Yu-Hsiang_Luo_CV.pdf` from the publicly editable JSON data. The PDF is regenerated on every deployment. The generator intentionally omits personal phone number, street address and unverified paper/award claims.

To use a custom-designed CV instead, upload the PDF in CMS under **Profile and Links → Public CV PDF**. The PDF will be stored in `assets/cv/`; saving updates `profile.cv_url` so the website uses the custom file.

## Deployment

GitHub Actions runs `.github/workflows/pages.yml` when `main` changes and publishes GitHub Pages. It installs ReportLab, generates the public CV, runs product/research page generators in order, and uploads the static website directory. GitHub Pages must be enabled with **Source: GitHub Actions**.

## Accuracy

Research-in-progress entries are not presented as peer-reviewed publications. The When2ask research note is an independent mechanism reconstruction, and the Suri et al. ACL 2026 paper is cited solely as prior work by other authors. Product prototypes and internal testing builds are not claimed to be released. Awards require verifiable details before they are published. External professional links are only added when the owner supplies a real account URL.

## Architecture

Plain static HTML/CSS/JavaScript and JSON; no application database, deployment API keys or server needed. Sveltia CMS is a separate static admin interface backed by GitHub. Bootstrap Icons supply accessible, recognizable social icon graphics; link labels remain readable without the icon CDN.


### Research-first feature roadmap and project evolution

- [Approved portfolio development roadmap](docs/portfolio-development-roadmap.md): Research Journey, Research Hub, Research Explainer, engineering case studies, demos, Recruiter Mode, Timeline and Digital Garden, with staged QA gates.
- [Project versioning author guide](docs/project-versioning.md): optional documented milestones, bilingual changes, immutable release references and significant content-update dates.
- Published Projects retain stable canonical detail URLs; archived release milestones are listed only when supported by editor-entered public evidence. No historical versions are inferred automatically.
- Sitemap `lastmod` is emitted only when a valid, explicitly maintained significant content date exists. To measure actual search discovery, verify the domain/path property and submit the generated sitemap in Google Search Console.

**Research Journey / 研究歷程:** [English](https://gule7309.github.io/yuhisang.lo/journey/) · [繁體中文](https://gule7309.github.io/yuhisang.lo/zh/journey/). A dated, filterable history generated only from published news and research notes; it never invents months for year-only entries.

**Research Hub / Digital Garden:** [English notes](https://gule7309.github.io/yuhisang.lo/notes/) · [中文研究筆記](https://gule7309.github.io/yuhisang.lo/zh/notes/). Published notes now have bilingual, canonical, independently linkable static pages with optional hand-curated related-note links.

## Idea Universe — a second exploration mode

`/universe/` presents the same published research, projects and working notes as explorable miniature planets, with guided spaceship arrival, landing, disembarking, spherical walking, interactive research illustrations and curated connections. The homepage uses a static preview, and detail pages link directly to their world. All existing text routes remain available without playing or loading the 3D engine.

See [development and content guide](docs/universe/README.md), [approved visual brief](docs/ui/universe-reference-brief.md), and [QA evidence](docs/ui/universe-qa-report.md). Shared visitor growth is optional and disabled until its persistent service is deployed; no visitor counts are fabricated.
