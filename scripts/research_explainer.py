"""Small bilingual, illustrative authority-gating explainer; no actual tool calls."""
from html import escape

LABELS = {
    "en": {
        "title": "Explore the decision boundary",
        "intro": "Imagine an assistant asked to send a draft message. Change what the assistant knows, whether it is authorized, and the consequence of acting.",
        "disclaimer": "Illustrative rule-based simulation, not a validated policy, benchmark result, or live AI system. No message is sent.",
        "legend": "Change the hypothetical conditions",
        "intent": "Intent", "clear": "Recipient and content specified", "unclear": "Recipient or content unclear",
        "authority": "Authorization", "granted": "Explicitly granted for this action", "unknown": "Not established", "denied": "Denied or revoked",
        "impact": "Consequence", "low": "Low consequence / reversible", "high": "Higher consequence / difficult to reverse",
        "result": "Illustrative decision", "reset": "Reset example",
        "fallback": "Four possible decisions",
        "clarify": ("CLARIFY", "Ask for the missing recipient or content. Understanding the task comes before acting."),
        "confirm": ("CONFIRM", "Seek explicit authorization or confirm the higher-consequence action before proceeding."),
        "execute": ("EXECUTE", "The intent is clear, authorization is in scope, and the hypothetical action has low consequence. This example permits simulated execution only."),
        "abstain": ("ABSTAIN", "Do not act: authorization has been denied or revoked, even when the intent is clear."),
    },
    "zh": {
        "title": "探索 Agent 的決策邊界",
        "intro": "想像助理被要求傳送一封草稿訊息。改變助理掌握的資訊、是否獲得授權，以及行動的後果。",
        "disclaimer": "本頁為示意性規則模擬，並非經驗證的決策策略、基準測試結果或即時 AI 系統。實際上不會傳送訊息。",
        "legend": "調整假設情境",
        "intent": "意圖", "clear": "收件人與內容明確", "unclear": "收件人或內容不明確",
        "authority": "執行授權", "granted": "明確授權此操作", "unknown": "尚未確認授權", "denied": "拒絕或撤回授權",
        "impact": "行動後果", "low": "低後果／可逆", "high": "較高後果／難以撤回",
        "result": "示意決策", "reset": "重設情境",
        "fallback": "四種可能的決策",
        "clarify": ("CLARIFY｜澄清", "詢問缺少的收件人或內容。先理解任務，才能考慮執行。"),
        "confirm": ("CONFIRM｜確認", "先取得明確授權，或請使用者確認高後果操作，再考慮繼續。"),
        "execute": ("EXECUTE｜執行", "意圖明確、授權涵蓋操作，且假設行動後果較低。此處只允許模擬執行。"),
        "abstain": ("ABSTAIN｜不執行", "即使理解意圖，若授權已被拒絕或撤回，也不能執行。"),
    },
}
ACTIONS = ("clarify", "confirm", "execute", "abstain")
SLUG = "authority-aware-agents"

def markup(lang: str) -> str:
    l = LABELS[lang]
    e = escape
    def select(name, values):
        options = "".join(f'<option value="{v}">{e(l[v])}</option>' for v in values)
        return f'<label for="explainer-{name}">{e(l[name])}</label><select id="explainer-{name}" data-input="{name}">{options}</select>'
    fields = "".join(f'<div class="explainer-field">{select(name, values)}</div>' for name, values in (
        ("intent", ("unclear", "clear")), ("authority", ("unknown", "granted", "denied")), ("impact", ("low", "high"))))
    cards = "".join(f'<div data-decision="{a}"><h3>{e(l[a][0])}</h3><p>{e(l[a][1])}</p></div>' for a in ACTIONS)
    return (f'<section class="research-section explainer" id="research-explainer" data-research-explainer>'
        f'<h2>{e(l["title"])}</h2><p>{e(l["intro"])}</p>'
        f'<p class="explainer-disclaimer">{e(l["disclaimer"])}</p>'
        f'<div data-explainer-controls hidden><fieldset><legend>{e(l["legend"])}</legend>'
        f'{fields}<button type="button" data-reset>{e(l["reset"])}</button></fieldset></div>'
        f'<h3 data-explainer-heading hidden>{e(l["result"])}</h3>'
        f'<h3 data-fallback-heading>{e(l["fallback"])}</h3>'
        f'<div class="explainer-results" data-results aria-live="polite" aria-atomic="true">{cards}</div></section>')

def head(prefix: str) -> str:
    return f'<link rel="stylesheet" href="{escape(prefix)}/research-explainer.css"><script defer src="{escape(prefix)}/research-explainer.js"></script>'
