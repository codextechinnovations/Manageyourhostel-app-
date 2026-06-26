import { createRef } from "react";

const alertModalRef = createRef();

export const setAlertModalRef = (ref) => {
  alertModalRef.current = ref;
};

export const showAlert = (title, message, buttons = [{ text: "OK" }]) => {
  if (alertModalRef.current?.show) {
    alertModalRef.current.show(title, message, buttons);
  } else {
    // Fallback to console if modal ref is not mounted yet
    console.log("AlertModal not mounted:", title, message);
  }
};

export const hideAlert = () => {
  if (alertModalRef.current?.hide) {
    alertModalRef.current.hide();
  }
};

export default { showAlert, hideAlert };
