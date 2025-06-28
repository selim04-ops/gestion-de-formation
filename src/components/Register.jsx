import { useRef, useState } from "react";
import "./auth.css";
import CloseButton from "./reusable-button/CloseButton";
import { useEscapeKey } from "./hooks-personaliser/useEscapeKey";
import { useOutsideClick } from "./hooks-personaliser/useOutsideClick";
import apiClient from "./hooks-personaliser/apiClient";

const Register = ({ onClose, onSwitchLogin }) => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const modalRef = useRef(null);

  const validateForm = () => {
    if (!formData.email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) return "Email invalide.";
    if (
      formData.password.length < 8 ||
      !/\d/.test(formData.password) ||
      !/[!@#$%^&*]/.test(formData.password)
    )
      return "Mot de passe doit contenir 8 caractères, un nombre et un caractère spécial.";
    if (formData.password !== formData.confirmPassword)
      return "Les mots de passe ne correspondent pas.";
    return null;
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    const validationError = validateForm();
    if (validationError) return setError(validationError);

    setLoading(true);
    try {
      await apiClient.post("/api/auth/enregistrer", formData);
      alert("Inscription réussie, vérifiez votre email.");
      setIsVerifying(true);
    } catch (err) {
      setError(err.response?.data?.message || "Une erreur est survenue, veuillez réessayer.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyEmail = async (e) => {
    e.preventDefault();
    if (!verificationCode) {
      setError("Veuillez entrer le code de vérification.");
      return;
    }

    setLoading(true);
    try {
      const response = await apiClient.post("/api/auth/verify-email", {
        email: formData.email,
        code: verificationCode,
      });

      if (response.data === true) {
        alert("Email vérifié avec succès ! Veuillez vous connecter.");
        onClose();
      } else {
        setError("Échec de la vérification : code invalide ou expiré.");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Une erreur est survenue lors de la vérification.");
    } finally {
      setLoading(false);
    }
  };

  useOutsideClick(modalRef, onClose);
  useEscapeKey(onClose);

  return (
    <div className="modal-container" tabIndex={0} role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div className="modal-content" ref={modalRef}>
        <CloseButton onClick={onClose} ariaLabel="Fermer la fenêtre d'inscription" />

        <h3 id="modal-title">{isVerifying ? "Vérification de l'email" : "Inscription"}</h3>

        {isVerifying ? (
          <form onSubmit={handleVerifyEmail}>
            <input
              type="text"
              placeholder="Code de vérification"
              value={verificationCode}
              onChange={(e) => setVerificationCode(e.target.value)}
            />
            {error && <p className="error-message">{error}</p>}
            <button type="submit" disabled={loading}>
              {loading ? "Vérification..." : "VÉRIFIER"}
            </button>
            <p onClick={() => setIsVerifying(false)} className="switch-auth">
              Retour à l'inscription
            </p>
          </form>
        ) : (
          <form onSubmit={handleRegister}>
            <input
              type="text"
              placeholder="Nom complet"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
            />
            <input
              type="text"
              placeholder="Email"
              value={formData.email}
              onChange={(e) => setFormData({...formData, email: e.target.value})}
            />
            <input
              type="password"
              placeholder="Mot de passe"
              value={formData.password}
              onChange={(e) => setFormData({...formData, password: e.target.value})}
            />
            <input
              type="password"
              placeholder="Confirmer le mot de passe"
              value={formData.confirmPassword}
              onChange={(e) => setFormData({...formData, confirmPassword: e.target.value})}
            />

            {error && <p className="error-message">{error}</p>}
            <button type="submit" disabled={loading}>
              {loading ? "Chargement..." : "S'INSCRIRE"}
            </button>
          </form>
        )}

        {!isVerifying && (
          <p onClick={onSwitchLogin} className="switch-auth">
            Déjà un compte? Se connecter
          </p>
        )}
      </div>
    </div>
  );
};

export default Register;