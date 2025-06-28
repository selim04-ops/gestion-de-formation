import { useState, useRef, useEffect } from "react";
import { Link as RouterLink } from "react-router-dom";
import { Link as ScrollLink } from "react-scroll";
import { useUser } from "../context/UserContext";
import { usePopup } from "../context/PopupContext";
import { getDashboardPath } from "../utils/messages";
import Login from "./Login";
import Register from "./Register";
import ForgotPassword from "./ForgotPassword";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faHome, faSignOutAlt } from "@fortawesome/free-solid-svg-icons";
import apiClient from "./hooks-personaliser/apiClient";

export const Navigation = () => {
  const { user, isAuthenticated, loading, logout } = useUser();
  const { showPopup, showPopupComponent } = usePopup();
  const [isDropdownVisible, setIsDropdownVisible] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState(null);
  const dropdownRef = useRef(null);

  const toggleDropdown = () => setIsDropdownVisible(prev => !prev);

  const getFullImageUrl = (url) => {
    if (!url) return null;
    if (url.startsWith('http') || url.startsWith('data:')) {
      return url;
    }
    const baseUrl = apiClient.defaults?.baseURL || process.env.REACT_APP_API_URL;
    return `${baseUrl}${url.startsWith('/') ? '' : '/'}${url}`;
  };

  useEffect(() => {
    if (user?.imgUrl) {
      setAvatarUrl(getFullImageUrl(user.imgUrl));
    }
  }, [user]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownVisible(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLoginClick = () => {
    showPopupComponent(Login, {
      onSuccess: () => {
        showPopup(`Bienvenue, ${user?.nomEtPrenom || 'Utilisateur'}!`);
      },
      onSwitchRegister: () => showPopupComponent(Register, {
        onSwitchLogin: handleLoginClick
      }),
      onSwitch: () => {
        showPopupComponent(ForgotPassword, {
          onSwitchLogin: handleLoginClick,
          onSwitchRegister: () => showPopupComponent(Register, {
            onSwitchLogin: handleLoginClick
          })
        });
      }
    });
  };

  const handleRegisterClick = () => {
    showPopupComponent(Register, {
      onSwitchLogin: handleLoginClick
    });
  };

  const handleLogout = async () => {
    try {
      await logout();
      setAvatarUrl(null);
      showPopup("Déconnexion réussie");
    } catch (error) {
      showPopup("Échec de la déconnexion");
    }
  };

  const getInitials = () => {
    if (!user?.nomEtPrenom) return user?.email?.charAt(0).toUpperCase() || 'U';
    const names = user.nomEtPrenom.split(' ');
    return names.slice(0, 2).map(name => name[0]).join('').toUpperCase();
  };

  return (
    <nav id="menu" className="navbar navbar-default navbar-fixed-top">
      <div className="container">
        <div className="navbar-header" marginLeft="100">
          <button
            type="button"
            className="navbar-toggle collapsed"
            data-toggle="collapse"
            data-target="#bs-example-navbar-collapse-1"
          >
            <span className="sr-only">Toggle navigation</span>
            <span className="icon-bar"></span>
            <span className="icon-bar"></span>
            <span className="icon-bar"></span>
          </button>
          <RouterLink to="/" className="navbar-brand page-scroll" onClick={() => window.scrollTo(0, 0)}>
            <div style={{ display: "flex", alignItems: "center" }}>
              <img
                src="/img/red.png"
                alt=""
                style={{
                  height: "70px",
                  marginRight: "10px", // Espacement entre les deux images
                  marginTop: "-30px"
                }}
              />
              <img
                src="/img/logo-final-esprit.png"
                alt="ESPRIT ENTREPRISE"
                style={{
                  height: "70px",
                  marginTop: "-30px"
                }}
              />
            </div>
          </RouterLink>
        </div>

        <div className="collapse navbar-collapse" id="bs-example-navbar-collapse-1">
          <ul className="nav navbar-nav" style={{ marginLeft: "100", display: "flex", alignItems: "center" }}>
            {/* Navigation Links */}
            <li>
              <ScrollLink
                to="features"
                smooth={true}
                duration={500}
                className="page-scroll"
                offset={-70}
              >
                Features
              </ScrollLink>
            </li>
            <li>
              <ScrollLink
                to="about"
                smooth={true}
                duration={500}
                className="page-scroll"
                offset={-70}
              >
                About
              </ScrollLink>
            </li>
            <li>
              <ScrollLink
                to="services"
                smooth={true}
                duration={500}
                className="page-scroll"
                offset={-70}
              >
                Services
              </ScrollLink>
            </li>
            <li>
              <ScrollLink
                to="portfolio"
                smooth={true}
                duration={500}
                className="page-scroll"
                offset={-70}
              >
                Gallery
              </ScrollLink>
            </li>
            <li>
              <ScrollLink
                to="testimonials"
                smooth={true}
                duration={500}
                className="page-scroll"
                offset={-70}
              >
                Testimonials
              </ScrollLink>
            </li>
            <li>
              <ScrollLink
                to="team"
                smooth={true}
                duration={500}
                className="page-scroll"
                offset={-70}
              >
                Team
              </ScrollLink>
            </li>
            <li>
              <ScrollLink
                to="contact"
                smooth={true}
                duration={500}
                className="page-scroll"
                offset={-70}
              >
                Contact
              </ScrollLink>
            </li>

            {/* User Section - Always shown at the end */}
            <li style={{ marginLeft: "20px" }}>
              {loading ? (
                <span>Chargement...</span>
              ) : isAuthenticated ? (
                <div className="user-nav" style={{ display: "flex", alignItems: "center" }}>
                  {/* Avatar */}
                  <div style={{
                    width: "40px",
                    height: "40px",
                    borderRadius: "50%",
                    backgroundColor: "#4a6fa5",
                    color: "white",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginRight: "10px",
                    overflow: "hidden"
                  }}>
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt="User Avatar"
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover"
                        }}
                        onError={() => setAvatarUrl(null)}
                      />
                    ) : (
                      <span style={{
                        fontSize: "16px",
                        fontWeight: "bold"
                      }}>
                        {getInitials()}
                      </span>
                    )}
                  </div>

                  {/* Home icon */}
                  <RouterLink
                    to={getDashboardPath(user.role)}
                    className="nav-link"
                    style={{ margin: "0 10px" }}
                    title="Dashboard"
                  >
                    <FontAwesomeIcon icon={faHome} size="lg" />
                  </RouterLink>

                  {/* Logout icon */}
                  <button
                    onClick={handleLogout}
                    className="logout-button"
                    aria-label="Se déconnecter"
                    style={{
                      background: "none",
                      border: "none",
                      color: "#777",
                      cursor: "pointer",
                      margin: "0 10px"
                    }}
                    title="Déconnexion"
                  >
                    <FontAwesomeIcon icon={faSignOutAlt} size="lg" />
                  </button>
                </div>
              ) : (
                <div className="nav-auth-container" ref={dropdownRef} style={{ position: "relative" }}>
                  <button
                    onClick={toggleDropdown}
                    style={{
                      background: "none",
                      border: "none",
                      padding: 0,
                      cursor: "pointer"
                    }}
                  >
                    <div style={{
                      width: "40px",
                      height: "40px",
                      borderRadius: "50%",
                      backgroundColor: "#f0f0f0",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center"
                    }}>
                      <img
                        src="/img/avatar.png"
                        alt="Menu"
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover"
                        }}
                      />
                    </div>
                  </button>

                  {isDropdownVisible && (
                    <div style={{
                      position: "absolute",
                      right: 0,
                      top: "100%",
                      backgroundColor: "white",
                      boxShadow: "0 2px 5px rgba(0,0,0,0.2)",
                      borderRadius: "4px",
                      zIndex: 1000,
                      minWidth: "150px"
                    }}>
                      <button
                        onClick={() => {
                          handleLoginClick();
                          setIsDropdownVisible(false);
                        }}
                        style={{
                          display: "block",
                          width: "100%",
                          padding: "8px 16px",
                          background: "none",
                          border: "none",
                          textAlign: "left",
                          cursor: "pointer"
                        }}
                      >
                        Se connecter
                      </button>
                      <button
                        onClick={() => {
                          handleRegisterClick();
                          setIsDropdownVisible(false);
                        }}
                        style={{
                          display: "block",
                          width: "100%",
                          padding: "8px 16px",
                          background: "none",
                          border: "none",
                          textAlign: "left",
                          cursor: "pointer"
                        }}
                      >
                        S'inscrire
                      </button>
                    </div>
                  )}
                </div>
              )}
            </li>
          </ul>
        </div>
      </div>
    </nav>
  );
};