import { useContext, useState, useEffect } from "react";
import { Avatar, Button, Space, Tooltip, Badge, Dropdown, Menu } from "antd";
import { LogoutOutlined, HomeOutlined, UserOutlined, SettingOutlined } from "@ant-design/icons";
import { UserContext } from "../../context/UserContext";
import { NotificationButton } from "../reusable-button/NotificationButton";
import "./header.css";
import { useNavigate } from 'react-router-dom'; // Add this import
import { useNotifications } from "../../context/NotificationContext";
import apiClient from "../../components/hooks-personaliser/apiClient";
import { usePopup } from "../../context/PopupContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faHome, faSignOutAlt } from "@fortawesome/free-solid-svg-icons";

export const Header = ({ theme }) => {
  const { user, logout, fetchUserDetails } = useContext(UserContext);
  const { unreadCount } = useNotifications();
  const { showPopupComponent } = usePopup();
  const [avatarUrl, setAvatarUrl] = useState(null);
  const navigate = useNavigate(); // Add this hook

  const getFullImageUrl = (url) => {
    if (!url) return null;
    if (url.startsWith('http') || url.startsWith('data:')) {
      return url;
    }
    const baseUrl = apiClient.defaults?.baseURL || process.env.REACT_APP_API_URL;
    return `${baseUrl}${url.startsWith('/') ? '' : '/'}${url}`;
  };

  useEffect(() => {
    if (user?.imgUrl) {
      setAvatarUrl(getFullImageUrl(user.imgUrl));
    }
  }, [user]);

  const getInitials = () => {
    if (!user?.nomEtPrenom) return user?.email?.charAt(0).toUpperCase() || 'U';
    const names = user.nomEtPrenom.split(' ');
    return names.slice(0, 2).map(name => name[0]).join('').toUpperCase();
  };

  const handleProfileClick = () => {
    navigate("/admin-dashboard/profil", { state: { role: user.role, refresh: true } });
  };

  const menu = (
    <Menu>
      <Menu.Item key="profile" icon={<UserOutlined />} onClick={handleProfileClick}>
        My Profile
      </Menu.Item>
      <Menu.Item key="settings" icon={<SettingOutlined />}>
        Settings
      </Menu.Item>
      <Menu.Divider />
      <Menu.Item key="logout" icon={<LogoutOutlined />} onClick={logout}>
        Logout
      </Menu.Item>
    </Menu>
  );

  return (
    <header className={`dashboard-header ${theme}`}>
      <div className="branding">
        <div className="brand-logo">
          <img
            src={theme === 'dark' ? "/img/logo-final-esprit.png" : "/img/logo-final-esprit.png"}
            alt="Company Logo"
            className="logo-image"
          />
        </div>
        <h1 className="brand-title"></h1>
      </div>

      <div className="actions">
        <div className={`search-container ${theme}`}>
          <input
            type="text"
            placeholder="Search..."
            className={`search-bar ${theme}`}
          />
          <span className="search-icon">🔍</span>
        </div>

        <Space size={16} align="center">
          <NotificationButton theme={theme} />

          <Dropdown overlay={menu} trigger={['click']} placement="bottomRight">
            <div className="user-profile">
              <Badge count={unreadCount} offset={[-10, 10]}>
                <Avatar
                  src={avatarUrl}
                  size={40}
                  style={{
                    backgroundColor: theme === 'dark' ? '#1890ff' : '#4a6fa5',
                    fontSize: '16px',
                    fontWeight: 'bold',
                    cursor: 'pointer',
                    transition: 'transform 0.3s'
                  }}
                  onError={() => true}
                  className="header-avatar"
                >
                  {getInitials()}
                </Avatar>
              </Badge>
              <div className="user-info">
                <div className={`user-name ${theme}`}>
                  {user?.nomEtPrenom || user?.email.split('@')[0]}
                </div>
                <div className={`user-role ${theme}`}>
                  {user?.role.replace('_', ' ')}
                </div>
              </div>
            </div>
          </Dropdown>

          <Space className="header-actions">
            <Tooltip title="Home">
              <Button

                type="text"
                icon={<FontAwesomeIcon icon={faHome} size="lg" />
                }
                className={`header-action-btn ${theme}`}
                onClick={() => window.location.href = "/"}
              />
            </Tooltip>
            <Tooltip title="Logout">
              <Button
                type="text"
                icon={<FontAwesomeIcon icon={faSignOutAlt} size="lg" />
                }
                className={`header-action-btn ${theme}`}
                onClick={logout}
              />
            </Tooltip>
          </Space>
        </Space>
      </div>
    </header>
  );
};