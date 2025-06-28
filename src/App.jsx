import React, { useContext, useEffect, useState } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import JsonData from "./data/data.json";
import { DashboardLayout } from "./layouts/DashboardLayout";
import LandingPageRoute from "./routes/LandingPageRoute";
import { OAuthRedirectHandler } from "./routes/OAuthRedirectHandler";
import { GlobalPopup } from "./components/GlobalPopup";
import { ProtectedRoute } from "./routes/protect-route/ProtectedRoute";
import { ParticipantLayout } from "./layouts/ParticipantLayout";
import { DashboardParticipantContent } from "./components/participant/DashboardParticipantContent";
import { UserContext } from "./context/UserContext";
import { AdminDashboard } from "./components/admin/AdminDashboard";
import { Users } from "./components/admin/Users";
import Formations from "./components/admin/Formations";
import AllFormations from "./components/participant/AllFormations";
import Payment from "./components/admin/Payment";
import { NotificationProvider } from "./context/NotificationContext";
import ProfilContent from "./components/ProfilContent";
import SessionEvent from "./components/admin/SessionEvent";
import SessionEventsParticipant from "./components/participant/SessionEventsParticipant";
import { fetchLandingPageData } from "./context/landingPageService";
import AdminLandingPage from "./components/admin/AdminLandingPage";
import { message } from "antd";

const RouteChangeLogger = () => {
  const location = useLocation();
  const { fetchUserDetails } = useContext(UserContext);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetchUserDetails();
        if (response.status === 200) {
          console.log("User data fetched:", response.data);
        }
      } catch (error) {
        console.error("Error fetching user details:",
          error.response?.data?.message || error.message
        );
      }
    };

    fetchData();
  }, [location.pathname, fetchUserDetails]);

  return null;
};

const App = () => {
  const [landingPageData, setLandingPageData] = useState(JsonData); // Initialize with static data
  const location = useLocation();
  const { user } = useContext(UserContext);

  useEffect(() => {
    const loadData = async () => {
      try {
        const data = await fetchLandingPageData();
        if (Object.keys(data).length !== 8) {
          setLandingPageData(JsonData);
         // message.warning("No data found, using static data instead.");
        }else {
        setLandingPageData(data);}
      } catch (error) {
        console.error('Failed to load landing page data:', error);
        // Already falls back to static data in fetchLandingPageData
      }
    };
    loadData();
  }, []);

  useEffect(() => {
    console.log("Route changed to:", location.pathname);
  }, [location]);
  return (
    <div>
      <NotificationProvider>
        <GlobalPopup />
        <RouteChangeLogger />
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPageRoute landingPageData={landingPageData} />} />
          <Route path="/oauth2-redirect" element={<OAuthRedirectHandler />} />

          {/* Admin Dashboard Routes */}
          <Route path="/admin-dashboard/*" element={
            <ProtectedRoute requiredRole={["ADMIN", "SUPER_ADMIN"]}>
              <DashboardLayout />
            </ProtectedRoute>
          }>
            <Route index element={<AdminDashboard user={user} />} />
            <Route path="profil" element={<ProfilContent user={user} />} />
            <Route path="fil-actualite" element={<DashboardParticipantContent user={user} />} />
            <Route path="suivre-paiement" element={<Payment user={user} />} />
            <Route path="users/admins" element={<Users type="admins" />} />
            <Route path="users/participants" element={<Users type="participants" />} />
            <Route path="users/formateurs" element={<Users type="formateurs" />} />
            <Route path="formations" element={<Formations user={user} />} />
            <Route path="SessionEvent" element={<SessionEvent user={user} />} />
            <Route path="landing-page" element={<AdminLandingPage user={user} />} />



            </Route>

          {/* User Dashboard Routes */}
          <Route path="/user-dashboard/*" element={
            <ProtectedRoute requiredRole={["PARTICIPANT", "FORMATEUR"]}>
              <ParticipantLayout />
            </ProtectedRoute>
          }>
            <Route index element={<DashboardParticipantContent user={user} />} />
            <Route path="profil" element={<ProfilContent user={user} />} />
            <Route path="formation" element={<AllFormations user={user} />} />
            <Route path="SessionEvents" element={<SessionEventsParticipant user={user} />} />

          </Route>

          {/* Fallback Route */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </NotificationProvider>

    </div>
  );
};

export default App;