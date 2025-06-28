import React, { useEffect } from "react";
import { useNavigate } from 'react-router-dom';
import { usePopup } from "../context/PopupContext";
import { getDashboardPath } from "../utils/messages";
import { useUser } from "../context/UserContext";

export const OAuthRedirectHandler = () => {
  const navigate = useNavigate();
  const { showPopup } = usePopup();
  const { fetchUserDetails } = useUser();

  useEffect(() => {
    const queryParams = new URLSearchParams(window.location.search);
    const error = queryParams.get("error");

    if (error === "user_inactive") {
      showPopup("Votre compte est inactif. Veuillez contacter l'administrateur.");
      navigate("/");
      return;
    }

    const handleOAuthRedirect = async () => {
      try {
        const user = await fetchUserDetails();
        console.log("User fetched successfully:", user);

        showPopup("Vous êtes connecté avec succès !");

        const dashboardPath = getDashboardPath(user.role);
        console.log("Redirecting to dashboard path:", dashboardPath);
        navigate(`${dashboardPath}?status=success`);
      } catch (error) {
        console.error("Error fetching user details during OAuth redirect:", error);
        showPopup("Votre connexion a échoué. Veuillez essayer une autre méthode.");
        navigate("/?status=error");
      }
    };

    handleOAuthRedirect();
  }, [navigate, showPopup, fetchUserDetails]); // Replaced history with navigate

  return <div>Redirection en cours...</div>;
};