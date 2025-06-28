import React, { useContext, useEffect, useState } from "react";
import { HeaderParticipant } from "../components/participant/HeaderParticipant";
import { SidebarParticipant } from "../components/participant/SidebarParticipant";
import "../components/participant/participant.css";
import { UserContext } from "../context/UserContext";
import { Outlet } from "react-router-dom";  // Add this

export const ParticipantLayout = () => {
    const { user } = useContext(UserContext);
    const [theme, setTheme] = useState("light");
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [loading, setLoading] = useState(true);

    const changeTheme = (checked) => {
        setTheme(checked ? "dark" : "light");
    };

    const toggleSidebar = () => {
        setSidebarCollapsed(!sidebarCollapsed);
    };
    useEffect(() => {
        if (user?.role) {
            setLoading(false);
        }
    }, [user]);

    if (loading) return <div>Loading...</div>;

    return (
        <div className={`dashboard-container ${theme}`}>
            <HeaderParticipant theme={theme} sidebarCollapsed={sidebarCollapsed} />
            <div className="dashboard-body">
                <SidebarParticipant
                    theme={theme}
                    onThemeChange={changeTheme}
                    collapsed={sidebarCollapsed}
                    onToggleSidebar={toggleSidebar}
                />
                <main className={`dashboard-content ${theme} ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
                    <Outlet />
                </main>
            </div>
        </div>
    );
};