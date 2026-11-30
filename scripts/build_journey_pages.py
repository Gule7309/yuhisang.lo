#!/usr/bin/env python3
"""Accessible, progressive-enhancement public research journey from dated CMS records.

No fake historical releases, inferred month for year-only records, or extra data store.
"""
from __future__ import annotations

import json
import re
from pathlib import Path

import build_project_pages as base
import build_research_pages as research

ROOT = Path(__file__).resolve().parents[1]
DATE = re.compile(r"^\d{4}-(0[1-9]|1[0-2])$")

LABELS = {
    "en": {
        "title": "Research Journey",
        "eyebrow": "Public milestones & developing ideas",
        "intro": "A dated trail of published research notes and public milestones. These entries show questions and progress, not a claim that planned experiments are completed.",
        "all": "All", "notes": "Research notes", "milestones": "Milestones",
        "back": "Back to Research", "empty": "No events in this category.",
        "read": "Explore related note", "result": "entries",
    },
    "zh": {
        "title": "研究歷程",
        "eyebrow": "公開里程碑與持續探索",
        "intro": "依實際日期整理已公開的研究筆記與歷程事件。呈現的是研究問題與進展，不代表規劃中的實驗都已完成。",
        "all": "全部", "notes": "研究筆記", "milestones": "里程碑",
        "back": "返回研究列表", "empty": "目前沒有符合類別的紀錄。",
        "read": "查看相關筆記", "result": "筆紀錄",
    },
}


def journey_path(lang: str) -> str:
    return f'{base.PREFIX}/{"zh/" if lang == "zh" else ""}journey/'


def dated_events(news: list[dict], writing: list[dict]) -> list[dict]:
    """Sort public month-level records; do not guess dates for projects with only a year."""
    events = []
    for index, record in enumerate(news):
        if not isinstance(record, dict) or record.get("published") is not True:
            continue
        date = str(record.get("date") or "").strip()
        if not DATE.fullmatch(date) or not str(record.get("title_en") or "").strip():
            continue
        events.append({"date": date, "type": "milestones", "record": record,
                       "index": index, "key": "news"})
    for index, record in enumerate(writing):
        if not isinstance(record, dict) or record.get("published") is not True:
            continue
        date = str(record.get("date") or "").strip()
        if not DATE.fullmatch(date) or not str(record.get("title_en") or "").strip():
            continue
        events.append({"date": date, "type": "notes", "record": record,
                       "index": index, "key": "writing"})
    return sorted(events, key=lambda x: (x["date"], x["key"], -x["index"]), reverse=True)


def journey_page(events: list[dict], profile: dict, lang: str) -> str:
    labels = LABELS[lang]
    counts = {"all": len(events), "notes": sum(x["type"] == "notes" for x in events),
              "milestones": sum(x["type"] == "milestones" for x in events)}
    cards = []
    for event in events:
        record = event["record"]
        heading = base.localized(record, "title", lang)
        abstract = (base.localized(record, "summary", lang)
                    if event["type"] == "notes" else "")
        slug = str(record.get("slug") or "")
        if event["type"] == "notes" and base.SLUG_RE.fullmatch(slug):
            href = f'{base.PREFIX}/{"zh/" if lang == "zh" else ""}notes/{slug}/'
        else:
            href = base.PREFIX + "/#news"
        tag = labels[event["type"]]
        cards.append(
            f'<li class="journey-entry" data-journey-item data-journey-type="{event["type"]}">'
            f'<div class="journey-entry-head">'
            f'<time datetime="{base.escape(event["date"])}">{base.escape(event["date"])}</time>'
            f'<span class="journey-type">{base.escape(tag)}</span></div>'
            f'<h2>{base.escape(heading)}</h2>'
            + (f'<p>{base.escape(abstract)}</p>' if abstract else "")
            + (f'<a href="{base.escape(href)}">{base.escape(labels["read"])}</a>'
               if event["type"] == "notes" else "")
            + '</li>')
    choices = [(key, labels[key]) for key in ("all", "notes", "milestones")]
    buttons = "".join(
        f'<button type="button" data-journey-filter="{key}" '
        f'aria-pressed="{"true" if key == "all" else "false"}">'
        f'{base.escape(label)} <span aria-hidden="true">{counts[key]}</span></button>'
        for key, label in choices
    )
    en, zh = journey_path("en"), journey_path("zh")
    canonical = "https://gule7309.github.io" + journey_path(lang)
    header = base.head(labels["title"], labels["intro"], canonical, en, zh,
                       page_type="website")
    header += f'<link rel="stylesheet" href="{base.PREFIX}/journey.css">'
    main = (
        f'<a class="case-back" href="{base.escape(research.archive_path(lang))}">'
        f'{base.icon("bi-arrow-left")} {base.escape(labels["back"])}</a>'
        f'<p class="eyebrow">{base.escape(labels["eyebrow"])}</p>'
        f'<h1 class="case-title">{base.escape(labels["title"])}</h1>'
        f'<p class="case-lead">{base.escape(labels["intro"])}</p>'
        f'<div class="journey-filters" role="group" aria-label="{base.escape(labels["title"])}"'
        f' data-journey-controls hidden>{buttons}</div>'
        f'<p class="journey-count" role="status" aria-live="polite"'
        f' data-journey-count data-label="{base.escape(labels["result"])}">'
        f'{len(events)} {base.escape(labels["result"])}</p>'
        f'<p class="journey-empty" data-journey-empty hidden>{base.escape(labels["empty"])}</p>'
        f'<ol class="journey-list">{"".join(cards)}</ol>'
    )
    page = base.shell(profile, lang, header, main, en, zh, active="research",
                      main_class="project-content journey-content")
    return page.replace('</body>',
                        f'<script defer src="{base.PREFIX}/journey.js"></script></body>')


def build() -> int:
    profile = json.loads((ROOT / "content/profile.json").read_text(encoding="utf-8"))
    news = json.loads((ROOT / "content/news.json").read_text(encoding="utf-8"))
    writing = json.loads((ROOT / "content/writing.json").read_text(encoding="utf-8"))
    events = dated_events(news, writing)
    for lang in LABELS:
        output = ROOT / ("zh/journey/index.html" if lang == "zh" else "journey/index.html")
        output.parent.mkdir(parents=True, exist_ok=True)
        output.write_text(journey_page(events, profile, lang), encoding="utf-8")
    research.merge_sitemap([("https://gule7309.github.io" + journey_path(lang), "")
                             for lang in LABELS])
    print(f"Built Research Journey for {len(events)} public dated events × 2 languages.")
    return len(events)

if __name__ == "__main__":
    build()
