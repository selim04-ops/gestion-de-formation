import React, { useContext } from "react";
import { PopupContext } from "../context/PopupContext";

export const GlobalPopup = () => {
  const { popupMessage } = useContext(PopupContext);

  if (!popupMessage) return null;

  return (
    <div className="popup">
      <p>{popupMessage}</p>
    </div>
  );
};