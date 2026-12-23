# OfflineMesh — Testing & Demonstration Plan

## 1. Test Matrix

The test suite verifies that OfflineMesh reliably persists offline edits, handles network/server disruptions, and converges across different reconnection orders.

| Test ID | Scenario | Steps | Expected Result |
| :--- | :--- | :--- | :--- |
| **T1** | Basic offline edit | Disconnect one client, edit text, reconnect. | Local edit is saved and synchronised to the server. |
| **T2** | Two independent edits | Two users edit different sections while offline, then reconnect. | Both edits appear in the final converged document. |
| **T3** | Reverse reconnect order | Repeat T2, but reconnect users in the opposite order. | Final document still converges identically. |
| **T4** | Duplicate upload | Send the same `operationId` twice to `/sync`. | Operation is applied only once; no duplicate text. |
| **T5** | Overlapping edits | Two users modify the same text range while offline. | Conflict UI is shown; neither version is silently lost. |
| **T6** | Refresh while offline | Edit offline, then hard-refresh the browser page. | Saved local edits remain intact from IndexedDB. |
| **T7** | Temporary server failure | Stop the backend during sync, then restart it. | Pending operations remain queued and retry successfully. |
| **T8** | Out-of-order delivery | Deliver dependent operations in the wrong order. | Client waits for dependencies or fetches missing operations. |

---

## 2. Hackathon Live Demonstration Script

Follow these steps to demonstrate OfflineMesh's core capabilities:

1. Open the same document in **two separate browser sessions** (User A and User B).
2. Confirm both sessions display the exact same initial content and `All changes synced`.
3. **Disconnect both sessions** from the network (e.g., via browser DevTools Offline mode).
4. Make **independent edits** in each session (e.g., User A edits the top paragraph; User B edits the bottom paragraph).
5. Confirm both UIs display `Offline — changes saved locally`.
6. **Reconnect User B first**, then **reconnect User A**.
7. Show that both sessions converge to the same final document containing both edits.
8. **Repeat** with a new set of independent edits, reversing the reconnect order (User A first, then User B).
9. Demonstrate an **overlapping edit** on the same line while offline, reconnect, and walk through the **Conflict Panel** to resolve it.
10. Verify that both clients display the exact same resolved document and `All changes synced`.