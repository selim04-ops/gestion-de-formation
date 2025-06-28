import React, { createContext, useContext, useState, useCallback } from 'react';
import apiClient from '../components/hooks-personaliser/apiClient';
import { UserContext } from './UserContext';

const NotificationContext = createContext();

export const NotificationProvider = ({ children }) => {
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const { user } = useContext(UserContext); // Assuming UserContext is available here
  const [loading, setLoading] = useState(false);

  const addNotification = (notification) => {
    setNotifications(prev => [notification, ...prev]);
    setUnreadCount(prev => prev + 1);
  };

  const fetchNotifications = useCallback(async () => {
    try {
      setLoading(true);
      const response = await apiClient.get("/api/notifications");
      const notificationsData = response.data.data || [];
      
      // Calculate unread count from the server response
      const newUnreadCount = notificationsData.filter(n => !n.userIds?.includes(user?.id)).length;
      setUnreadCount(newUnreadCount);
      
      setNotifications(notificationsData);
      return notificationsData;
    } catch (error) {
      console.error("Error fetching notifications:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  }, []);

  const markNotificationsAsRead = useCallback(async (notificationIds) => {
    try {
      // Optimistically update local state
      setNotifications(prev => 
        prev.map(n => 
          notificationIds.includes(n.id) ? { ...n, userIds: [...(n.userIds || []), user?.id] } : n
        )
      );
      
      // Update unread count
      setUnreadCount(prev => Math.max(0, prev - notificationIds.length));
      
      // Send to server
      await apiClient.post("/api/notifications/mark-as-seen", notificationIds);
      
      // Refresh to ensure sync
      await fetchNotifications();
    } catch (error) {
      console.error("Error marking notifications as read:", error);
      // Revert optimistic update if error occurs
      await fetchNotifications();
      throw error;
    }
  }, []);

  const resetUnreadCount = useCallback(() => {
    setUnreadCount(0);
  }, []);

  return (
    <NotificationContext.Provider value={{
      unreadCount,
      notifications,
      loading,
      fetchNotifications,
      markNotificationsAsRead,
      resetUnreadCount,
        addNotification,
    }}>
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => useContext(NotificationContext);