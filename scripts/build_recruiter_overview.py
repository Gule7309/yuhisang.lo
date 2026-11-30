#!/usr/bin/env python3
"""Bilingual recruiter-facing evidence index from existing published CMS content.

No inferred skills, outcomes, ownership, employment or fabricated metrics.
"""
from __future__ import annotations

import json
from pathlib import Path
import build_project_pages as base
import build_research_pages as research

ROOT=Path(__file__).resolve().parents[1]

LABELS={
 "en":{
  "title":"Engineering & Research at a Glance",
  "intro":"A concise route into selected public case studies, implementation decisions, and openly stated evidence limits. Each detail links to the underlying project or research note.",
  "eyebrow":"Quick reading guide","projects":"Engineering case studies",
  "research":"Research directions","role":"My role","decision":"Engineering decision",
  "evidence":"Evidence status","open":"Read full case study","read":"Explore research",
  "cv":"View curriculum vitae","github":"Public GitHub profile",
  "all":"All projects","disclaimer":"Claims here are taken from published case studies. A prototype, proposed evaluation, or limited test does not imply production readiness or peer-reviewed results.",
  "none":"No published engineering case studies with contribution evidence are available.",
  "research_note":"Research notes describe current questions and plans, not accepted papers.",
 },
 "zh":{
  "title":"工程與研究快速導覽",
  "intro":"快速了解公開專案中的個人貢獻、工程決策與驗證範圍；每張摘要卡都連結至原始專案或研究詳情。",
  "eyebrow":"快速閱讀指南","projects":"工程案例",
  "research":"研究方向","role":"我的角色","decision":"工程決策",
  "evidence":"驗證狀態","open":"閱讀完整案例","read":"探索研究內容",
  "cv":"查看履歷","github":"公開 GitHub",
  "all":"所有專案","disclaimer":"本頁只摘錄已公開案例中的敘述。原型、預計進行的評估或有限測試，不代表已達到產品正式上線或論文審查成果。",
  "none":"目前沒有具備個人貢獻資料的公開工程案例。",
  "research_note":"研究筆記記錄問題與規劃，不代表已被接受的論文。",
 }
}

def quick_path(lang:str)->str:
    return f'{base.PREFIX}/{"zh/" if lang=="zh" else ""}overview/'

def first_decision(item:dict,lang:str)->str:
    for row in base.technical_rows(item,"engineering_decisions"):
        name=base.localized(row,"title",lang).strip()
        rationale=base.localized(row,"rationale",lang).strip()
        if name and rationale:
            return f'{name}: {rationale}'
    return ""

def evidence_label(item:dict,lang:str)->str:
    """Report only literal verified or limited evidence; never promote pending to tested."""
    for row in base.technical_rows(item,"verification_evidence"):
        title=base.localized(row,"title",lang).strip()
        detail=base.localized(row,"detail",lang).strip()
        status=str(row.get("status") or "pending").lower()
        if title and detail and status in {"verified","limited","pending"}:
            return f'{base.LABELS[lang]["evidence_"+status]}: {title}'
    return ""

def featured_projects(works:list[dict])->list[dict]:
    items=[x for x in works if isinstance(x,dict) and x.get("published") is True
           and x.get("category")=="project" and base.SLUG_RE.fullmatch(str(x.get("slug") or ""))
           and (str(x.get("role_en") or "").strip()
                or base.technical_rows(x,"engineering_decisions")
                or base.technical_rows(x,"verification_evidence"))]
    # Editorial order from existing public CMS; no externally meaningful rank or score.
    return sorted(items,key=lambda x:(x.get("order",50),x["slug"]))[:4]

def research_items(works:list[dict])->list[dict]:
    items=[x for x in works if isinstance(x,dict) and x.get("published") is True
           and x.get("category")=="research" and base.SLUG_RE.fullmatch(str(x.get("slug") or ""))]
    return sorted(items,key=lambda x:(x.get("order",50),x["slug"]))[:3]

def overview(works:list[dict],profile:dict,lang:str)->str:
    label=LABELS[lang]
    project_markup=[]
    for item in featured_projects(works):
        title=base.localized(item,"title",lang)
        role=base.localized(item,"role",lang).strip()
        decision=first_decision(item,lang)
        evidence=evidence_label(item,lang)
        link=base.paths(item["slug"])[lang]
        details="".join(
            f'<div class="overview-fact"><dt>{base.escape(k)}</dt><dd>{base.escape(v)}</dd></div>'
            for k,v in [(label["role"],role),(label["decision"],decision),(label["evidence"],evidence)]
            if v)
        project_markup.append(
            f'<article class="overview-case"><h3><a href="{base.escape(link)}">'
            f'{base.escape(title)}</a></h3><p>{base.escape(base.localized(item,"summary",lang))}</p>'
            + (f'<dl>{details}</dl>' if details else "")
            + f'<a class="overview-read" href="{base.escape(link)}">{base.escape(label["open"])} '
            f'{base.icon("bi-arrow-up-right")}</a></article>')
    project_html="".join(project_markup) if project_markup else f'<p>{base.escape(label["none"])}</p>'
    research_markup=[]
    for item in research_items(works):
        title=base.localized(item,"title",lang)
        link=research.research_path(item["slug"],lang)
        research_markup.append(
            f'<li><a href="{base.escape(link)}">{base.escape(title)}</a>'
            f'<p>{base.escape(base.localized(item,"summary",lang))}</p></li>')
    research_html=(
        f'<section class="case-section overview-research" id="research-directions">'
        f'<h2>{base.escape(label["research"])}</h2>'
        f'<p class="overview-disclaimer">{base.escape(label["research_note"])}</p>'
        f'<ul>{"".join(research_markup)}</ul></section>'
        if research_markup else "")
    cv=base.safe_href(profile.get("cv_url"))
    git=next((base.safe_href(item.get("url"))
              for item in (profile.get("socials") or [])
              if str(item.get("label") or "").lower()=="github"),"")
    links="".join(
        f'<a class="case-link" href="{base.escape(url)}" target="_blank" rel="noopener noreferrer">'
        f'{base.escape(text)} {base.icon("bi-arrow-up-right")}</a>'
        for url,text in [(cv,label["cv"]),(git,label["github"])] if url)
    en,zh=quick_path("en"),quick_path("zh")
    canonical="https://gule7309.github.io"+quick_path(lang)
    head=base.head(label["title"],label["intro"],canonical,en,zh,page_type="website")
    head+=f'<link rel="stylesheet" href="{base.PREFIX}/overview.css">'
    main=(
        f'<a class="case-back" href="{base.escape(base.index_path(lang))}">'
        f'{base.icon("bi-arrow-left")} {base.escape(label["all"])}</a>'
        f'<p class="eyebrow">{base.escape(label["eyebrow"])}</p>'
        f'<h1 class="case-title">{base.escape(label["title"])}</h1>'
        f'<p class="case-lead">{base.escape(label["intro"])}</p>'
        f'<div class="case-actions">{links}</div>'
        f'<p class="overview-disclaimer" role="note">{base.escape(label["disclaimer"])}</p>'
        f'<section class="case-section" id="engineering-cases">'
        f'<h2>{base.escape(label["projects"])}</h2>'
        f'<div class="overview-grid">{project_html}</div></section>'
        +research_html)
    return base.shell(profile,lang,head,main,en,zh,active="projects",
                      main_class="project-content overview-content")

def build()->int:
    profile=json.loads((ROOT/"content/profile.json").read_text(encoding="utf-8"))
    works=json.loads((ROOT/"content/works.json").read_text(encoding="utf-8"))
    for lang in LABELS:
        dest=ROOT/("zh/overview/index.html" if lang=="zh" else "overview/index.html")
        dest.parent.mkdir(parents=True,exist_ok=True)
        dest.write_text(overview(works,profile,lang),encoding="utf-8")
    research.merge_sitemap([("https://gule7309.github.io"+quick_path(lang),"") for lang in LABELS])
    print("Generated bilingual recruiter overview from published project and research CMS data")
    return 2

if __name__=="__main__":
    build()
