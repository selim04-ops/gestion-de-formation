// components/participant/SidebarParticipant.js
import React, { useState } from "react";
import { Menu, Switch, Button } from "antd";
import { useLocation, useNavigate } from 'react-router-dom';
import {
  FileTextOutlined,
  UserOutlined,
  BookOutlined,
  DownOutlined,
  UpOutlined,
  MoonOutlined,
  SunOutlined,
  MenuOutlined,
  MenuFoldOutlined
} from "@ant-design/icons";
import "./participant.css";

//const { SubMenu } = Menu;

export const SidebarParticipant = ({ theme, collapsed, onThemeChange, onToggleSidebar, user }) => {
  const [formationOpen, setFormationOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const toggleFormation = () => {
    setFormationOpen(!formationOpen);
  };

  const handleNavigation = (path) => {
    navigate(path, { state: { refresh: true } });
  };

  const menuItems = [
    {
      key: "1",
      icon: <FileTextOutlined />,
      label: "File d'actualité",
      onClick: () => handleNavigation("/user-dashboard"),
    },
    {
      key: "2",
      icon: <UserOutlined />,
      label: "Profil",
      onClick: () => handleNavigation("/user-dashboard/profil"),
    },
    {
      key: "sub1",
      icon: <BookOutlined />,
      label: "Formation",
      onTitleClick: toggleFormation,
      expandIcon: collapsed ? (formationOpen ? <UpOutlined /> : <DownOutlined />) : null,
      children: [
        {
          key: "1-1",
          label: "Toutes les formations",
          onClick: () => handleNavigation("/user-dashboard/formation"),
        },
        {
          key: "1-2",
          label: "Session/Event",
          onClick: () => handleNavigation("/user-dashboard/SessionEvents"),
        },
      ],
    },
  ];

  return (
    <aside className={`participant-sidebar ${theme} ${collapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-header">
        <Button 
          type="text" 
          icon={collapsed ? <MenuOutlined /> : <MenuFoldOutlined />}
          onClick={onToggleSidebar}
          className="sidebar-toggle-button"
        />
      </div>
      
      <Menu 
        theme={theme === "dark" ? "dark" : "light"} 
        mode="inline"
        inlineCollapsed={collapsed}
        selectedKeys={[location.pathname]}
        items={menuItems}
      />
      
      {!collapsed && (
        <div className="theme-switcher">
          <Switch
            checkedChildren={<MoonOutlined />}
            unCheckedChildren={<SunOutlined style={{ color: '#faad14' }} />}
            checked={theme === 'dark'}
            onChange={onThemeChange}
          />
          <span className="theme-label">
            {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
          </span>
        </div>
      )}
    </aside>
  );
};