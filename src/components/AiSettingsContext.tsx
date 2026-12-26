"use client";

import React, { createContext, useCallback, useContext, useState } from "react";

export type AiTestStatus = "idle" | "testing" | "connected" | "error";

interface AiSettingsContextValue {
  /** Held strictly in React memory for this browser tab session — NEVER persisted. */
  apiKey: string;
  enabled: boolean;
  testStatus: AiTestStatus;
  statusMessage: string | null;
  setApiKey: (nextKey: string) => void;
  setEnabled: (nextEnabled: boolean) => void;
  setTestFeedback: (status: AiTestStatus, message: string | null) => void;
  clearKey: () => void;
}

const AiSettingsContext = createContext<AiSettingsContextValue | null>(null);

export function AiSettingsProvider({ children }: { children: React.ReactNode }) {
  // Memory-only state: cleared automatically on reload, tab close, or Clear key.
  // Never written to localStorage, sessionStorage, cookies, URLs, or logs.
  const [apiKey, setApiKeyState] = useState("");
  const [enabled, setEnabledState] = useState(false);
  const [testStatus, setTestStatus] = useState<AiTestStatus>("idle");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const setApiKey = useCallback((nextKey: string) => {
    setApiKeyState(nextKey);
    if (!nextKey.trim()) {
      setEnabledState(false);
      setTestStatus("idle");
      setStatusMessage(null);
    } else {
      setTestStatus("idle");
      setStatusMessage(null);
    }
  }, []);

  const setEnabled = useCallback((nextEnabled: boolean) => {
    setEnabledState(nextEnabled);
  }, []);

  const setTestFeedback = useCallback(
    (status: AiTestStatus, message: string | null) => {
      setTestStatus(status);
      setStatusMessage(message);
    },
    []
  );

  const clearKey = useCallback(() => {
    setApiKeyState("");
    setEnabledState(false);
    setTestStatus("idle");
    setStatusMessage("Key cleared from memory. Using built-in rule-based analysis.");
  }, []);

  return (
    <AiSettingsContext.Provider
      value={{
        apiKey,
        enabled,
        testStatus,
        statusMessage,
        setApiKey,
        setEnabled,
        setTestFeedback,
        clearKey,
      }}
    >
      {children}
    </AiSettingsContext.Provider>
  );
}

export function useAiSettings(): AiSettingsContextValue {
  const ctx = useContext(AiSettingsContext);
  if (!ctx) {
    throw new Error("useAiSettings must be used inside AiSettingsProvider");
  }
  return ctx;
}
