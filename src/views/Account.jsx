import "../styles/Accounts.scss";
import { Helmet } from "react-helmet";
import { useOutletContext } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export default function Account() {
  const { currentUser, JOURNAL_ENTRIES, exportLocalData, importLocalData } = useAuth();
  const [, pushToNotifications] = useOutletContext();

  const handleImport = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      await importLocalData(file);
      pushToNotifications("Backup restored", "Your local journal data has been imported.", "success");
    } catch (error) {
      pushToNotifications("Import failed", error.message || "Invalid backup file.", "error");
    } finally {
      event.target.value = "";
    }
  };

  return (
    <>
      <Helmet><title>Local Data - Siya</title></Helmet>
      <div className="Accounts">
        <div className="accountContainer">
          <div className="accountDetails">
            <div className="accountDetailsContainer">
              <span className="username">Local profile</span>
              <span>{currentUser.displayName}</span>
              <span>{JOURNAL_ENTRIES.value.length} journal entries stored in this browser</span>
              <span>Data is not synced to a server or shared across devices.</span>
            </div>
          </div>
          <div className="accountEdit">
            <button type="button" onClick={exportLocalData}>Export backup</button>
            <label>
              Import backup
              <input type="file" accept="application/json,.json" onChange={handleImport} />
            </label>
          </div>
        </div>
      </div>
    </>
  );
}
