
import { useState, useEffect, useRef } from "react";

const API = "http://localhost:8080/api";

export default function Attachments({ user, token }) {

  const [attachments, setAttachments] = useState([]);
  const [entries, setEntries] = useState([]);
  const [entryId, setEntryId] = useState("");
  const [file, setFile] = useState(null);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const fileInput = useRef(null);

  const canUpload = [
    "ADMIN", "MANAGER", "ENGINEER"
  ].includes(user.role);

  async function loadData() {

    setLoading(true);
    setError("");

    try {

      const headers = {
        Authorization: `Bearer ${token}`
      };

      const responses = await Promise.all([

        fetch(`${API}/attachments`, { headers }),
        fetch(`${API}/projects`, { headers }),
        fetch(`${API}/issues`, { headers })

      ]);

      const results = await Promise.all(

        responses.map(async response => {

          const data = await response.json();

          if (!response.ok) {

            throw new Error(
              data.message || "Unable to load data"
            );
          }

          if (!Array.isArray(data)) {
            throw new Error("Invalid server response");
          }

          return data;
        })
      );

      const [attachmentData, projects, issues] = results;

      setAttachments(attachmentData);

      setEntries([

        ...projects.map(project => ({
          ...project,
          kind: "PROJECT"
        })),

        ...issues.map(issue => ({
          ...issue,
          kind: "ISSUE"
        }))

      ]);

    } catch (err) {

      setError(err.message);

    } finally {

      setLoading(false);
    }
  }

  useEffect(() => {

    loadData();

  }, [token]);

  async function uploadFile(e) {

    e.preventDefault();

    setMessage("");
    setError("");

    if (!entryId || !file) {

      setError("Select an entry and a file");
      return;
    }

    if (file.size === 0 || file.size > 5 * 1024 * 1024) {

      setError("File must be between 1 byte and 5 MB");
      return;
    }

    setUploading(true);

    try {

      const response = await fetch(`${API}/attachments`, {

        method: "POST",

        headers: {

          Authorization: `Bearer ${token}`,

          "Content-Type": "application/octet-stream",

          "X-Entry-Id": entryId,

          "X-Filename": encodeURIComponent(file.name)

        },

        body: file

      });

      const data = await response.json();

      if (!response.ok) {

        throw new Error(
          data.message || "Upload failed"
        );
      }

      setMessage(data.message);
      setFile(null);
      setEntryId("");

      if (fileInput.current) {

        fileInput.current.value = "";
      }

      await loadData();

    } catch (err) {

      setError(err.message);

    } finally {

      setUploading(false);
    }
  }

  async function downloadFile(attachment) {

    setError("");

    try {

      const response = await fetch(

        `${API}/attachments/download?id=${attachment.id}`,

        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }

      );

      if (!response.ok) {

        throw new Error("Unable to download file");
      }

      const blob = await response.blob();

      const url = URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = url;
      link.download = attachment.filename;

      document.body.appendChild(link);

      link.click();
      link.remove();

      setTimeout(() => URL.revokeObjectURL(url), 1000);

    } catch (err) {

      setError(err.message);
    }
  }

  function formatSize(bytes) {

    if (bytes < 1024) {
      return `${bytes} B`;
    }

    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(2)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  const filtered = attachments.filter(attachment =>

    `${attachment.filename} ${attachment.entryTitle}`
      .toLowerCase()
      .includes(search.toLowerCase())

  );

  return (

    <>

      <div className="dashboard-heading">

        <div>

          <h1>Attachments Management</h1>

          <p className="subtitle">
            Upload and download project and issue documents.
          </p>

        </div>

        <button
          className="dashboard-refresh"
          onClick={loadData}
          disabled={loading}
        >

          {loading ? "Loading..." : "Refresh Attachments"}

        </button>

      </div>

      {message && (
        <div className="project-message">{message}</div>
      )}

      {error && (
        <div className="error">{error}</div>
      )}

      <div className="live-stats-grid">

        <div className="live-stat-card blue">

          <p>Total Attachments</p>
          <h2>{attachments.length}</h2>

        </div>

        <div className="live-stat-card green">

          <p>Project Files</p>

          <h2>
            {attachments.filter(
              a => a.kind === "PROJECT"
            ).length}
          </h2>

        </div>

        <div className="live-stat-card orange">

          <p>Issue Files</p>

          <h2>
            {attachments.filter(
              a => a.kind === "ISSUE"
            ).length}
          </h2>

        </div>

        <div className="live-stat-card purple">

          <p>Total Storage</p>

          <h2>
            {formatSize(
              attachments.reduce(
                (total, a) => total + Number(a.size), 0
              )
            )}
          </h2>

        </div>

      </div>

      {canUpload && (

        <div className="panel">

          <h2>Upload New Attachment</h2>

          <form
            className="project-form"
            onSubmit={uploadFile}
          >

            <label>Select Project or Issue</label>

            <select

              value={entryId}

              onChange={e => setEntryId(e.target.value)}

              required

            >

              <option value="">Select an entry</option>

              {entries.map(entry => (

                <option key={entry.id} value={entry.id}>

                  {entry.kind} — {entry.title}

                </option>

              ))}

            </select>

            <label>Select File</label>

            <input

              ref={fileInput}

              type="file"

              accept=".pdf,.png,.jpg,.jpeg,.txt,.csv"

              onChange={e =>
                setFile(e.target.files[0] || null)
              }

              required

            />

            <small>
              Supported: PDF, PNG, JPG, TXT, CSV.
              Maximum size: 5 MB.
            </small>

            {file && (

              <div className="selected-file">

                <strong>{file.name}</strong>

                <span>{formatSize(file.size)}</span>

              </div>

            )}

            <button

              type="submit"

              disabled={
                uploading || loading || entries.length === 0
              }

            >

              {uploading
                ? "Uploading..."
                : "Upload Attachment"}

            </button>

          </form>

        </div>

      )}

      <div className="panel issues-panel">

        <h2>All Attachments ({filtered.length})</h2>

        <div className="activity-filters">

          <input

            type="text"

            placeholder="Search files..."

            value={search}

            onChange={e => setSearch(e.target.value)}

          />

        </div>

        <div className="table-wrapper">

          <table className="project-table">

            <thead>

              <tr>

                <th>ID</th>
                <th>Filename</th>
                <th>Linked Entry</th>
                <th>Type</th>
                <th>Size</th>
                <th>Action</th>

              </tr>

            </thead>

            <tbody>

              {filtered.map(attachment => (

                <tr key={attachment.id}>

                  <td>{attachment.id}</td>

                  <td>{attachment.filename}</td>

                  <td>{attachment.entryTitle}</td>

                  <td>{attachment.kind}</td>

                  <td>{formatSize(attachment.size)}</td>

                  <td>

                    <button

                      className="download-btn"

                      onClick={() => downloadFile(attachment)}

                    >

                      Download

                    </button>

                  </td>

                </tr>

              ))}

              {filtered.length === 0 && (

                <tr>

                  <td colSpan={6}>

                    {loading
                      ? "Loading attachments..."
                      : "No attachments found."}

                  </td>

                </tr>

              )}

            </tbody>

          </table>

        </div>

      </div>

    </>
  );
}