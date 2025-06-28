import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom"; // Added import
import { Header } from "../components/header";
import { Features } from "../components/features";
import { About } from "../components/about";
import { Services } from "../components/services";
import { Gallery } from "../components/gallery";
import { Testimonials } from "../components/testimonials";
import { Team } from "../components/Team";
import { Contact } from "../components/contact";
import MainLayout from "../layouts/MainLayout";
import "./LandingPageRoute.css";

const LandingPageRoute = ({ landingPageData }) => {
  const [showPopup, setShowPopup] = useState(false);
  const [popupMessage, setPopupMessage] = useState("");
  const location = useLocation(); // Using hook instead of window.location

  useEffect(() => {
    const queryParams = new URLSearchParams(location.search);
    const status = queryParams.get("status");
    
    if (status === "success") {
      setPopupMessage("Login successful! Welcome back.");
      setShowPopup(true);
    } else if (status === "error") {
      setPopupMessage("Login failed. Try again with another method.");
      setShowPopup(true);
    }

    const timer = status ? setTimeout(() => setShowPopup(false), 5000) : null;
    return () => clearTimeout(timer); // Cleanup timer
  }, [location.search]); // Add dependency

  return (
    <MainLayout>
      <Header data={landingPageData.Header} />
      <Features data={landingPageData.Features} />
      <About data={landingPageData.About} />
      <Services data={landingPageData.Services} />
      <Gallery data={landingPageData.Gallery} />
      <Testimonials data={landingPageData.Testimonials} />
      <Team data={landingPageData.Team} />
      <Contact data={landingPageData.Contact} />

      {showPopup && (
        <div className="custom-popup-notification" role="alert">
          <p>{popupMessage}</p>
        </div>
      )}
    </MainLayout>
  );
};

export default LandingPageRoute;