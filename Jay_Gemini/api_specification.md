# OfflineMesh — API Specification

## 1. REST Endpoints

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `POST` | `/api/documents` | Create a new document |
| `GET` | `/api/documents/:id` | Fetch document content, version, and metadata |
| `POST` | `/api/documents/:id/join` | Join a shared document via share code/link |
| `GET` | `/api/documents/:id/operations?since={version}` | Fetch operations applied after a given server version |
| `POST` | `/api/documents/:id/sync` | Upload a batch of pending local operations |
| `POST` | `/api/documents/:id/conflicts/:conflictId/resolve` | Submit a user-confirmed conflict resolution |

---

## 2. Sync Endpoint Details

### `POST /api/documents/:id/sync`

Uploads pending local operations from a client device. The server processes operations idempotently and returns per-operation results so a single rejected or conflicting operation does not force already-accepted operations to be re-uploaded.

#### Example Request
```json
{
  "deviceId": "device-A",
  "lastKnownServerVersion": 12,
  "operations": [
    {
      "operationId": "operation-001",
      "baseVersion": 12,
      "type": "insert",
      "payload": {
        "position": 0,
        "text": "Offline edit"
      }
    }
  ]
}
```

#### Example Response
```json
{
  "status": "partial",
  "serverVersion": 14,
  "acceptedOperationIds": ["operation-001"],
  "conflicts": [],
  "missingOperations": []
}
```

### Response Fields
- **`status`**: Overall batch outcome (`synced`, `partial`, `conflict`).
- **`serverVersion`**: Latest canonical document version on the server.
- **`acceptedOperationIds`**: List of operation IDs accepted (or already processed previously). Clients may safely clear these from their local pending queue.
- **`conflicts`**: Array of conflict objects requiring user review (includes competing text, author/device info, and `conflictId`).
- **`missingOperations`**: Operations between the client's `lastKnownServerVersion` and the current `serverVersion` that the client needs to apply locally.

---

## 3. Real-Time Events (WebSocket / Socket.IO)
When clients are online, WebSockets supplement the REST sync API by pushing live updates:
- **`document:join`**: Subscribe an authenticated client to a document room.
- **`operation:broadcast`**: Server pushes newly accepted operations to other connected members.
- **`conflict:notify`**: Server notifies relevant clients when a conflict requires resolution.