"""Optional public distribution links; beta access and store releases stay distinct."""
import html
import re
from urllib.parse import urlsplit, parse_qs

FIELDS = {
    "test_group_url": ("Join testing group", "加入測試群組", "bi-people"),
    "android_beta_url": ("Join Android beta", "加入 Android 測試", "bi-android2"),
    "ios_beta_url": ("Join iOS beta (TestFlight)", "加入 iOS 測試（TestFlight）", "bi-apple"),
    "play_store_url": ("Get on Google Play", "前往 Google Play 下載", "bi-google-play"),
    "app_store_url": ("Download on the App Store", "前往 App Store 下載", "bi-apple"),
}

def public_url(field, raw):
    if field not in FIELDS or not isinstance(raw, str):
        return ""
    url = raw.strip()
    if not url or any(c.isspace() or ord(c) < 32 or ord(c) == 127 or c == "\\" for c in url):
        return ""
    try:
        p = urlsplit(url)
        if p.scheme != "https" or not p.hostname or p.username is not None or p.password is not None or p.port not in (None, 443):
            return ""
        host = p.hostname.lower()
        if "." not in host or host.endswith((".local", ".localhost", ".internal")):
            return ""
        if field == "play_store_url":
            app_id = parse_qs(p.query).get("id", [])
            if host != "play.google.com" or p.path != "/store/apps/details" or len(app_id) != 1 or not re.fullmatch(r"[A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z][A-Za-z0-9_]*)+", app_id[0]):
                return ""
        if field == "app_store_url":
            if host != "apps.apple.com" or not re.fullmatch(r"/(?:[a-z]{2}/)?app/(?:[^/]+/)?id[0-9]+/?", p.path):
                return ""
        if field == "ios_beta_url":
            if host != "testflight.apple.com" or not re.fullmatch(r"/join/[A-Za-z0-9]+/?", p.path):
                return ""
        if field == "android_beta_url":
            if host != "play.google.com" or not re.fullmatch(r"/apps/testing/[A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z][A-Za-z0-9_]*)+/?", p.path):
                return ""
    except ValueError:
        return ""
    return url

def markup(item, lang):
    if item.get("published") is not True or item.get("category") != "project":
        return ""
    e = html.escape
    zh = lang == "zh"
    sections = []
    for fields, heading, description in (
        (("test_group_url", "android_beta_url", "ios_beta_url"),
         "參與測試" if zh else "Join testing",
         "測試資格及名額依邀請頁面為準。" if zh else "Eligibility and availability depend on the invitation page."),
        (("play_store_url", "app_store_url"),
         "正式下載" if zh else "Download",
         "各平台的上架地區與可用性以商店頁面為準。" if zh else "Regional and device availability depend on the store listing."),
    ):
        links = []
        for field in fields:
            url = public_url(field, item.get(field))
            if url:
                en, cn, icon = FIELDS[field]
                links.append(f'<a class="case-link" href="{e(url, quote=True)}" rel="noopener noreferrer" target="_blank"><i class="bi {e(icon)}" aria-hidden="true"></i><span>{e(cn if zh else en)}</span></a>')
        if links:
            sections.append(f'<div class="distribution-channel"><h3>{e(heading)}</h3><p>{e(description)}</p><div class="case-actions">{"".join(links)}</div></div>')
    if not sections:
        return ""
    title = "試用與下載" if zh else "Try & download"
    return f'<section class="case-section project-distribution" id="project-distribution"><h2>{e(title)}</h2>{"".join(sections)}</section>'
