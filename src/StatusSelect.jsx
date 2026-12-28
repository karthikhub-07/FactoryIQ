
import { useState } from "react";

const API = "http://localhost:8080/api";

export default function StatusSelect({
  entry,
  token,
  user,
  kind,
  onUpdated
}) {

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const canUpdate =
    kind === "PROJECT"
      ? ["ADMIN", "MANAGER"].includes(user.role)
      : ["ADMIN", "MANAGER", "ENGINEER"]
          .includes(user.role);

  const statuses =
    kind === "PROJECT"
      ? ["OPEN", "IN_PROGRESS", "COMPLETED", "CLOSED"]
      : ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"];

  async function updateStatus(status) {

    setLoading(true);
    setError("");

    try {

      const response = await fetch(`${API}/status`, {

        method: "POST",

        headers: {
          "Content-Type":
            "application/x-www-form-urlencoded",

          Authorization: `Bearer ${token}`
        },

        body: new URLSearchParams({
          entryId: String(entry.id),
          status
        })
      });

      const data = await response.json();

      if (!response.ok) {

        throw new Error(data.message);
      }

      await onUpdated();

    } catch (err) {

      setError(err.message);

    } finally {

      setLoading(false);
    }
  }

  if (!canUpdate) {

    return (
      <span className="project-status">
        {entry.status}
      </span>
    );
  }

  return (

    <div>

      <select
        className="status-select"
        value={entry.status}
        disabled={loading}
        onChange={(e) =>
          updateStatus(e.target.value)
        }
      >

        {statuses.map((status) => (

          <option key={status} value={status}>

            {status.replaceAll("_", " ")}

          </option>

        ))}

      </select>

      {error && (
        <small className="status-error">
          {error}
        </small>
      )}

    </div>
  );
}