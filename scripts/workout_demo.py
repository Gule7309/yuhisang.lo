"""A bilingual illustrative PixelFit engineering sandbox, not production code."""
from html import escape

SLUG = "pixelfit"
LABELS = {
    "en": {
        "title": "Interactive engineering demo: reliable workout completion",
        "intro": "Explore a simplified model of PixelFit's local-save and reward receipt design. Edit a mock workout, simulate a failed write, retry the checkpoint, then submit twice.",
        "disclaimer": "Educational in-memory simulation using fictional data. No real workout, network request, IndexedDB write, account or reward is created. This is not the production implementation or a measured result.",
        "edit": "Edit workout (+1 revision)", "fail": "Simulate failed checkpoint", "save": "Save checkpoint",
        "submit": "Submit / retry completion", "reset": "Reset demo",
        "revision": "Edited revision", "saved": "Saved revision", "receipt": "Daily reward receipts",
        "ready": "Ready. Edit the mock workout to begin.", "edited": "Local state edited; a new checkpoint is needed.",
        "failed": "Checkpoint failed. The previously saved revision is unchanged. Retry save.",
        "saved_event": "Checkpoint saved in the simulation.",
        "blocked": "Submission blocked: the latest revision must be saved first.",
        "awarded": "First completion accepted: one simulated daily receipt.",
        "duplicate": "Retry recognized: existing receipt returned, no additional reward.",
        "fallback": "The example models three properties: the latest edit must reach a reliable checkpoint; failed writes preserve the previous checkpoint; repeated completion for the fixed mock day returns the same receipt. Controls are available when JavaScript is enabled.",
    },
    "zh": {
        "title": "互動工程示範：可靠的訓練結算",
        "intro": "探索 PixelFit 本機保存與獎勵收據設計的簡化模型。編輯模擬訓練、模擬寫入失敗、重試保存，再重複提交兩次。",
        "disclaimer": "使用虛構資料的記憶體教育模擬，不會建立真實訓練、網路請求、IndexedDB 寫入、帳號或獎勵。這不是正式產品實作或實測結果。",
        "edit": "編輯訓練（版本 +1）", "fail": "模擬保存失敗", "save": "保存檢查點",
        "submit": "提交／重試結算", "reset": "重設示範",
        "revision": "編輯版本", "saved": "已保存版本", "receipt": "每日獎勵收據數",
        "ready": "準備就緒。先編輯模擬訓練。", "edited": "本機狀態已更新，需要保存新版本。",
        "failed": "保存失敗，先前保存的版本未改變。請重試。",
        "saved_event": "模擬檢查點已保存。",
        "blocked": "結算已阻擋：必須先保存最新版本。",
        "awarded": "首次結算成功，取得一張模擬每日獎勵收據。",
        "duplicate": "辨識出重複提交：回傳原收據，不重複發放獎勵。",
        "fallback": "此示範呈現三項特性：最新編輯必須可靠保存；寫入失敗會保留先前的檢查點；固定模擬日期的重複結算會回傳同一張收據。啟用 JavaScript 後可操作。",
    },
}
EVENTS = ("ready", "edited", "failed", "saved_event", "blocked", "awarded", "duplicate")

def markup(lang):
    l = LABELS[lang]
    e = escape
    buttons = "".join(f'<button type="button" data-action="{key}">{e(l[key])}</button>'
                      for key in ("edit", "fail", "save", "submit", "reset"))
    metrics = "".join(f'<div><dt>{e(l[key])}</dt><dd data-value="{key}">0</dd></div>'
                      for key in ("revision", "saved", "receipt"))
    messages = "".join(f'<span data-message="{key}" hidden>{e(l[key])}</span>' for key in EVENTS)
    return (f'<section class="case-section workout-demo" id="workout-demo" data-workout-demo>'
            f'<h2>{e(l["title"])}</h2><p>{e(l["intro"])}</p>'
            f'<p class="workout-demo-notice">{e(l["disclaimer"])}</p><p>{e(l["fallback"])}</p>'
            f'<div data-demo-controls hidden><dl>{metrics}</dl><div class="workout-demo-actions">{buttons}</div>'
            f'<p class="workout-demo-status" role="status" aria-live="polite" aria-atomic="true" data-demo-status>{e(l["ready"])}</p>'
            f'{messages}</div></section>')

def head(prefix):
    return f'<link rel="stylesheet" href="{escape(prefix)}/workout-demo.css"><script defer src="{escape(prefix)}/workout-demo.js"></script>'
