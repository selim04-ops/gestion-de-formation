import { useContext, useState, useEffect } from "react";
import { Button, Input, Space, Tooltip, Avatar, Typography, Dropdown, Menu } from "antd";
import { LogoutOutlined, SearchOutlined, UserOutlined, SettingOutlined } from "@ant-design/icons";
import { UserContext } from "../../context/UserContext";
import { useNavigate } from 'react-router-dom';
import apiClient from "../../components/hooks-personaliser/apiClient";
import "./participant.css";
import { faHome, faSignOutAlt } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

const { Text } = Typography;

export const HeaderParticipant = ({ theme, onToggleSidebar, sidebarCollapsed }) => {
  const { user, logout } = useContext(UserContext);
  const [avatarUrl, setAvatarUrl] = useState(null);
  const navigate = useNavigate();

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
      const fullUrl = getFullImageUrl(user.imgUrl);
      setAvatarUrl(fullUrl);
      // If you need to handle authentication for the image URL:
      apiClient.get(user.imgUrl, { responseType: 'blob' })
        .then(response => {
          const url = URL.createObjectURL(response.data);
          setAvatarUrl(url);
        })
        .catch(error => {
          console.error("Error loading avatar:", error);
          setAvatarUrl(null);
        });
    }
  }, [user]);

  const getInitials = () => {
    if (!user?.nomEtPrenom) return user?.email?.charAt(0).toUpperCase() || 'U';
    const names = user.nomEtPrenom.split(' ');
    return names.slice(0, 2).map(name => name[0]).join('').toUpperCase();
  };

  const handleProfileClick = () => {
    navigate("/user-dashboard/profil", { state: { role: user.role, refresh: true } });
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

  // Fixed handleImageError
  const handleImageError = (e) => {
    if (!e || !e.target) {
      console.warn('Image error occurred without event data');
      return;
    }
    e.target.src = ""; // Clear the src to show the initials
    e.target.onerror = null; // Prevent infinite loop
  };

  return (
    <header className={`participant-header ${theme}`}>
      <div className="header-left">
        <div className="logo-container">
          <img src="/img/logo-final-esprit.png" alt="Esprit Entreprise" className="header-logo" />
          <span className="welcome-text">
            Welcome {user?.nomEtPrenom || user?.email?.split('@')[0]}
          </span>
        </div>
      </div>

      <div className="header-center">
        <Input
          placeholder="Search posts..."
          prefix={<SearchOutlined />}
          className={`search-input ${theme}`}
          allowClear
        />
      </div>

      <div className="header-right">
        <Space size="middle" align="center">
          <Dropdown overlay={menu} trigger={['click']} placement="bottomRight">
            <div className="user-profile">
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
                className="header-avatar"
                onError={handleImageError}
              >
                {getInitials()}
              </Avatar>
              <div className="user-info">
                <Text strong className={`user-name ${theme}`}>
                  {user?.nomEtPrenom || user?.email?.split('@')[0]}
                </Text>
                <Text type="secondary" className={`user-role ${theme}`}>
                  {user?.role?.replace('_', ' ')}
                </Text>
              </div>
            </div>
          </Dropdown>

          <Tooltip title="Home">
            <Button
              type="text"
              icon={<FontAwesomeIcon icon={faHome} size="lg" />}
              className="header-button"
              onClick={() => navigate("/")}
            />
          </Tooltip>

          <Tooltip title="Logout">
            <Button
              type="text"
              icon={<FontAwesomeIcon icon={faSignOutAlt} size="lg" />}
              className="header-button"
              onClick={logout}
            />
          </Tooltip>
        </Space>
      </div>
    </header>
  );
};