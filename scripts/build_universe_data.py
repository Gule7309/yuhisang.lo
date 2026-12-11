#!/usr/bin/env python3
"""Export published CMS content to the second, spatial reading mode."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SLUG = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
FIELDS = ("title", "summary", "status", "research_question", "research_progress",
          "research_approach", "research_limitations", "research_next_steps",
          "challenge", "approach", "outcome", "next_steps", "body", "about", "headline")


def build(profile, works, notes, config):
    appearances = {a["slug"]: a for a in config.get("appearance", [])}
    for item in appearances.values():
        if not SLUG.fullmatch(str(item.get("slug", ""))):
            raise ValueError("Invalid appearance slug")
        if "accent" in item and not re.fullmatch(r"#[0-9a-fA-F]{6}", item["accent"]):
            raise ValueError("Expected a six-digit accent color")
        if "seed" in item and (not isinstance(item["seed"], int) or item["seed"] < 0):
            raise ValueError("Expected a nonnegative landscape seed")
    planets = [{
        "slug": "home", "kind": "home", "title_en": "Gule's little universe",
        "title_zh": "Gule 的思想宇宙", "summary_en": profile.get("headline_en", ""),
        "summary_zh": profile.get("headline_zh", ""),
        "body_en": profile.get("about_en", ""), "body_zh": profile.get("about_zh", ""),
        "status_en": "Research · engineering · ideas", "status_zh": "研究・工程・構想",
        "url_en": "../#about", "url_zh": "../#about",
        "accent": "#e3bd83", "seed": 3, "tags": profile.get("interests", []),
        "content_units": 1 + len(profile.get("interests", []))
    }]
    sources = [(w, w.get("category"), w.get("slug")) for w in works if w.get("published") is True]
    sources += [(n, "idea", "idea-" + n["slug"]) for n in notes
                if n.get("published") is True and SLUG.fullmatch(str(n.get("slug", "")))]
    seen = {"home"}
    for source, kind, slug in sources:
        if kind not in ("research", "project", "idea") or not SLUG.fullmatch(str(slug)) or slug in seen:
            raise ValueError("Invalid or duplicate universe destination: " + str(slug))
        seen.add(slug)
        route = {"research": "research", "project": "projects", "idea": "notes"}[kind]
        record = {key + "_" + lang: source[key + "_" + lang]
                  for key in FIELDS for lang in ("en", "zh") if key + "_" + lang in source}
        record.update({
            "slug": slug, "kind": kind, "tags": source.get("tags", []),
            "url_en": "../" + route + "/" + source["slug"] + "/",
            "url_zh": "../zh/" + route + "/" + source["slug"] + "/",
            "seed": sum(ord(c) * (i + 1) for i, c in enumerate(slug)) % 65536,
            "accent": {"research": "#9bb9ed", "project": "#98ba9a", "idea": "#d2b5db"}[kind],
            "github": source.get("github", ""),
            "demo": source.get("demo", ""), "video_link": source.get("video_link", ""),
            "image": source.get("image", ""), "gallery": source.get("gallery", []),
            "versions": source.get("version_history", []),
            "content_units": max(1, sum(bool(source.get(key + "_en")) for key in FIELDS
                                       if key not in ("title", "status")))
        })
        record.update({k: v for k, v in appearances.get(slug, {}).items() if k in ("accent", "seed")})
        record.setdefault("status_en", "Working note")
        record.setdefault("status_zh", "工作筆記")
        planets.append(record)
    relations = []
    edges = set()
    for edge in config.get("relations", []):
        a, b = edge.get("from"), edge.get("to")
        # Unpublished content never leaks via a relationship.
        if a not in seen or b not in seen:
            continue
        key = tuple(sorted([a, b]))
        if a == b or key in edges or not edge.get("reason_en") or not edge.get("reason_zh"):
            raise ValueError("Invalid, duplicate or unexplained universe relation")
        edges.add(key)
        relations.append({k: edge[k] for k in ("from", "to", "reason_en", "reason_zh")})
    endpoint = config.get("metrics_endpoint", "").strip()
    if endpoint and not endpoint.startswith("https://"):
        raise ValueError("Shared metrics must use HTTPS")
    if config.get("default_planet", "home") not in seen:
        raise ValueError("Starting world must be published")
    return {"schema_version": 1, "default_planet": config.get("default_planet", "home"),
            "metrics_endpoint": endpoint, "planets": planets, "relations": relations}


def main():
    read = lambda name: json.loads((ROOT / "content" / (name + ".json")).read_text())
    result = build(read("profile"), read("works"), read("writing"), read("universe"))
    (ROOT / "content/universe-data.json").write_text(
        json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print("Exported", len(result["planets"]), "published worlds and", len(result["relations"]), "curated relations")


if __name__ == "__main__":
    main()
