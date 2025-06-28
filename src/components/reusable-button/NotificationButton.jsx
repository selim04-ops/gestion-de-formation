import React, { useContext, useEffect, useState } from "react";
import { 
  Badge, 
  Button, 
  Popover, 
  List, 
  Spin, 
  notification as antdNotification,
  Tag,
  Avatar,
  Divider
} from "antd";
import { BellOutlined, CheckOutlined, DeleteOutlined, EditOutlined, PlusOutlined } from "@ant-design/icons";
import { UserContext } from "../../context/UserContext";
import { useNotifications } from "../../context/NotificationContext";
import "./NotificationButton.css";

export const NotificationButton = ({ theme }) => {
  const { user } = useContext(UserContext);
  const {
    unreadCount,
    notifications,
    loading,
    fetchNotifications,
    markNotificationsAsRead,
    resetUnreadCount
  } = useNotifications();
  const [popoverVisible, setPopoverVisible] = useState(false);

  useEffect(() => {
    if (popoverVisible) {
      fetchNotifications().catch(console.error);
    }
  }, [popoverVisible, fetchNotifications]);

  const handleMarkAllAsRead = async () => {
    try {
      const unreadIds = notifications
        .filter(n => n.isUnread)
        .map(n => n.id);
      
      if (unreadIds.length > 0) {
        await markNotificationsAsRead(unreadIds);
      }
    } catch (error) {
      antdNotification.error({
        message: 'Error',
        description: 'Failed to mark notifications as read',
        placement: 'bottomRight'
      });
    }
  };

  const handleMarkSingleAsRead = async (notificationId) => {
    try {
      await markNotificationsAsRead([notificationId]);
    } catch (error) {
      console.error("Error marking notification as read:", error);
    }
  };

  const handlePopoverVisibleChange = async (visible) => {
    setPopoverVisible(visible);
    if (!visible && unreadCount > 0) {
      resetUnreadCount();
    }
  };

  const formatTimeAgo = (timestamp) => {
    const now = new Date();
    const notificationDate = new Date(timestamp);
    const seconds = Math.floor((now - notificationDate) / 1000);
    
    let interval = Math.floor(seconds / 31536000);
    if (interval >= 1) return `${interval} year${interval === 1 ? '' : 's'} ago`;
    
    interval = Math.floor(seconds / 2592000);
    if (interval >= 1) return `${interval} month${interval === 1 ? '' : 's'} ago`;
    
    interval = Math.floor(seconds / 86400);
    if (interval >= 1) return `${interval} day${interval === 1 ? '' : 's'} ago`;
    
    interval = Math.floor(seconds / 3600);
    if (interval >= 1) return `${interval} hour${interval === 1 ? '' : 's'} ago`;
    
    interval = Math.floor(seconds / 60);
    if (interval >= 1) return `${interval} minute${interval === 1 ? '' : 's'} ago`;
    
    return 'Just now';
  };

  const getActionIcon = (actionType) => {
    switch(actionType) {
      case "Mise à jour utilisateur":
        return <EditOutlined style={{ color: '#1890ff' }} />;
      case "Ajouter un utilisateur":
        return <PlusOutlined style={{ color: '#52c41a' }} />;
      case "Supprimer un utilisateur":
        return <DeleteOutlined style={{ color: '#f5222d' }} />;
      case "Mettre à jour l'état actif/inactif d'un utilisateur":
        return <CheckOutlined style={{ color: '#faad14' }} />;
      default:
        return <BellOutlined />;
    }
  };

  const getNotificationMessage = (notification) => {
    const { actionType, data } = notification;
    
    if (actionType === "Mise à jour utilisateur") {
      return `Updated user ${data.userEmail}`;
    }
    
    if (actionType === "Ajouter un utilisateur") {
      return `Added new user ${data.userEmail}`;
    }
    
    if (actionType === "Supprimer un utilisateur") {
      return `Deleted user ${data.userEmail}`;
    }
    
    if (actionType === "Mettre à jour l'état actif/inactif d'un utilisateur") {
      return `User ${data.userEmail} was ${data.isActive ? 'activated' : 'deactivated'}`;
    }
    
    if (actionType === "Get users by their IDs") {
      return "Fetched user data";
    }
    
    return notification.message || "Notification";
  };

  const notificationContent = (
    <div className={`notification-popover ${theme}`}>
      <div className="notification-header">
        <h4>Notifications</h4>
        <Tag color={unreadCount > 0 ? "gold" : "green"}>
          {unreadCount} unread
        </Tag>
        {unreadCount > 0 && (
          <Button 
            type="link" 
            size="small"
            onClick={handleMarkAllAsRead}
            style={{ float: 'right' }}
          >
            Mark all as read
          </Button>
        )}
      </div>
      
      <Divider style={{ margin: '12px 0' }} />
      
      <div className="notification-list">
        {loading ? (
          <div className="loading-spinner">
            <Spin />
          </div>
        ) : notifications.length === 0 ? (
          <div className="empty-notifications">No notifications available</div>
        ) : (
          <List
            itemLayout="horizontal"
            dataSource={notifications}
            renderItem={item => (
              <List.Item 
                className={`notification-item ${item.isUnread ? 'unread' : ''}`}
                onClick={() => item.isUnread && handleMarkSingleAsRead(item.id)}
                style={{ padding: '12px' }}
              >
                <List.Item.Meta
                  avatar={
                    <Avatar 
                      icon={getActionIcon(item.actionType)} 
                      style={{ backgroundColor: 'transparent' }}
                    />
                  }
                  title={
                    <div className="notification-title">
                      <span>{getNotificationMessage(item)}</span>
                      {item.isUnread && (
                        <span className="unread-badge">New</span>
                      )}
                    </div>
                  }
                  description={
                    <div className="notification-description">
                      <span>{formatTimeAgo(item.timestamp)}</span>
                      <Tag 
                        color="blue" 
                        style={{ marginLeft: 8 }}
                      >
                        {item.actionType}
                      </Tag>
                    </div>
                  }
                />
              </List.Item>
            )}
          />
        )}
      </div>
    </div>
  );

  return (
    <Popover
      content={notificationContent}
      title={null}
      trigger="click"
      placement="bottomRight"
      open={popoverVisible}
      onOpenChange={handlePopoverVisibleChange}
      overlayClassName={`notification-overlay ${theme}`}
    >
      <Badge 
        count={unreadCount} 
        overflowCount={9}
        className="notification-badge"
        style={{ 
          backgroundColor: unreadCount > 0 ? '#ff4d4f' : 'transparent',
          transform: unreadCount > 0 ? 'scale(1.1)' : 'scale(1)',
          transition: 'all 0.3s ease'
        }}
      >
        <Button 
          shape="circle" 
          icon={<BellOutlined />} 
          className={`notification-button ${theme}`}
          style={{
            animation: unreadCount > 0 ? 'pulse 1.5s infinite' : 'none'
          }}
        />
      </Badge>
    </Popover>
  );
};