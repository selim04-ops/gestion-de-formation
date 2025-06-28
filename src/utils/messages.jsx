
export const getErrorMessage = (error) => {
    if (error === "User is not active") {
      return "Votre compte est inactif. Veuillez contacter l'administrateur.";
    }
    if (error === "Invalid email or password") {
      return "Email ou mot de passe incorrect.";
    }
    return error || "Une erreur s'est produite. Veuillez réessayer.";
  };
  
  /**
   * Determines the appropriate dashboard path based on the user's role.
   * @param {string} role - The user's role (e.g., "SUPER_ADMIN", "ADMIN", "FORMATEUR", "PARTICIPANT").
   * @returns {string} - The path to the corresponding dashboard.
   */

  export const getDashboardPath = (role) => {
    if (!role) return '/';
    if (["SUPER_ADMIN", "ADMIN"].includes(role)) {
      return "/admin-dashboard";
    }
    if (["PARTICIPANT", "FORMATEUR"].includes(role)) {
      return "/user-dashboard";
    }

    

    return "/formateur-dashboard"; // Default for PARTICIPANT or other roles
  };
  
  export const getDashboardLabel = (role) => {
    if (!role) return '/';
    if (["SUPER_ADMIN", "ADMIN"].includes(role)) {
      return "Admin Dashboard";
    }
    if (role === "FORMATEUR") {
      return "Formateur Dashboard";
    }
    return "User Dashboard"; // Default for PARTICIPANT or other roles
  };


  /*if (role === "FORMATEUR") {
      return "/formateur-dashboard";
    }*/