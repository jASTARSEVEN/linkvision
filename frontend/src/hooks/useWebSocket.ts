import { useEffect, useRef, useCallback } from 'react';

export interface WebSocketEventHandlers {
  onStreamStarted?: (data: any) => void;
  onStreamStopped?: (data: any) => void;
  onStreamStatusChanged?: (data: any) => void;
  onOutputStreamCreated?: (data: any) => void;
  onOpen?: () => void;
  onClose?: () => void;
  onError?: (error: Event) => void;
  // Generic handler for any event type
  onMessage?: (data: any) => void;
}

interface UseWebSocketOptions {
  userId?: number | null;
  enabled?: boolean; // Allow disabling the connection
  handlers: WebSocketEventHandlers;
}

export function useWebSocket({ userId, enabled = true, handlers }: UseWebSocketOptions) {
  const wsRef = useRef<WebSocket | null>(null);
  const handlersRef = useRef(handlers);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const heartbeatIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const maxReconnectAttempts = 10;
  const reconnectDelayRef = useRef(1000); // Start with 1 second
  const isIntentionalDisconnectRef = useRef(false);

  // Keep handlers ref updated so they're always fresh
  useEffect(() => {
    handlersRef.current = handlers;
  }, [handlers]);

  const getWebSocketUrl = useCallback((userId: number): string => {
    return `wss://${window.location.host}/ws/user/${userId}`;
    // return `ws://localhost:8000/ws/user/${userId}`;
  }, []);

  /**
   * Clear heartbeat interval
   */
  const clearHeartbeat = useCallback(() => {
    if (heartbeatIntervalRef.current) {
      clearInterval(heartbeatIntervalRef.current);
      heartbeatIntervalRef.current = null;
    }
  }, []);

  /**
   * Start heartbeat - send ping every 5 seconds
   */
  const startHeartbeat = useCallback(() => {
    clearHeartbeat(); // Clear any existing heartbeat
    
    heartbeatIntervalRef.current = setInterval(() => {
      const ws = wsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        try {
          // Send heartbeat ping message
          ws.send(JSON.stringify({ type: 'ping', timestamp: Date.now() }));
          console.log('💓 Heartbeat sent');
        } catch (error) {
          console.error('❌ Error sending heartbeat:', error);
          clearHeartbeat();
        }
      } else {
        // Connection is not open, stop heartbeat
        clearHeartbeat();
      }
    }, 5000); // Every 5 seconds
  }, [clearHeartbeat]);

  const connect = useCallback(() => {
    if (!userId || !enabled) {
      return;
    }

    // Don't reconnect if we already have a connection
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      console.log('WebSocket already connected, skipping new connection');
      return;
    }

    // Reset intentional disconnect flag when reconnecting
    isIntentionalDisconnectRef.current = false;

    // Clean up any existing connection
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    
    // Clear any pending reconnection timeout
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }

    const wsUrl = getWebSocketUrl(userId);
    console.log('Connecting to WebSocket:', wsUrl);
    
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log('🟢 WebSocket connected');
      // Reset reconnect attempts on successful connection
      reconnectAttemptsRef.current = 0;
      reconnectDelayRef.current = 1000;
      // Start heartbeat
      startHeartbeat();
      handlersRef.current.onOpen?.();
    };

    ws.onmessage = (msg) => {
      try {
        const data = JSON.parse(msg.data);
        
        // Handle pong responses to heartbeat
        if (data.type === 'pong') {
          console.log('💚 Heartbeat pong received');
          return; // Don't process pong as a regular message
        }
        
        // Call generic message handler first if provided
        handlersRef.current.onMessage?.(data);

        // Call specific event handlers based on event type
        switch (data.event) {
          case 'stream_started':
            console.log('🎥 Stream started:', data);
            handlersRef.current.onStreamStarted?.(data);
            break;
          case 'stream_stopped':
            console.log('🛑 Stream stopped:', data);
            handlersRef.current.onStreamStopped?.(data);
            break;
          case 'stream_status_changed':
            console.log('🔄 Output stream updated:', data);
            handlersRef.current.onStreamStatusChanged?.(data);
            break;
          case 'output_stream_created':
            console.log('✨ Output stream created:', data);
            handlersRef.current.onOutputStreamCreated?.(data);
            break;
          default:
            console.log('📬 Unknown event type:', data.event);
        }
      } catch (err) {
        console.error('Error parsing WebSocket message:', err);
      }
    };

    ws.onerror = (error) => {
      console.error('❌ WebSocket error:', error);
      handlersRef.current.onError?.(error);
    };

    ws.onclose = (event) => {
      console.log('🔴 WebSocket disconnected', {
        code: event.code,
        reason: event.reason,
        wasClean: event.wasClean,
        intentional: isIntentionalDisconnectRef.current
      });
      
      // Stop heartbeat
      clearHeartbeat();
      
      wsRef.current = null;
      handlersRef.current.onClose?.();

      // Auto-reconnect if:
      // 1. It wasn't an intentional disconnect
      // 2. Connection is still enabled
      // 3. User ID is still valid
      // 4. We haven't exceeded max reconnect attempts
      if (
        !isIntentionalDisconnectRef.current &&
        enabled &&
        userId &&
        reconnectAttemptsRef.current < maxReconnectAttempts
      ) {
        reconnectAttemptsRef.current += 1;
        const delay = reconnectDelayRef.current;
        
        console.log(`🔄 Attempting to reconnect (${reconnectAttemptsRef.current}/${maxReconnectAttempts}) in ${delay}ms...`);
        
        reconnectTimeoutRef.current = setTimeout(() => {
          // Exponential backoff: double the delay each time (max 30 seconds)
          reconnectDelayRef.current = Math.min(reconnectDelayRef.current * 2, 30000);
          console.log('🔄 Reconnecting...');
          connect();
        }, delay);
      } else if (reconnectAttemptsRef.current >= maxReconnectAttempts) {
        console.error('❌ Max reconnection attempts reached. Manual reconnection required.');
      }
    };
  }, [userId, enabled, getWebSocketUrl, startHeartbeat]);

  /**
   * Disconnect from WebSocket
   */
  const disconnect = useCallback(() => {
    // Mark as intentional disconnect to prevent auto-reconnect
    isIntentionalDisconnectRef.current = true;
    
    // Clear reconnection timeout
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    
    // Stop heartbeat
    clearHeartbeat();
    
    // Close WebSocket connection
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    
    // Reset reconnect attempts
    reconnectAttemptsRef.current = 0;
    reconnectDelayRef.current = 1000;
  }, [clearHeartbeat]);

  /**
   * Manual reconnect function
   */
  const reconnect = useCallback(() => {
    // Reset flags for manual reconnection
    isIntentionalDisconnectRef.current = false;
    reconnectAttemptsRef.current = 0;
    reconnectDelayRef.current = 1000;
    disconnect();
    // Small delay to ensure cleanup completes
    setTimeout(() => {
      connect();
    }, 100);
  }, [disconnect, connect]);

  // Main effect: connect when userId is available and enabled
  // This effect automatically re-runs when userId or enabled changes
  useEffect(() => {
    if (!userId || !enabled) {
      console.log('WebSocket connection skipped:', {
        reason: !userId ? 'userId is missing' : 'connection disabled',
        userId,
        enabled
      });
      // Disconnect any existing connection if conditions are no longer met
      if (wsRef.current) {
        disconnect();
      }
      return;
    }

    // User is loaded - establish connection
    console.log('🔄 User loaded, establishing WebSocket connection for userId:', userId);
    connect();

    // Cleanup: disconnect when userId/enabled changes or component unmounts
    return () => {
      console.log('🧹 Cleaning up WebSocket connection');
      disconnect();
    };
  }, [userId, enabled, connect, disconnect]);

  return {
    isConnected: wsRef.current?.readyState === WebSocket.OPEN,
    connect,
    disconnect,
    reconnect,
  };
}

