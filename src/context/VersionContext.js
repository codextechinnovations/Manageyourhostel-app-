import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import NewVersionModal from "../components/NewVersionModal";
import { checkForUpdate } from "../services/versionApi";

const VersionContext = createContext(null);

export const VersionProvider = ({ children }) => {
  const [updateInfo, setUpdateInfo] = useState(null);
  const [dismissed, setDismissed] = useState(false);
  const lastCheckRef = useRef(0);

  const runCheck = useCallback(async () => {
    const info = await checkForUpdate();
    if (info) {
      setUpdateInfo(info);
      setDismissed(false);
    } else {
      setUpdateInfo(null);
    }
  }, []);

  useEffect(() => {
    const initial = setTimeout(() => {
      runCheck();
    }, 1500);
    return () => clearTimeout(initial);
  }, [runCheck]);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state !== "active") return;
      const now = Date.now();
      if (now - lastCheckRef.current < 5 * 60 * 1000) return;
      lastCheckRef.current = now;
      runCheck();
    });
    return () => sub.remove();
  }, [runCheck]);

  const dismiss = () => setDismissed(true);

  return (
    <VersionContext.Provider value={{ updateInfo, runCheck, dismiss }}>
      {children}
      {updateInfo && !dismissed ? (
        <NewVersionModal
          info={updateInfo}
          onClose={() => {
            if (updateInfo.force) return;
            dismiss();
          }}
        />
      ) : null}
    </VersionContext.Provider>
  );
};

export const useVersion = () => {
  const ctx = useContext(VersionContext);
  if (!ctx) return { updateInfo: null, runCheck: async () => {}, dismiss: () => {} };
  return ctx;
};
