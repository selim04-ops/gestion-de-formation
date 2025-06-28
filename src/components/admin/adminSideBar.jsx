import React, { useState } from "react";
import { Menu, Switch } from "antd";
import {
  UserOutlined,
  TeamOutlined,
  VideoCameraOutlined,
  SettingOutlined,
  AppstoreOutlined,
  FileTextOutlined,
  DollarOutlined,
  ProfileOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined
} from "@ant-design/icons";
import { useNavigate } from 'react-router-dom';
import "./sidebar.css";

export const Sidebar = ({ theme, onThemeChange, user }) => {
  const [collapsed, setCollapsed] = useState(false);
  const [openKeys, setOpenKeys] = useState(["sub1"]);
  const navigate = useNavigate();

  const toggleCollapsed = () => {
    setCollapsed(!collapsed);
    if (collapsed) {
      setOpenKeys(["sub1"]); // Reopen default submenu when expanding
    } else {
      setOpenKeys([]); // Close all submenus when collapsing
    }
  };

  const handleNavigation = (path, role = user.role) => {
    navigate(path, { state: { role, refresh: true } });
  };

  const onOpenChange = (keys) => {
    const latestOpenKey = keys.find(key => openKeys.indexOf(key) === -1);
    setOpenKeys(latestOpenKey ? [latestOpenKey] : []);
  };

 const menuItems = [
    {
      key: "1",
      icon: <AppstoreOutlined />,
      label: "Admin Dashboard",
      onClick: () => handleNavigation("/admin-dashboard"),
    },
    {
      key: "2",
      icon: <ProfileOutlined />,
      label: "Profil",
      onClick: () => handleNavigation("/admin-dashboard/profil"),
    },
    {
      key: "3",
      icon: <FileTextOutlined />,
      label: "Fil D'actualité",
      onClick: () => handleNavigation("/admin-dashboard/fil-actualite"),
    },
    {
      key: "4",
      icon: <DollarOutlined />,
      label: "Suivre Paiement",
      onClick: () => handleNavigation("/admin-dashboard/suivre-paiement"),
    },
    {
      key: "sub1",
      icon: <UserOutlined />,
      label: "User Management",
      children: [
        ...(user.role === "SUPER_ADMIN"
          ? [
            {
              key: "1-1",
              label: "Admins",
              onClick: () => handleNavigation("/admin-dashboard/users/admins", "ADMIN"),
            },
          ]
          : []),
        {
          key: "1-2",
          label: "Participants",
          onClick: () => handleNavigation("/admin-dashboard/users/participants", "PARTICIPANT"),
        },
        {
          key: "1-3",
          label: "Formateurs",
          onClick: () => handleNavigation("/admin-dashboard/users/formateurs", "FORMATEUR"),
        },
      ],
    },
    {
      key: "sub2",
      icon: <TeamOutlined />,
      label: "Formation Management",
      children: [
        {
          key: "2-1",
          label: "Formations",
          onClick: () => handleNavigation("/admin-dashboard/formations"),
        },
        {
          key: "2-2",
          label: "SessionEvent",
          onClick: () => handleNavigation("/admin-dashboard/SessionEvent"),
        },

      ],
    },
    ...(user.role === "SUPER_ADMIN"
      ? [
        {
          key: "sub3",
          icon: <VideoCameraOutlined />,
          label: "Landing Page Management",
          children: [
            {
              key: "3-1",
              label: "Manage Content",
              onClick: () => handleNavigation("/admin-dashboard/landing-page")
            }
          ],
        },
      ]
      : []),
    ...(user.role === "SUPER_ADMIN"
      ? [
        {
          key: "5",
          icon: <SettingOutlined />,
          label: "Settings",
        },
      ]
      : []),
  ];

  return (
    <div className={`sidebar-container ${theme} ${collapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-header">
        {!collapsed && <div className="sidebar-title">Admin Panel</div>}
        <button className="collapse-btn" onClick={toggleCollapsed}>
          {collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
        </button>
      </div>

      <div className="theme-toggle">
        <Switch
          checked={theme === "dark"}
          onChange={onThemeChange}
          checkedChildren="🌙"
          unCheckedChildren="☀️"
        />
      </div>

      <div className="menu-container">
        <Menu
          theme={theme}
          mode="inline"
          openKeys={openKeys}
          onOpenChange={onOpenChange}
          inlineCollapsed={collapsed}
          items={menuItems}
          className="sidebar-menu"
        />
      </div>
    </div>
  );
};