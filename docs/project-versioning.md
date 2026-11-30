# Updating a Project — Published Version History

1. Open the existing [Portfolio CMS](https://gule7309.github.io/yuhisang.lo/admin/) and edit a `project` entry. The canonical project detail URL stays unchanged when the project evolves.
2. Update the **current project case study** with the newest verified architecture, decisions and progress. Explicitly distinguish ideas, working prototypes, measured outcomes and limitations.
3. Optionally fill `current_version` with a real public milestone label. Under `version_history`, add each verified milestone's version identifier, *actual* date (`YYYY-MM-DD`), brief English/Chinese changes, and (if available) a public immutable GitHub Release/tag/source link. This does not publish the old code or an old website.
4. If the public page has a **substantive content change**, update `updated_on` with the real date of that change. Do not change the date for styling, deployments or republishing without a meaningful content change. Sitemap `lastmod` derives from this field; it stays absent when unset.
5. Review the staging diff, verify bilingual text and source permissions, create the content-only PR and explicitly merge when ready. Old records should be visible only if honestly entered. This public CMS staging branch is **not private storage**.

The version timeline intentionally hides if data is missing or invalid. The project has one primary search URL, so existing backlinks and understanding stay centered on the latest case study. Historical versions may be accessed through public evidence links. An archive of runnable historical builds is a distinct, optional future feature.

SEO follow-through: submit the site sitemap in [Google Search Console](https://search.google.com/search-console) after verifying ownership, inspect real indexed pages and search queries, and improve useful copy based on observed data. Site metadata cannot guarantee ranking or indexing.
