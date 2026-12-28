
import { useState, useEffect } from "react";
import StatusSelect from "./StatusSelect.jsx";

const API = "http://localhost:8080/api";

export default function Projects({ user, token }) {

  const [projects, setProjects] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [title, setTitle] = useState("");
  const [accountId, setAccountId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [accountError, setAccountError] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const canCreate = ["ADMIN", "MANAGER"].includes(user.role);

  function getAccountName(id) {

    const account = accounts.find(
      item => item.id === Number(id)
    );

    return account ? account.name : `Account ${id}`;
  }

  async function loadAccounts() {

    if (!canCreate) return;

    setAccountError("");

    try {

      const response = await fetch(`${API}/accounts`, {

        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {

        throw new Error(
          data.message || "Unable to load accounts"
        );
      }

      if (!Array.isArray(data)) {

        throw new Error("Invalid accounts response");
      }

      setAccounts(data);

      setAccountId(previous =>

        data.some(a => String(a.id) === previous)

          ? previous

          : data.length > 0
          ? String(data[0].id)
          : ""

      );

    } catch (err) {

      setAccountError(err.message);
      setAccounts([]);
      setAccountId("");
    }
  }

  async function loadProjects() {

    setLoading(true);
    setLoadError("");

    try {

      const response = await fetch(`${API}/projects`, {

        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {

        throw new Error(
          data.message || "Unable to load projects"
        );
      }

      if (!Array.isArray(data)) {

        throw new Error("Invalid projects response");
      }

      setProjects(data);

    } catch (err) {

      setLoadError(err.message);

    } finally {

      setLoading(false);
    }
  }

  async function loadData() {

    await Promise.all([
      loadProjects(),
      loadAccounts()
    ]);
  }

  useEffect(() => {

    loadData();

  }, [token]);

  async function createProject(e) {

    e.preventDefault();

    setMessage("");
    setError("");

    if (!title.trim()) {

      setError("Please enter a project name");
      return;
    }

    if (!accountId) {

      setError("Please select a customer account");
      return;
    }

    setSubmitting(true);

    try {

      const response = await fetch(`${API}/projects`, {

        method: "POST",

        headers: {

          "Content-Type":
            "application/x-www-form-urlencoded",

          Authorization: `Bearer ${token}`

        },

        body: new URLSearchParams({

          title: title.trim(),
          accountId

        })
      });

      const data = await response.json();

      if (!response.ok) {

        throw new Error(
          data.message || "Unable to create project"
        );
      }

      setMessage(
        data.message || "Project created successfully"
      );

      setTitle("");

      await loadProjects();

    } catch (err) {

      setError(err.message);

    } finally {

      setSubmitting(false);
    }
  }

  const stats = [

    ["Total Projects", projects.length, "blue"],

    ["Open Projects", projects.filter(
      p => p.status === "OPEN"
    ).length, "orange"],

    ["In Progress", projects.filter(
      p => p.status === "IN_PROGRESS"
    ).length, "purple"],

    ["Completed Projects", projects.filter(
      p => p.status === "COMPLETED"
    ).length, "green"]

  ];

  return (

    <>

      <div className="dashboard-heading">

        <div>

          <h1>Project Management</h1>

          <p className="subtitle">

            Create, monitor and manage factory projects.

          </p>

        </div>

        <button

          className="dashboard-refresh"

          onClick={loadData}

          disabled={loading}

        >

          {loading ? "Loading..." : "Refresh Projects"}

        </button>

      </div>

      {message && (
        <div className="project-message">{message}</div>
      )}

      {error && (
        <div className="error">{error}</div>
      )}

      <div className="live-stats-grid">

        {stats.map(([label, value, color]) => (

          <div

            className={`live-stat-card ${color}`}

            key={label}

          >

            <p>{label}</p>

            <h2>{loading || loadError ? "—" : value}</h2>

          </div>

        ))}

      </div>

      {canCreate && (

        <div className="panel">

          <h2>Create New Project</h2>

          {accountError && (

            <div className="error">{accountError}</div>

          )}

          <form

            className="project-form"

            onSubmit={createProject}

          >

            <label>Project Name</label>

            <input

              type="text"

              value={title}

              maxLength={150}

              onChange={e => setTitle(e.target.value)}

              placeholder="Enter project name"

              required

            />

            <label>Customer Account</label>

            <select

              value={accountId}

              onChange={e => setAccountId(e.target.value)}

              required

            >

              <option value="">

                Select a customer account

              </option>

              {accounts.map(account => (

                <option

                  key={account.id}

                  value={account.id}

                >

                  {account.name}

                </option>

              ))}

            </select>

            {accounts.length === 0 && !accountError && (

              <small>

                Create a customer account first.

              </small>

            )}

            <button

              type="submit"

              disabled={
                submitting || accounts.length === 0
              }

            >

              {submitting
                ? "Creating Project..."
                : "+ Create Project"}

            </button>

          </form>

        </div>

      )}

      <div className="panel issues-panel">

        <h2>All Projects ({projects.length})</h2>

        {loadError && (

          <div className="error">{loadError}</div>

        )}

        <div className="table-wrapper">

          <table className="project-table">

            <thead>

              <tr>

                <th>ID</th>
                <th>Project Name</th>
                <th>Customer Account</th>
                <th>Owner</th>
                <th>Due Date</th>
                <th>Status</th>

              </tr>

            </thead>

            <tbody>

              {projects.map(project => (

                <tr key={project.id}>

                  <td>{project.id}</td>

                  <td>{project.title}</td>

                  <td>

                    {project.accountName ||
                      getAccountName(project.accountId)}

                  </td>

                  <td>{project.owner}</td>

                  <td>{project.dueDate || "N/A"}</td>

                  <td>

                    <StatusSelect

                      entry={project}

                      token={token}

                      user={user}

                      kind="PROJECT"

                      onUpdated={loadProjects}

                    />

                  </td>

                </tr>

              ))}

              {projects.length === 0 && (

                <tr>

                  <td colSpan={6}>

                    {loading

                      ? "Loading projects..."

                      : loadError

                      ? "Unable to load projects."

                      : "No projects found."}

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
