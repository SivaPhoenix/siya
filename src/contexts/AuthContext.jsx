import React, { useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "siya.journal.entries.v1";
const PROFILE_KEY = "siya.local.profile.v1";

export const AuthContext = React.createContext(null);

export const useAuth = () => React.useContext(AuthContext);

function readEntries() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    console.error("Unable to read local journal data.", error);
    return [];
  }
}

function writeEntries(entries) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    return true;
  } catch (error) {
    console.error("Unable to save journal data in this browser.", error);
    throw new Error("Could not save your entry. Browser storage may be full or disabled.");
  }
}

export const AuthProvider = ({ children }) => {
  const [entries, setEntries] = useState(readEntries);
  const [profile, setProfile] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(PROFILE_KEY) || '{"displayName":"Local user"}');
    } catch {
      return { displayName: "Local user" };
    }
  });

  const currentUser = useMemo(
    () => ({ uid: "local-user", displayName: profile.displayName || "Local user", isLocal: true }),
    [profile],
  );

  useEffect(() => {
    const refresh = () => setEntries(readEntries());
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);

  const JOURNAL_ENTRIES = useMemo(
    () => ({
      value: entries,
      setValue: (next) => setEntries(Array.isArray(next) ? next : []),
    }),
    [entries],
  );

  const readAndSetJournalEntries = async () => {
    const latest = readEntries();
    setEntries(latest);
    return latest;
  };

  const readAllJournalEntries = async () => {
    return Object.fromEntries(
      entries.map((wrapped) => {
        const entry = Object.values(wrapped)[0];
        return [String(entry.timestamp), entry];
      }),
    );
  };

  const addJournalEntryToDatabase = async (title, text, timestamp, mood) => {
    const entryTimestamp = timestamp || Date.now();
    if (!title?.trim() && text === JSON.stringify([{}])) {
      throw new Error("Both title and content cannot be empty.");
    }

    const nextEntry = { title, text, timestamp: entryTimestamp, mood };
    const nextEntries = [
      ...entries.filter((wrapped) => Number(Object.values(wrapped)[0]?.timestamp) !== Number(entryTimestamp)),
      { [entryTimestamp]: nextEntry },
    ].sort((a, b) => Number(Object.values(b)[0].timestamp) - Number(Object.values(a)[0].timestamp));

    writeEntries(nextEntries);
    setEntries(nextEntries);
    return entryTimestamp;
  };

  const deleteJournalEntryFromDatabase = async (timestamp) => {
    const nextEntries = entries.filter(
      (wrapped) => Number(Object.values(wrapped)[0]?.timestamp) !== Number(timestamp),
    );
    writeEntries(nextEntries);
    setEntries(nextEntries);
    return "Entry deleted.";
  };

  const changeToCustomDisplayName = (displayName) => {
    const nextProfile = { ...profile, displayName };
    localStorage.setItem(PROFILE_KEY, JSON.stringify(nextProfile));
    setProfile(nextProfile);
  };

  const exportLocalData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      version: 1,
      profile,
      journalEntries: entries.map((wrapped) => Object.values(wrapped)[0]),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "siya-local-data-backup.json";
    link.click();
    URL.revokeObjectURL(url);
  };

  const importLocalData = async (file) => {
    const parsed = JSON.parse(await file.text());
    if (!Array.isArray(parsed.journalEntries)) {
      throw new Error("Invalid Siya backup file.");
    }
    const imported = parsed.journalEntries.map((entry) => {
      if (
        !entry ||
        typeof entry !== "object" ||
        typeof entry.text !== "string" ||
        !Number.isFinite(Number(entry.timestamp))
      ) {
        throw new Error("Invalid journal entry in backup file.");
      }

      const content = JSON.parse(entry.text);
      if (
        content?.entityMap &&
        Object.values(content.entityMap).some((entity) => entity?.type === "EMBEDDED_LINK")
      ) {
        throw new Error("Backups containing embedded iframe content are not supported.");
      }

      return { [entry.timestamp]: entry };
    });
    writeEntries(imported);
    setEntries(imported);
    if (parsed.profile && typeof parsed.profile === "object") {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(parsed.profile));
      setProfile(parsed.profile);
    }
  };

  const value = {
    author: "Local",
    currentUser,
    GET_USER: () => currentUser,
    SET_USER: () => {},
    USER_PRESENT: () => true,
    USER_METADATA: profile,
    USER_MISCDATA: null,
    JOURNAL_ENTRIES,
    readAllJournalEntries,
    readAndSetJournalEntries,
    addJournalEntryToDatabase,
    deleteJournalEntryFromDatabase,
    changeToCustomDisplayName,
    exportLocalData,
    importLocalData,
    // Authentication is intentionally unavailable in local-only mode.
    signin: async () => { throw new Error("Sign-in has been removed. Siya stores data locally."); },
    signinwithpopup: async () => { throw new Error("Sign-in has been removed. Siya stores data locally."); },
    signinwithredirect: async () => { throw new Error("Sign-in has been removed. Siya stores data locally."); },
    signup: async () => { throw new Error("Account creation has been removed. Siya stores data locally."); },
    signout: async () => {},
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
