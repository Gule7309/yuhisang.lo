#!/usr/bin/env python3
"""Generate bilingual, source-backed research notes and a small digital garden.

Notes are explicitly non-peer-reviewed writing, not fake scholarly publications.
"""
from __future__ import annotations

import json
import re
from pathlib import Path

import build_project_pages as base
import build_research_pages as research

ROOT = Path(__file__).resolve().parents[1]
SLUG = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
MONTH = re.compile(r"^\d{4}-(0[1-9]|1[0-2])$")

LABELS = {
    "en": {
        "title": "Research Notes", "eyebrow": "Digital garden / evolving ideas",
        "intro": "Public working notes on questions, design decisions and ideas in progress. These are not peer-reviewed papers or verified experimental findings.",
        "back": "All notes", "read": "Read note", "empty": "No published notes yet.",
        "search": "Search notes", "clear": "Clear search", "result": "notes",
        "related": "Related notes", "source": "Related public resource",
        "disclosure": "Working note · evolving ideas, not a peer-reviewed publication.",
        "journey": "Explore research journey",
    },
    "zh": {
        "title": "研究筆記", "eyebrow": "Digital Garden／持續發展的想法",
        "intro": "整理已公開的研究問題、設計決策與持續思考；這些筆記不是同儕審查論文，也不代表已有實驗結論。",
        "back": "所有筆記", "read": "閱讀筆記", "empty": "目前尚無公開筆記。",
        "search": "搜尋研究筆記", "clear": "清除搜尋", "result": "篇筆記",
        "related": "相關筆記", "source": "相關公開資源",
        "disclosure": "研究中的筆記：不是同儕審查論文，也不是已驗證的實驗成果。",
        "journey": "探索研究歷程",
    },
}


def note_path(slug: str, lang: str) -> str:
    return f'{base.PREFIX}/{"zh/" if lang == "zh" else ""}notes/{slug}/'


def index_path(lang: str) -> str:
    return f'{base.PREFIX}/{"zh/" if lang == "zh" else ""}notes/'


def public_notes(records: list[dict]) -> list[dict]:
    result, seen = [], set()
    for item in records:
        if not isinstance(item, dict) or item.get("published") is not True:
            continue
        slug = str(item.get("slug") or "")
        if not SLUG.fullmatch(slug) or slug in seen:
            raise ValueError("Public note slugs must be unique and URL-safe")
        seen.add(slug)
        result.append(item)
    return sorted(result, key=lambda x: (str(x.get("date") or ""), -int(x.get("order") or 50)),
                  reverse=True)


def link_notes(item: dict, published: dict[str, dict], lang: str) -> str:
    """Only editor-curated, published related-note slugs become internal links."""
    result, used = [], set()
    for slug in (item.get("related_notes") or []):
        if not isinstance(slug, str) or slug in used or slug == item["slug"] or slug not in published:
            continue
        used.add(slug)
        link = note_path(slug, lang)
        title = base.localized(published[slug], "title", lang)
        result.append(f'<li><a href="{base.escape(link)}">{base.escape(title)}</a></li>')
    if not result:
        return ""
    return (f'<section class="notes-related"><h2>{base.escape(LABELS[lang]["related"])}</h2>'
            f'<ul>{"".join(result)}</ul></section>')


def note_detail(item: dict, published: dict[str, dict], profile: dict, lang: str) -> str:
    l = LABELS[lang]
    title = base.localized(item, "title", lang)
    summary = base.localized(item, "summary", lang)
    body = base.localized(item, "body", lang)
    slug = item["slug"]
    canonical = "https://gule7309.github.io" + note_path(slug, lang)
    head = base.head(title, summary, canonical, note_path(slug,"en"), note_path(slug,"zh"),
                     page_type="article")
    head += f'<link rel="stylesheet" href="{base.PREFIX}/notes.css">'
    head += base.breadcrumb_schema([
        ("Home" if lang=="en" else "首頁",base.SITE+"/"),
        (l["title"],"https://gule7309.github.io"+index_path(lang)),
        (title,canonical),
    ])
    when=str(item.get("date") or "")
    date_html=(f'<time datetime="{base.escape(when)}">{base.escape(when)}</time>'
               if MONTH.fullmatch(when) else "")
    source=base.safe_href(item.get("related_url"))
    extra=(f'<a href="{base.escape(source)}" target="_blank" rel="noopener noreferrer">'
           f'{base.escape(l["source"])} {base.icon("bi-box-arrow-up-right")}</a>') if source else ""
    main=(
        f'<a class="case-back" href="{base.escape(index_path(lang))}">{base.icon("bi-arrow-left")} {base.escape(l["back"])}</a>'
        f'<p class="eyebrow">{base.escape(l["eyebrow"])}</p>'
        f'<h1 class="case-title">{base.escape(title)}</h1>'
        f'<div class="notes-date">{date_html}</div>'
        f'<p class="case-lead">{base.escape(summary)}</p>'
        f'<p class="notes-disclosure" role="note">{base.escape(l["disclosure"])}</p>'
        f'<article class="notes-body">{base.paragraphs(body)}</article>'
        f'<div class="notes-external">{extra}</div>'
        + base.universe_link("idea-" + slug,lang)
        + link_notes(item,published,lang)
    )
    return base.shell(profile,lang,head,main,note_path(slug,"en"),note_path(slug,"zh"),
                      active="research",main_class="project-content notes-content")


def note_index(items: list[dict], profile: dict, lang: str) -> str:
    l=LABELS[lang]
    canonical="https://gule7309.github.io"+index_path(lang)
    head=base.head(l["title"],l["intro"],canonical,index_path("en"),index_path("zh"),
                   page_type="website")
    head+=f'<link rel="stylesheet" href="{base.PREFIX}/notes.css">'
    cards=[]
    for item in items:
        title=base.localized(item,"title",lang)
        summary=base.localized(item,"summary",lang)
        href=note_path(item["slug"],lang)
        when=str(item.get("date") or "")
        date=(f'<time datetime="{base.escape(when)}">{base.escape(when)}</time>'
              if MONTH.fullmatch(when) else "")
        search=base.escape(" ".join([title,summary,str(item.get("type") or "")]))
        cards.append(
            f'<article class="notes-card" data-archive-item data-archive-search="{search}">'
            f'<p class="notes-card-meta">{date} {base.escape(str(item.get("type") or "Research Note"))}</p>'
            f'<h2><a href="{base.escape(href)}">{base.escape(title)}</a></h2>'
            f'<p>{base.escape(summary)}</p>'
            f'<a class="notes-read" href="{base.escape(href)}">{base.escape(l["read"])}</a></article>'
        )
    search=(
        f'<div class="archive-search" data-archive-search-controls hidden>'
        f'<label for="archive-search-input">{base.escape(l["search"])}</label>'
        f'<div class="archive-search-row"><input id="archive-search-input" data-archive-search '
        f'type="search" maxlength="160" autocomplete="off" placeholder="{base.escape(l["search"])}">'
        f'<button data-archive-clear hidden type="button">{base.escape(l["clear"])}</button>'
        f'</div></div>'
    ) if items else ""
    main=(
        f'<a class="case-back" href="{base.escape(research.archive_path(lang))}">'
        f'{base.icon("bi-arrow-left")} {base.escape("Research" if lang=="en" else "研究")}</a>'
        f'<p class="eyebrow">{base.escape(l["eyebrow"])}</p>'
        f'<h1 class="case-title">{base.escape(l["title"])}</h1>'
        f'<p class="case-lead">{base.escape(l["intro"])}</p>'
        f'<p class="notes-journey"><a href="{base.PREFIX}/{"zh/" if lang=="zh" else ""}journey/">'
        f'{base.escape(l["journey"])} {base.icon("bi-arrow-up-right")}</a></p>'
        + search
        + (f'<p class="archive-result-count" data-archive-result-count role="status" '
           f'aria-live="polite" data-all-label="{base.escape(l["result"])}">'
           f'{len(items)} {base.escape(l["result"])}</p>' if items else "")
        + (f'<p class="archive-filter-empty" hidden role="status">{base.escape(l["empty"])}</p>'
           if items else "")
        + ("".join(cards) if items else f'<p>{base.escape(l["empty"])}</p>')
    )
    page=base.shell(profile,lang,head,main,index_path("en"),index_path("zh"),
                    active="research",main_class="project-content notes-content")
    return page.replace('</body>',f'<script defer src="{base.PREFIX}/archive-search.js"></script></body>')


def build() -> int:
    profile=json.loads((ROOT/"content/profile.json").read_text(encoding="utf-8"))
    records=json.loads((ROOT/"content/writing.json").read_text(encoding="utf-8"))
    published=public_notes(records)
    lookup={x["slug"]:x for x in published}
    locs=[]
    for lang in LABELS:
        prefix="zh/" if lang=="zh" else ""
        archive=ROOT/(prefix+"notes/index.html")
        archive.parent.mkdir(parents=True,exist_ok=True)
        archive.write_text(note_index(published,profile,lang),encoding="utf-8")
        locs.append(("https://gule7309.github.io"+index_path(lang),""))
        for item in published:
            path=ROOT/(prefix+"notes/"+item["slug"]+"/index.html")
            path.parent.mkdir(parents=True,exist_ok=True)
            path.write_text(note_detail(item,lookup,profile,lang),encoding="utf-8")
            locs.append(("https://gule7309.github.io"+note_path(item["slug"],lang),""))
    research.merge_sitemap(locs)
    print(f"Built {len(published)} published notes × {len(LABELS)} languages.")
    return len(published)

if __name__=="__main__":
    build()
