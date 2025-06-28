import { useState } from "react";

export const usePopup = () => {
  const [popupMessage, setPopupMessage] = useState("");

  const showPopup = (message) => {
    setPopupMessage(message);
    setTimeout(() => setPopupMessage(""), 3000); // Hide popup after 3 seconds
  };

  return { popupMessage, showPopup };
};