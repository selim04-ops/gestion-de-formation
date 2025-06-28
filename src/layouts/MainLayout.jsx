import React from "react";
import { Navigation } from "../components/navigation";
import { useLocation } from "react-router-dom";

const MainLayout = ({ children }) => {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const sessionExpired = params.get("sessionExpired");
  
  return (
    <>
      <div>      
        {sessionExpired && (
          <div className="session-expired-notification">
            Your session has expired. Please log in again.
          </div>
        )}
      </div>
      <Navigation />
      <main>{children}</main>
    </>
  );
};

export default MainLayout;