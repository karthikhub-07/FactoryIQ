
import { useState, useEffect } from "react";

const API = "http://localhost:8080/api";

export default function Dashboard({ user, token, setPage }) {

  const [projects, setProjects] = useState([]);
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadDashboard() {

    setLoading(true);
    setError("");

    try {

      const headers = {
        Authorization: `Bearer ${token}`
      };

      const [projectResponse, issueResponse] =
        await Promise.all([
          fetch(`${API}/projects`, { headers }),
          fetch(`${API}/issues`, { headers })
        ]);

      if (!projectResponse.ok || !issueResponse.ok) {
        throw new Error("Unable to load dashboard");
      }

      const projectData = await projectResponse.json();
      const issueData = await issueResponse.json();

      if (!Array.isArray(projectData) ||
          !Array.isArray(issueData)) {
        throw new Error("Invalid dashboard response");
      }

      setProjects(projectData);
      setIssues(issueData);

    } catch (err) {

      setError(err.message);

    } finally {

      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, [token]);

  const statistics = [

    {
      title: "Total Projects",
      value: projects.length,
      color: "blue"
    },

    {
      title: "Open Projects",
      value: projects.filter(
        p => p.status === "OPEN"
      ).length,
      color: "orange"
    },

    {
      title: "Projects In Progress",
      value: projects.filter(
        p => p.status === "IN_PROGRESS"
      ).length,
      color: "purple"
    },

    {
      title: "Completed Projects",
      value: projects.filter(
        p => p.status === "COMPLETED"
      ).length,
      color: "green"
    },

    {
      title: "Total Issues",
      value: issues.length,
      color: "blue"
    },

    {
      title: "Open Issues",
      value: issues.filter(
        i => i.status === "OPEN"
      ).length,
      color: "orange"
    },

    {
      title: "Critical Active Issues",
      value: issues.filter(
        i => i.details?.severity === "CRITICAL"
          && !["RESOLVED", "CLOSED"].includes(i.status)
      ).length,
      color: "red"
    },

    {
      title: "Resolved Issues",
      value: issues.filter(
        i => i.status === "RESOLVED"
      ).length,
      color: "green"
    }
  ];

  return (

    <>

      <div className="dashboard-heading">

        <div>

          <h1>Dashboard Overview</h1>

          <p className="subtitle">
            Welcome, {user.name}
          </p>

        </div>

        <button
          className="dashboard-refresh"
          onClick={loadDashboard}
          disabled={loading}
        >
          {loading ? "Loading..." : "Refresh Dashboard"}
        </button>

      </div>

      {error && (
        <div className="error">{error}</div>
      )}

      <div className="live-stats-grid">

        {statistics.map(stat => (

          <div
            key={stat.title}
            className={`live-stat-card ${stat.color}`}
          >

            <p>{stat.title}</p>

            <h2>
              {loading || error ? "—" : stat.value}
            </h2>

            <small>Accessible records</small>

          </div>

        ))}

      </div>

      <div className="dashboard-grid">

        <div className="panel">

          <h2>Project Status Overview</h2>

          {["OPEN", "IN_PROGRESS", "COMPLETED", "CLOSED"]
            .map(status => {

              const count = projects.filter(
                p => p.status === status
              ).length;

              const percentage = projects.length
                ? (count / projects.length) * 100
                : 0;

              return (

                <div className="dashboard-progress" key={status}>

                  <div className="progress-label">

                    <span>
                      {status.replaceAll("_", " ")}
                    </span>

                    <strong>{count}</strong>

                  </div>

                  <div className="progress-track">

                    <div
                      className={`progress-fill ${status.toLowerCase()}`}
                      style={{ width: `${percentage}%` }}
                    />

                  </div>

                </div>

              );
            })}

          <button
            className="dashboard-refresh"
            onClick={() => setPage("Projects")}
          >
            View Projects
          </button>

        </div>

        <div className="panel">

          <h2>Issue Status Overview</h2>

          {["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"]
            .map(status => {

              const count = issues.filter(
                i => i.status === status
              ).length;

              const percentage = issues.length
                ? (count / issues.length) * 100
                : 0;

              return (

                <div className="dashboard-progress" key={status}>

                  <div className="progress-label">

                    <span>
                      {status.replaceAll("_", " ")}
                    </span>

                    <strong>{count}</strong>

                  </div>

                  <div className="progress-track">

                    <div
                      className={`progress-fill ${status.toLowerCase()}`}
                      style={{ width: `${percentage}%` }}
                    />

                  </div>

                </div>

              );
            })}

          <button
            className="dashboard-refresh"
            onClick={() => setPage("Entries & Issues")}
          >
            View Issues
          </button>

        </div>

      </div>

      <div className="panel issues-panel">

        <h2>Recent Projects</h2>

        <div className="table-wrapper">

          <table className="project-table">

            <thead>

              <tr>
                <th>ID</th>
                <th>Project Name</th>
                <th>Owner</th>
                <th>Due Date</th>
                <th>Status</th>
              </tr>

            </thead>

            <tbody>

              {projects.slice(0, 5).map(project => (

                <tr key={project.id}>

                  <td>{project.id}</td>
                  <td>{project.title}</td>
                  <td>{project.owner}</td>
                  <td>{project.dueDate}</td>

                  <td>
                    <span className="project-status">
                      {project.status}
                    </span>
                  </td>

                </tr>

              ))}

              {projects.length === 0 && (

                <tr>
                  <td colSpan={5}>
                    {loading ? "Loading..." : "No projects available"}
                  </td>
                </tr>

              )}

            </tbody>

          </table>

        </div>

      </div>

      <div className="panel issues-panel">

        <h2>Recent Issues</h2>

        <div className="table-wrapper">

          <table className="project-table">

            <thead>

              <tr>
                <th>ID</th>
                <th>Issue Title</th>
                <th>Project</th>
                <th>Severity</th>
                <th>Status</th>
              </tr>

            </thead>

            <tbody>

              {issues.slice(0, 5).map(issue => (

                <tr key={issue.id}>

                  <td>{issue.id}</td>
                  <td>{issue.title}</td>
                  <td>{issue.projectTitle}</td>

                  <td>

                    <span className={
                      `severity ${
                        issue.details?.severity?.toLowerCase()
                        || "medium"
                      }`
                    }>
                      {issue.details?.severity || "N/A"}
                    </span>

                  </td>

                  <td>
                    <span className="project-status">
                      {issue.status}
                    </span>
                  </td>

                </tr>

              ))}

              {issues.length === 0 && (

                <tr>
                  <td colSpan={5}>
                    {loading ? "Loading..." : "No issues available"}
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
