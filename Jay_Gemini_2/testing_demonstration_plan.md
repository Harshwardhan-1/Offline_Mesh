# OfflineMesh — Testing & Demonstration Plan

## 1. Mandatory Test Matrix

Test across **separate devices or browser profiles** (not only two tabs) to accurately validate IndexedDB isolation, PWA caching, and network transitions.

| Test ID | Feature | Scenario | Expected Result |
| :--- | :--- | :--- | :--- |
| **T1** | Feature 1 (Offline) | Users A, B, and C each edit their local copy while disconnected, then refresh the browser. | All local edits persist in IndexedDB across refreshes on all three devices. |
| **T2** | Feature 1 (Sync) | Users make compatible offline edits (different paragraphs) and reconnect in any order. | Pending Yjs updates sync and merge cleanly; no edits are lost. |
| **T3** | PWA Launch | After first online load, install PWA, disable internet completely, and reopen OfflineMesh. | App shell loads from Service Worker cache; previously stored documents open and remain editable. |
| **T4** | Feature 2 (LAN) | Start local Node.js host on one laptop; connect 3+ devices on the same Wi-Fi/hotspot; **disable internet/WAN**. | Live edits and cursors sync across all 3+ devices over LAN without internet. |
| **T5** | Feature 2 (Host Drop) | Stop the local LAN host while clients are editing, edit locally, then restart host and reconnect. | Clients continue editing locally without data loss and synchronize upon host recovery. |
| **T6** | Feature 3 (Online) | Two users on different internet connections edit the same document live. | Changes, live cursors, and collaborator presence sync in real time. |
| **T7** | Feature 4 (No Conflict) | Two users edit **different paragraphs** offline and reconnect. | Changes converge automatically via Yjs; **no** conflict prompt is raised. |
| **T8** | Feature 4 (Conflict) | Two users (or three) edit the **same paragraph** from the same baseline offline and reconnect. | Paragraph is highlighted; baseline and all candidate versions are preserved side-by-side without overwriting. |
| **T9** | Feature 4 (Resolution) | User compares diffs, chooses A, B, or edits/accepts a rule-based suggestion, and saves. | Chosen result becomes the new revision; conflict history retains previous candidates for review/restore. |
| **T10** | Durability & Security | Restart hosted server; attempt to join a private document without permission; replay duplicate updates. | Server recovers durable MongoDB state; unauthorized user is blocked; duplicate updates do not duplicate text. |

---

## 2. Recommended Hackathon Live Demo Sequence

1. **Workspace & Multi-Device Setup:** Open OfflineMesh (calm Google Docs-style UI) and load one shared document across **three devices**.
2. **Online Real-Time Collaboration (Feature 3):** Type simultaneously across devices to show live syncing, cursors, and collaborator presence.
3. **Offline Independent Editing (Feature 1):** Disconnect one or more devices from the network, edit independently, refresh the browser to prove IndexedDB persistence, and reconnect to show automatic convergence.
4. **Offline LAN Collaboration (Feature 2):** Disable internet/WAN while keeping the local Wi-Fi/hotspot active; connect all three devices to the local Node.js host and demonstrate live LAN editing.
5. **Smart Conflict Intelligence & Recovery (Feature 4):** Make competing edits to the same paragraph from the same baseline, open the Conflict Review Panel from the highlighted paragraph, inspect the side-by-side diff, accept or edit a suggested merge, and show the preserved conflict history.