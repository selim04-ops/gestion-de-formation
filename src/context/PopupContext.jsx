import React, { createContext, useState, useContext, useCallback } from "react";

export const PopupContext = createContext();

export const usePopup = () => {
  const context = useContext(PopupContext);
  if (!context) {
    throw new Error('usePopup must be used within a PopupProvider');
  }
  return context;
};

export const PopupProvider = ({ children }) => {
  const [popupContent, setPopupContent] = useState(null);
  const [popupConfig, setPopupConfig] = useState({});

  const hidePopup = useCallback(() => {
    setPopupContent(null);
    setPopupConfig({});
  }, []);

  const showPopup = useCallback((message, config = {}) => {
    setPopupContent(message);
    setPopupConfig({
      ...config,
      isComponent: false
    });
    
    if (config.timeout !== false) {
      setTimeout(() => hidePopup(), config.timeout || 3000);
    }
  }, [hidePopup]);

  const showPopupComponent = useCallback((Component, componentProps = {}, config = {}) => {
    setPopupContent(() => (
      <Component {...componentProps} onClose={hidePopup} />
    ));
    setPopupConfig({
      ...config,
      isComponent: true
    });
  }, [hidePopup]);

  const contextValue = {
    popupContent,
    popupConfig,
    showPopup,
    showPopupComponent,
    hidePopup
  };

  return (
    <PopupContext.Provider value={contextValue}>
      {children}
      {/* Global popup container */}
      {popupConfig.isComponent ? (
        <div className="global-popup-overlay">
          {popupContent}
        </div>
      ) : popupContent && (
        <div className="global-message-popup">
          {popupContent}
        </div>
      )}
    </PopupContext.Provider>
  );
};