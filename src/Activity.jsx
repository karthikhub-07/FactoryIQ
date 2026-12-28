
import { useState, useEffect } from "react";

const API = "http://localhost:8080/api";

export default function Activity({ token }) {

  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");

  async function loadActivities() {

    setLoading(true);
    setError("");

    try {

      const response = await fetch(`${API}/activity`, {

        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {

        throw new Error(
          data.message || "Unable to load activity"
        );
      }

      if (!Array.isArray(data)) {

        throw new Error("Invalid activity response");
      }

      setActivities(data);

    } catch (err) {

      setError(err.message);

    } finally {

      setLoading(false);
    }
  }

  useEffect(() => {

    loadActivities();

  }, [token]);

  const filtered = activities.filter(activity => {

    const matchesFilter =

      filter === "ALL" ||
      activity.eventType === filter;

    const searchText = [

      activity.entryTitle,
      activity.author,
      activity.message,
      activity.eventType

    ].join(" ").toLowerCase();

    return matchesFilter &&
      searchText.includes(search.toLowerCase());
  });

  function formatDate(timestamp) {

    if (timestamp === null || timestamp === undefined) {

      return "N/A";
    }

    const date = new Date(Number(timestamp));

    return Number.isNaN(date.getTime())

      ? "N/A"

      : date.toLocaleString("en-IN");
  }

  const stats = [

    [
      "Total Activities",
      activities.length,
      "blue"
    ],

    [
      "Projects Created",
      activities.filter(
        a => a.eventType === "PROJECT_CREATED"
      ).length,
      "green"
    ],

    [
      "Issues Created",
      activities.filter(
        a => a.eventType === "ISSUE_CREATED"
      ).length,
      "orange"
    ],

    [
      "Status Updates",
      activities.filter(
        a => a.eventType === "STATUS_UPDATED"
      ).length,
      "purple"
    ],

    [
      "Attachments Uploaded",
      activities.filter(
        a => a.eventType === "ATTACHMENT_UPLOADED"
      ).length,
      "blue"
    ]

  ];

  return (

    <>

      <div className="dashboard-heading">

        <div>

          <h1>Activity History</h1>

          <p className="subtitle">

            Track project creation, issue creation,
            status changes and attachment uploads.

          </p>

        </div>

        <button

          className="dashboard-refresh"

          onClick={loadActivities}

          disabled={loading}

        >

          {loading ? "Loading..." : "Refresh Activity"}

        </button>

      </div>

      {error && (

        <div className="error">
          {error}
        </div>

      )}

      <div className="live-stats-grid">

        {stats.map(([title, value, color]) => (

          <div

            className={`live-stat-card ${color}`}

            key={title}

          >

            <p>{title}</p>

            <h2>{loading || error ? "—" : value}</h2>

          </div>

        ))}

      </div>

      <div className="panel">

        <div className="activity-filters">

          <input

            type="text"

            placeholder="Search activities..."

            value={search}

            onChange={e => setSearch(e.target.value)}

          />

          <select

            value={filter}

            onChange={e => setFilter(e.target.value)}

          >

            <option value="ALL">

              All Activities

            </option>

            <option value="PROJECT_CREATED">

              Project Created

            </option>

            <option value="ISSUE_CREATED">

              Issue Created

            </option>

            <option value="STATUS_UPDATED">

              Status Updated

            </option>

            <option value="ATTACHMENT_UPLOADED">

              Attachment Uploaded

            </option>

          </select>

        </div>

        <h2>Activity Records ({filtered.length})</h2>

        <div className="table-wrapper">

          <table className="project-table">

            <thead>

              <tr>

                <th>ID</th>
                <th>Entry</th>
                <th>Type</th>
                <th>Event</th>
                <th>Description</th>
                <th>Performed By</th>
                <th>Date & Time</th>

              </tr>

            </thead>

            <tbody>

              {filtered.map(activity => (

                <tr key={activity.id}>

                  <td>{activity.id}</td>

                  <td>{activity.entryTitle}</td>

                  <td>{activity.kind}</td>

                  <td>

                    <span className={

                      `activity-event ${
                        (activity.eventType || "unknown")
                          .toLowerCase()
                      }`

                    }>

                      {(activity.eventType || "UNKNOWN")
                        .replaceAll("_", " ")}

                    </span>

                  </td>

                  <td>{activity.message}</td>

                  <td>{activity.author || "Unknown"}</td>

                  <td>{formatDate(activity.createdAt)}</td>

                </tr>

              ))}

              {filtered.length === 0 && (

                <tr>

                  <td colSpan={7}>

                    {loading

                      ? "Loading activities..."

                      : error

                      ? "Unable to load activities."

                      : "No matching activities found."}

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
