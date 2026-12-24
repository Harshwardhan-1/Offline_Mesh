# OfflineMesh LAN Host

Run this separately from the Vite app on a device connected to the shared Wi-Fi or hotspot:

```sh
npm install
npm start
```

The host binds to `0.0.0.0:1234`, prints all usable local IPv4 addresses, and generates an access key for the current session. In OfflineMesh, choose **Local Network**, enter a printed `ws://<ip>:1234` address and the access key, then open the same document on each device.

The access key limits who can join the host, but standard `ws://` traffic is not encrypted. Use it only on a trusted local Wi-Fi or hotspot. Each client keeps its own Yjs state in IndexedDB, so a stopped host does not erase local work.

Configure a different port or a persistent access key when needed:

```sh
LAN_PORT=4567 LAN_SHARED_SECRET='choose-a-strong-shared-key' npm start
```
