import { useRef, useState } from "react"; // Ajout de useRef
import { useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faFacebook, faGoogle } from "@fortawesome/free-brands-svg-icons";
import { useUser } from "../context/UserContext";
import { usePopup } from "../context/PopupContext";
import CloseButton from "./reusable-button/CloseButton";
import { useEscapeKey } from "./hooks-personaliser/useEscapeKey"; // Ajouté
import { useOutsideClick } from "./hooks-personaliser/useOutsideClick"; // Ajouté
import { getDashboardPath } from "../utils/messages";

import "./auth.css";
import apiClient from "./hooks-personaliser/apiClient";

const Login = ({ onClose, onSuccess, onSwitch, onSwitchRegister }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { fetchUserDetails } = useUser();
  const { showPopup } = usePopup();
  const navigate = useNavigate();
  const modalRef = useRef(null); // Ajouté

  useOutsideClick(modalRef, onClose); // Ajouté
  useEscapeKey(onClose); // Ajouté

  const validateForm = () => {
    if (!email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) return "Email invalide.";
    if (password.length < 3) return "Mot de passe trop court.";
    return null;
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    setError("");
    try {
      // 1. Login request
      const loginResponse = await apiClient.post("/api/auth/login",
        { email, password }
      );

      const user = await fetchUserDetails(true);
      console.log("User details:", user); // Debug log

      if (!user || !user.role) {
        throw new Error("Failed to fetch user details");
      }

      // 3. Prepare redirect path
      const redirectPath = sessionStorage.getItem('redirectAfterLogin') ||
        getDashboardPath(user.role);

      // 4. Close popup FIRST
      if (onClose) {
        onClose();
      }

      // 5. Show welcome message
      showPopup(`Bienvenue, ${user.nomEtPrenom || 'Utilisateur'}!`);

      // 6. Navigate to dashboard
      navigate(redirectPath);

    } catch (err) {
      console.error("Login error:", err); // Debug log
      const errorMessage = err.response?.data?.message ||
        err.message ||
        "Échec de la connexion. Veuillez réessayer.";
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleOAuthRedirect = (provider) => {
    sessionStorage.setItem('preAuthPath', JSON.stringify({
      path: window.location.pathname,
      search: window.location.search,
      timestamp: Date.now()
    }));
    const baseUrl = apiClient.defaults?.baseURL || process.env.REACT_APP_API_URL;
    window.location.href = `${baseUrl}/oauth2/authorization/${provider}`;
  };

  return (
    <div className="modal-container" tabIndex={0} role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div className="modal-content" ref={modalRef}>
        <CloseButton onClick={onClose} ariaLabel="Fermer la fenêtre de connexion" />

        <h3 id="modal-title">Se connecter/S'inscrire</h3>

        <form onSubmit={handleLogin}>
          <input
            type="text"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            type="password"
            placeholder="Mot de passe"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {error && <p className="error-message">{error}</p>}
          <button type="submit" disabled={loading}>
            {loading ? "Chargement..." : "Se connecter"}
          </button>
        </form>

        <p onClick={onSwitch} className="forgot-password">
          Mot de passe oublié?
        </p>
        <p onClick={onSwitchRegister} className="switch-auth">
          Pas encore inscrit? S'inscrire
        </p>

        <p className="p-popup">Ou continuez avec d'autres moyens</p>

        <div className="social-login">
          <button
            className="facebook"
            onClick={() => handleOAuthRedirect('facebook')}
            disabled={loading}
          >
            <FontAwesomeIcon icon={faFacebook} /> Facebook
          </button>
          <button
            className="google"
            onClick={() => handleOAuthRedirect('google')}
            disabled={loading}
          >
            <FontAwesomeIcon icon={faGoogle} /> Google
          </button>
        </div>
      </div>
    </div>
  );
};

export default Login;