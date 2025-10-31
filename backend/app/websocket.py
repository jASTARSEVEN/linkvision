"""
WebSocket connection manager for real-time stream updates
"""
import asyncio
from fastapi import WebSocket, WebSocketDisconnect

class ConnectionManager:
    """WebSocket connection manager for broadcasting stream updates"""

    def __init__(self):
        self.active_connections: list[WebSocket] = []
        self._event_loop = None

    def _get_event_loop(self):
        """Get or create an event loop for sync-safe async operations"""
        try:
            loop = asyncio.get_event_loop()
            if loop.is_running():
                # If loop is running, we need to schedule the task
                return loop
            return loop
        except RuntimeError:
            # No event loop in current thread, create a new one
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
            return loop

    async def connect(self, websocket: WebSocket):
        """Accept a new WebSocket connection"""
        await websocket.accept()
        self.active_connections.append(websocket)
        print(f"🟢 WebSocket connected: {len(self.active_connections)} client(s)")
        # Store event loop reference (FastAPI's main event loop)
        # This allows us to schedule tasks from sync code using run_coroutine_threadsafe
        try:
            loop = asyncio.get_running_loop()
            if self._event_loop is None or self._event_loop != loop:
                self._event_loop = loop
                print(f"📌 Stored event loop reference for sync-safe broadcasting")
        except RuntimeError:
            print("⚠️ Warning: Could not get running event loop during WebSocket connect")

    def disconnect(self, websocket: WebSocket):
        """Remove a WebSocket connection"""
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
        print(f"🔴 WebSocket disconnected: {len(self.active_connections)} client(s)")

    async def broadcast(self, message: dict):
        """Broadcast a message to all connected WebSocket clients"""
        disconnected = []
        
        for conn in self.active_connections:
            try:
                print(f"🔄 Broadcasting message to {len(self.active_connections)} client(s): {message}")
                await conn.send_json(message)
            except (WebSocketDisconnect, RuntimeError, Exception) as e:
                print(f"⚠️ Error broadcasting to client: {e}")
                disconnected.append(conn)
        for conn in disconnected:
            self.disconnect(conn)

    def broadcast_sync(self, message: dict):
        """Sync-safe broadcast method that can be called from any thread"""
        if not self.active_connections:
            print("⚠️ No active WebSocket connections to broadcast to")
            return
        
        try:
            # Try to get the running event loop (we're in an async context)
            try:
                loop = asyncio.get_running_loop()
                # We're in an async context, schedule the task
                asyncio.create_task(self.broadcast(message))
                return
            except RuntimeError:
                # No running loop, we're in a sync context (like FastAPI sync route)
                pass
            
            # If we have a stored event loop reference (from WebSocket connections), use it
            if self._event_loop is not None and self._event_loop.is_running():
                # Use run_coroutine_threadsafe to schedule from any thread
                asyncio.run_coroutine_threadsafe(self.broadcast(message), self._event_loop)
                return
            
            # Fallback: try to get or create event loop
            try:
                loop = asyncio.get_event_loop()
                if loop.is_running():
                    # Loop is running, schedule task
                    asyncio.create_task(self.broadcast(message))
                else:
                    # Loop exists but not running, run until complete
                    loop.run_until_complete(self.broadcast(message))
            except RuntimeError:
                # No event loop at all, try to create one in background
                # This is a last resort and may not work well in FastAPI context
                print("⚠️ Warning: No event loop available for broadcast, creating background task")
                import threading
                def run_broadcast():
                    loop = asyncio.new_event_loop()
                    asyncio.set_event_loop(loop)
                    try:
                        loop.run_until_complete(self.broadcast(message))
                    finally:
                        loop.close()
                thread = threading.Thread(target=run_broadcast, daemon=True)
                thread.start()
        except Exception as e:
            print(f"❌ Error in sync broadcast: {e}")
            import traceback
            traceback.print_exc()
 

# Global manager instance
manager = ConnectionManager()
