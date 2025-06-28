import React, { useRef, useState } from "react";
import "./auth.css";
import CloseButton from "./reusable-button/CloseButton";
import { useEscapeKey } from "./hooks-personaliser/useEscapeKey";
import { useOutsideClick } from "./hooks-personaliser/useOutsideClick";
import apiClient from "./hooks-personaliser/apiClient";

const ForgotPassword = ({ onClose, onSwitchRegister, onSwitchLogin }) => {
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const [step, setStep] = useState(1);
  const [success, setSuccess] = useState("");
  const modalRef = useRef(null);

  const validateEmail = () => {
    if (!email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) {
      setError("Email invalide.");
      return false;
    }
    return true;
  };

  const validatePasswords = () => {
    if (newPassword !== confirmPassword) {
      setError("Les mots de passe ne correspondent pas.");
      return false;
    }
    if (newPassword.length < 6) {
      setError("Le mot de passe doit contenir au moins 6 caractères.");
      return false;
    }
    return true;
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setError("");
    if (!validateEmail()) return;

    try {
      await apiClient.post("/api/auth/forgot-password", { email });
      setStep(2);
      setSuccess("Un code de réinitialisation a été envoyé à votre email.");
    } catch (err) {
      handleApiError(err);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError("");
    if (!validatePasswords() || !token) {
      if (!token) setError("Le code de réinitialisation est requis.");
      return;
    }

    try {
      await apiClient.post("/api/auth/reset-password", {
        token,
        newpassword: newPassword
      });
      setSuccess("Mot de passe réinitialisé avec succès!");
      setTimeout(() => {
        onClose();
        onSwitchLogin();
      }, 2000);
    } catch (err) {
      handleApiError(err);
    }
  };

  const handleApiError = (err) => {
    const errorMap = {
      400: "Requête invalide",
      404: "Aucun compte associé à cet email",
      500: "Erreur serveur"
    };
    setError(err.response?.data?.message || errorMap[err.response?.status] || "Erreur inattendue");
  };

  useOutsideClick(modalRef, onClose);
  useEscapeKey(onClose);

  return (
    <div className="modal-container" tabIndex={0} role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div className="modal-content" ref={modalRef}>
        <CloseButton onClick={onClose} ariaLabel="Fermer la fenêtre de réinitialisation" />

        {step === 1 ? (
          <>
            <h3>Mot de passe oublié</h3>
            <p>Entrez votre adresse email pour recevoir un code de réinitialisation :</p>

            <form onSubmit={handleForgotPassword}>
              <input 
                type="email" 
                placeholder="Email" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                required
              />

              {error && <p className="error-message">{error}</p>}
              <button type="submit">Envoyer le code</button>
            </form>
          </>
        ) : (
          <>
            <h3>Réinitialiser votre mot de passe</h3>
            {success && <p className="success-message">{success}</p>}

            <form onSubmit={handleResetPassword}>
              <input
                type="password"
                placeholder="Nouveau mot de passe"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
              
              <input
                type="password"
                placeholder="Confirmer le mot de passe"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
              
              <input
                type="text"
                placeholder="Code de réinitialisation"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                required
              />

              {error && <p className="error-message">{error}</p>}
              <button type="submit">Réinitialiser le mot de passe</button>
            </form>
          </>
        )}

        <p onClick={onSwitchRegister} className="switch-auth">S'inscrire</p>
        <p onClick={onSwitchLogin} className="switch-auth">Se connecter</p>
      </div>
    </div>
  );
};

export default ForgotPassword;