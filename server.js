import { WebSocketServer } from "ws";

const wss = new WebSocketServer({ port: Number(process.env.PORT || 8080) });
const rooms = new Map();

wss.on("connection", (ws, req) => {
  const url = new URL(req.url || "/", "http://localhost");
  const room = (url.searchParams.get("room") || "MUNK")
    .toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6) || "MUNK";
  if (!rooms.has(room)) rooms.set(room, new Set());
  const peers = rooms.get(room);
  if (peers.size >= 8) { ws.close(1008, "Room full"); return; }
  peers.add(ws);
  ws.on("message", (data, isBinary) => {
    if (data.length > 1024) return;
    for (const p of peers) if (p !== ws && p.readyState === 1) p.send(data, { binary: isBinary });
  });
  ws.on("close", () => {
    peers.delete(ws);
    if (peers.size === 0) rooms.delete(room);
  });
});
