// utils/urlUtils.js
import { createSearchParams } from 'react-router-dom';

/**
 * Handles OAuth redirect query parameters and navigates appropriately
 * @param {Function} navigate - React Router's navigate function
 * @param {Function} showPopup - Function to display popup messages
 */
export const handleQueryParams = (navigate, showPopup) => {
  const queryParams = new URLSearchParams(window.location.search);
  const error = queryParams.get("error");

  if (error === "user_inactive") {
    showPopup("Votre compte est inactif. Veuillez contacter l'administrateur.");
  } else if (error === "oauth_failed") {
    showPopup("La connexion via OAuth2 a échoué. Veuillez réessayer.");
  }

  // Clean the URL while maintaining any other needed state
  navigate({
    pathname: "/",
    search: createSearchParams({}).toString()
  }, {
    replace: true,
    state: {} // preserve any existing state if needed
  });
};