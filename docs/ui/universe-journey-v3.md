# Continuous exploration — December 11, 2026

The approved existing miniature world style and the owner's six interaction requests are the reference. Scope: `/universe/` only, at 1440×1000 and 390×844. No new visual reference or dependency is needed.

- Selecting a world moves the miniature planets along eased arcs. Repeated selection continues from the currently visible positions. Reduced motion settles directly.
- Travel shows the same ship cruising toward the selected miniature, approaching its surface, landing and automatically disembarking. A return journey boards and takes off before the next flight. Skip and reduced motion remain available.
- The last stable surface position, world orientation and character heading are stored locally, per world. Reload and a return from reading restore that position without repeating the landing. An explicit link to a different world takes priority. Storage failure never prevents exploration.
- Portfolio content links open a bilingual confirmation dialog: “是否跳轉到 Gule 的個人網站，查看更完整的內容？” Cancel/Escape returns to the same panel and focus. Confirm saves progress and opens the ordinary page. Code/demo links retain their own behavior.

Reuse current colors, controls, dialog styling, accessible world/place lists and layout. Test animation intermediate states and continuity, fast repeated selections, flight/skip/automatic disembark, reload and history return, invalid/blocked storage, confirmation cancel/confirm, touch-sized layouts and EN/zh accessibility. Capture actual orbit-transition, flight and restored surface screenshots; no pixel-fidelity score applies to motion changes.
