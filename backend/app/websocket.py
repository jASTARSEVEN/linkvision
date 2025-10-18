"""
WebSocket connection manager for real-time stream updates
"""
from fastapi import WebSocket, WebSocketDisconnect

class ConnectionManager:
    """WebSocket connection manager for broadcasting stream updates"""

    def __init__(self):
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        """Accept a new WebSocket connection"""
        await websocket.accept()
        self.active_connections.append(websocket)
        print(f"🟢 WebSocket connected: {len(self.active_connections)} client(s)")

    def disconnect(self, websocket: WebSocket):
        """Remove a WebSocket connection"""
        self.active_connections.remove(websocket)
        print(f"🔴 WebSocket disconnected: {len(self.active_connections)} client(s)")

    async def broadcast(self, message: dict):
        """Broadcast a message to all connected WebSocket clients"""
        disconnected = []
        for conn in self.active_connections:
            try:
                await conn.send_json(message)
            except WebSocketDisconnect:
                disconnected.append(conn)
        for conn in disconnected:
            self.disconnect(conn)

# Global manager instance
manager = ConnectionManager()
