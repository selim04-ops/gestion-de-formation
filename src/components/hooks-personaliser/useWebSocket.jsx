import { useRef, useEffect, useState, useCallback, useContext } from 'react';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { UserContext } from '../../context/UserContext';
import { useNotifications } from '../../context/NotificationContext';
import apiClient from './apiClient';

/**
 * Custom hook for managing WebSocket connections with STOMP protocol
 * @returns {Object} { lastMessage, isConnected, connectionStatus, error }
 */
export const useWebSocket = () => {
  const { addNotification } = useNotifications();
  const [lastMessage, setLastMessage] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('disconnected');
  const [error, setError] = useState(null);
  const clientRef = useRef(null);
  const reconnectAttempts = useRef(0);
  const maxReconnectAttempts = 5;
  const { user } = useContext(UserContext);

  const handleMessage = useCallback((message) => {
    try {
      const notification = JSON.parse(message.body);
      console.log('New notification received:', notification);
      setLastMessage({ data: message.body });
      addNotification(notification);

    } catch (error) {
      console.error('Failed to parse notification:', error);
      setError({ type: 'message_parse_error', error });
    }
  }, [addNotification]);

  const connect = useCallback(() => {
    if (!user?.email) {
      console.warn('No user email available for WebSocket connection');
      return;
    }

    if (clientRef.current?.active) {
      console.log('WebSocket already active');
      return;
    }

    console.log('Establishing WebSocket connection for:', user.email);
    setConnectionStatus('connecting');
    setError(null);

    const baseUrl = apiClient.defaults?.baseURL || process.env.REACT_APP_API_URL;
    const socket = new SockJS(`${baseUrl}/ws-notifications`);
    const client = new Client({
      webSocketFactory: () => socket,
      reconnectDelay: 5000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
      debug: (str) => {
        console.debug('STOMP:', str);
        if (str.toLowerCase().includes('error')) {
          setError({ type: 'stomp_error', message: str });
        }
      },
      onConnect: () => {
        console.log('STOMP connection established');
        setIsConnected(true);
        setConnectionStatus('connected');
        reconnectAttempts.current = 0;

        const destination = `/user/${user.email}/queue/notifications`;
        console.log(`Subscribing to ${destination}`);

        const subscription = client.subscribe(destination, handleMessage);
        subscription.onerror = (err) => {
          console.error('Subscription error:', err);
          setError({ type: 'subscription_error', error: err });
        };
      },
      onDisconnect: () => {
        console.log('STOMP connection disconnected');
        setIsConnected(false);
        setConnectionStatus('disconnected');
      },
      onStompError: (frame) => {
        console.error('STOMP protocol error:', frame.headers.message);
        setError({ type: 'stomp_protocol_error', frame });
      },
      onWebSocketError: (event) => {
        console.error('WebSocket error:', event);
        setError({ type: 'websocket_error', event });

        if (reconnectAttempts.current < maxReconnectAttempts) {
          reconnectAttempts.current += 1;
          setConnectionStatus(`reconnecting (${reconnectAttempts.current}/${maxReconnectAttempts})`);
        } else {
          setConnectionStatus('disconnected');
          console.error('Max reconnection attempts reached');
        }
      },
      onWebSocketClose: (event) => {
        console.log('WebSocket closed:', event);
        setIsConnected(false);
        setConnectionStatus('disconnected');
      }
    });

    client.activate();
    clientRef.current = client;
  }, [user?.email, handleMessage]);

  useEffect(() => {
    connect();

    return () => {
      if (clientRef.current) {
        console.log('Cleaning up WebSocket connection');
        try {
          if (clientRef.current.active) {
            clientRef.current.deactivate().catch(err => {
              console.error('Error during deactivation:', err);
            });
          }
        } catch (err) {
          console.error('Error during cleanup:', err);
        }
        clientRef.current = null;
      }
    };
  }, [connect]);

  // Auto-reconnect when connection drops (with exponential backoff)
  useEffect(() => {
    if (!isConnected && connectionStatus !== 'connecting' && reconnectAttempts.current < maxReconnectAttempts) {
      const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current), 30000);
      console.log(`Attempting reconnect in ${delay}ms`);

      const timer = setTimeout(() => {
        if (!isConnected) {
          connect();
        }
      }, delay);

      return () => clearTimeout(timer);
    }
  }, [isConnected, connect, connectionStatus]);

  return {
    lastMessage,
    isConnected,
    connectionStatus,
    error,
    reconnect: connect
  };
};