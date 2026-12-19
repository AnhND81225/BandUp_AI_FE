import type { Language } from "../i18n";
import { useEffect, useState } from "react";
import { api } from "../services/api";
import {
  displayProfile,
  preferenceBody,
  legacyPreferences,
  type Preferences,
} from "../services/profile";
import { localRecovery, recoveryGet, recoveryRemove } from "../services/recoveryStorage";
import { ROUTES } from "../services/routes";
import type { LearnerProfile } from "../types/bandup";
export function useLearnerPreferences() {
  const [profile, setProfile] = useState<LearnerProfile | null>(null);
  const [savedPreferences, setSavedPreferences] = useState<Preferences | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [changingLanguage, setChangingLanguage] = useState(false);
  const [languageError, setLanguageError] = useState(false);
  const chooseLanguage = async (preferredLanguage: Language) => {
    if (changingLanguage) return;
    setChangingLanguage(true);
    setLanguageError(false);
    try {
      const saved = await api<{ preferredLanguage: Language }>("/profile/language", {
        method: "PATCH",
        body: JSON.stringify({ preferredLanguage }),
      });
      if (saved.preferredLanguage !== preferredLanguage) throw new Error("Language mismatch");
      localRecovery.setItem("bandup_guide_language", preferredLanguage);
      setSavedPreferences((current) => current && { ...current, preferredLanguage });
    } catch {
      setLanguageError(true);
    } finally {
      setChangingLanguage(false);
    }
  };
  const updateProfile = (patch: Partial<LearnerProfile>) =>
    setProfile((current) => (current ? { ...current, ...patch } : current));
  useEffect(() => {
    const controller = new AbortController();
    api<Preferences>("/profile/me", { signal: controller.signal })
      .then((p) => {
        if (controller.signal.aborted) return;
        setSavedPreferences(p);
        setProfile({ ...displayProfile(p), name: p.name || "Learner" });
        const next = recoveryGet("bandup_return_hash", "session");
        recoveryRemove("bandup_return_hash", "session");
        if (!p.onboardingCompletedAt && !p.onboardingSkippedAt)
          window.location.hash = "#onboarding";
        else if (next && Object.hasOwn(ROUTES, next.replace(/^#\/?/, "").split("?", 1)[0]))
          window.location.hash = next;
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setProfileError(error instanceof Error ? error.message : "Unable to load profile.");
      });
    return () => controller.abort();
  }, []);

  // Study responses can arrive after a separate language update.
  const applyStudyPreferences = (next: Preferences) =>
    setSavedPreferences((current) =>
      current ? { ...next, preferredLanguage: current.preferredLanguage } : next,
    );
  const saveProfile = async (patch: Partial<LearnerProfile> = {}) => {
    if (!savedPreferences || !profile) throw new Error("Profile is not loaded.");
    const next = await api<Preferences>("/profile/preferences", {
      method: "PATCH",
      body: JSON.stringify(preferenceBody({ ...profile, ...patch }, savedPreferences)),
    });
    applyStudyPreferences(next);
    setProfile(displayProfile(next));
  };
  const completeOnboarding = async (draft: LearnerProfile) => {
    await saveProfile(draft);
    const next = await api<Preferences>("/profile/onboarding/complete", { method: "POST" });
    applyStudyPreferences(next);
    return next;
  };
  const skipOnboarding = async () => {
    const next = await api<Preferences>("/profile/onboarding/skip", { method: "POST" });
    applyStudyPreferences(next);
    setProfile({ ...displayProfile(next), name: next.name || "Learner" });
  };
  const importLegacyProfile = async () => {
    if (!savedPreferences || !profile) throw new Error("Profile is not loaded.");
    const raw = localStorage.getItem("bandup_profile");
    if (!raw || raw.length > 16000)
      throw new Error("No supported legacy profile was found in this browser.");
    const preferences = legacyPreferences(raw, savedPreferences);
    const next = await api<Preferences>("/profile/imports", {
      method: "POST",
      body: JSON.stringify({
        source: "bandup_profile",
        schemaVersion: 1,
        consent: true,
        preferences,
      }),
    });
    applyStudyPreferences(next);
    setProfile(displayProfile(next));
  };

  return {
    profile,
    profileError,
    chooseLanguage,
    changingLanguage,
    languageError,
    savedPreferences,
    updateProfile,
    saveProfile,
    completeOnboarding,
    skipOnboarding,
    importLegacyProfile,
  };
}
