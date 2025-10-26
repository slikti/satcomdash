from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from typing import Dict, Set

router = APIRouter()

# Simple signaling server: relays SDP/ICE between participants in a room.
class SignalHub:
    def __init__(self):
        self.rooms: Dict[str, Set[WebSocket]] = {}

    async def join(self, room: str, ws: WebSocket):
        await ws.accept()
        self.rooms.setdefault(room, set()).add(ws)

    def leave(self, room: str, ws: WebSocket):
        self.rooms.get(room, set()).discard(ws)

    async def relay(self, room: str, sender: WebSocket, payload: str):
        for ws in list(self.rooms.get(room, set())):
            if ws is sender:
                continue
            try:
                await ws.send_text(payload)
            except:
                self.leave(room, ws)

hub = SignalHub()

@router.websocket("/ws/call/{room}")
async def ws_call(ws: WebSocket, room: str):
    await hub.join(room, ws)
    try:
        while True:
            data = await ws.receive_text()
            await hub.relay(room, ws, data)
    except WebSocketDisconnect:
        hub.leave(room, ws)
