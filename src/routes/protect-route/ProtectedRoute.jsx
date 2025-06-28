import React, { useContext, useEffect, useRef } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { UserContext } from "../../context/UserContext";
import { LoadingSpinner } from "../../components/LoadingSpinner";
import { usePopup } from "../../context/PopupContext";
import Login from "../../components/Login";

export const ProtectedRoute = ({ children, requiredRole }) => {
  const location = useLocation();
  const { user, isAuthenticated, loading, fetchUserDetails } = useContext(UserContext);
  const { showPopupComponent, hidePopup } = usePopup();
  const hasShownPopup = useRef(false); // Pour éviter les appels multiples

  useEffect(() => {
    if (!loading && !isAuthenticated && !hasShownPopup.current) {
      const revalidateSession = async () => {
        try {
          await fetchUserDetails();
        } catch (error) {
          console.error("Session revalidation failed:", error);
          hasShownPopup.current = true;
          
          const fullPath = location.pathname + location.search;
          if (location.pathname !== "/") {
            sessionStorage.setItem('redirectAfterLogin', fullPath);
          }
          
          showPopupComponent(Login, {
            onSuccess: () => {
              hidePopup();
              // No reload needed - state will update automatically
            },
            onClose: () => {
              hidePopup();
              Navigate("/");
            }
          });
        }
      };
      revalidateSession();
    }
  }, [fetchUserDetails, loading, isAuthenticated, location]);
  if (loading) return <LoadingSpinner fullPage />;

  if (!isAuthenticated || !user) {
    return <Navigate to="/" replace state={{ from: location }} />;
  }

  // Vérification des rôles avec gestion des sous-routes admin
  if (requiredRole) {
    const basePath = location.pathname.split('/')[1];
    const isAdminRoute = basePath === 'admin-dashboard';
    
    if (isAdminRoute) {
      const subRoute = location.pathname.split('/')[2];
      const validSubRoutes = ['users', 'formations', 'fil-actualite', 'SessionEvent', 'promotions', 'suivre-paiement', 'profil', 'SessionEvents', 'landing-page' ]; // Ajoutez toutes les sous-routes valides
      
      // Vérifiez d'abord le rôle
      if (requiredRole && !requiredRole.includes(user.role)) {
        return <Navigate to="/unauthorized" replace />;
      }
      
      // Ensuite vérifiez la sous-route si elle existe
      if (subRoute && !validSubRoutes.includes(subRoute)) {
        return <Navigate to="/unauthorized" replace />;
      }
    } else if (!requiredRole.includes(user.role)) {
      return <Navigate to="/unauthorized" replace />;
    }
  }

  return children;
};