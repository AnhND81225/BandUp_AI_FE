import { useEffect, useState } from "react";

// Versioned keys keep drafts separate from profile data and future schemas.
export function useSavedDraft(key: string, initialText: string) {
  const [text, setText] = useState(() => {
    try {
      return localStorage.getItem(key) ?? initialText;
    } catch {
      return initialText;
    }
  });
  const [saveStatus, setSaveStatus] = useState("Saving...");

  useEffect(() => {
    try {
      localStorage.setItem(key, text);
      setSaveStatus("Saved on this device");
    } catch {
      setSaveStatus("Not saved — browser storage is unavailable");
    }
  }, [key, text]);

  const updateText = (value: string) => {
    if (value === text) return;
    setSaveStatus("Saving...");
    setText(value);
  };

  return { text, setText: updateText, saveStatus };
}
