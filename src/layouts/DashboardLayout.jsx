import React, { useContext, useEffect, useState } from "react";
import { Header } from "../components/admin/headerDashboards";
import { Sidebar } from "../components/admin/adminSideBar";
import "./layout.css";
import { UserContext } from "../context/UserContext";
import { Outlet } from "react-router-dom";  // Add this
import { useWebSocket } from "../components/hooks-personaliser/useWebSocket";

export const DashboardLayout = () => {
  const { user } = useContext(UserContext);
  const [theme, setTheme] = useState("light");
  const [loading, setLoading] = useState(true);
  useWebSocket(); // Initialize WebSocket connection


  const changeTheme = (checked) => {
    setTheme(checked ? "dark" : "light");
  };

  useEffect(() => {
    if (user?.role) {
      setLoading(false);
    }
  }, [user]);

  if (loading) return <div>Loading...</div>;

  return (
    <div className={`dashboard-container-content ${theme}`}>
      <Header theme={theme} />
      <div className="dashboard-body-container">
        <Sidebar theme={theme} onThemeChange={changeTheme} user={user} />
        <main className={`dashboard-content-admin ${theme}`}>
          <Outlet /> {/* Changed from Routes to Outlet */}
        </main>
      </div>
    </div>
  );
};