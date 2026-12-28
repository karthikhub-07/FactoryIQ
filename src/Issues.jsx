
import { useState, useEffect } from "react";
import StatusSelect from "./StatusSelect";

const API = "http://localhost:8080/api";

export default function Issues({ user, token }) {

  const [projects, setProjects] = useState([]);
  const [issues, setIssues] = useState([]);

  const [projectId, setProjectId] = useState("");
  const [title, setTitle] = useState("");
  const [owner, setOwner] = useState(user.name);
  const [severity, setSeverity] = useState("MEDIUM");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [internalOnly, setInternalOnly] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [projectError, setProjectError] = useState("");
  const [issueError, setIssueError] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // ROLE PERMISSIONS

  const canCreate = [
    "ADMIN",
    "MANAGER",
    "ENGINEER"
  ].includes(user.role);

  // LOAD PROJECTS

  async function loadProjects() {

    setProjectError("");

    try {

      const response = await fetch(`${API}/projects`, {

        method: "GET",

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

      console.log("Projects received:", data);

      if (!Array.isArray(data)) {

        throw new Error("Invalid projects response");
      }

      setProjects(data);

    } catch (err) {

      console.error("Projects error:", err);

      setProjectError(err.message);
      setProjects([]);
    }
  }

  // LOAD ISSUES

  async function loadIssues() {

    setIssueError("");

    try {

      const response = await fetch(`${API}/issues`, {

        method: "GET",

        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {

        throw new Error(
          data.message || "Unable to load issues"
        );
      }

      console.log("Issues received:", data);

      if (!Array.isArray(data)) {

        throw new Error("Invalid issues response");
      }

      setIssues(data);

    } catch (err) {

      console.error("Issues error:", err);

      setIssueError(err.message);
      setIssues([]);
    }
  }

  // LOAD PROJECTS AND ISSUES INDEPENDENTLY

  async function loadData() {

    setLoading(true);

    try {

      await Promise.all([
        loadProjects(),
        loadIssues()
      ]);

    } finally {

      setLoading(false);
    }
  }

  // LOAD DATA WHEN PAGE OPENS

  useEffect(() => {

    loadData();

  }, [token]);

  // CREATE NEW ISSUE

  async function createIssue(e) {

    e.preventDefault();

    setMessage("");
    setError("");

    if (!projectId) {

      setError("Please select a project");

      return;
    }

    if (!title.trim() || !owner.trim() || !dueDate) {

      setError("Please fill all required fields");

      return;
    }

    setSubmitting(true);

    try {

      const response = await fetch(`${API}/issues`, {

        method: "POST",

        headers: {

          "Content-Type":
            "application/x-www-form-urlencoded",

          Authorization: `Bearer ${token}`
        },

        body: new URLSearchParams({

          projectId,
          title: title.trim(),
          owner: owner.trim(),
          severity,
          description,
          dueDate,
          internalOnly: String(internalOnly)

        })
      });

      const data = await response.json();

      if (!response.ok) {

        throw new Error(
          data.message || "Unable to create issue"
        );
      }

      setMessage(
        data.message || "Issue created successfully"
      );

      // RESET FORM

      setProjectId("");
      setTitle("");
      setOwner(user.name);
      setDescription("");
      setDueDate("");
      setSeverity("MEDIUM");
      setInternalOnly(false);

      await loadIssues();

    } catch (err) {

      console.error("Create issue error:", err);

      setError(err.message);

    } finally {

      setSubmitting(false);
    }
  }

  // USER INTERFACE

  return (

    <>

      <h1>Entries & Issues Management</h1>

      <p className="subtitle">

        Track operational issues, assigned owners,
        severity, deadlines and status updates.

      </p>

      {message && (

        <div className="project-message">

          {message}

        </div>

      )}

      {error && (

        <div className="error">

          {error}

        </div>

      )}

      {/* CREATE ISSUE FORM */}

      {canCreate && (

        <div className="panel">

          <h2>Create New Issue</h2>

          <form
            className="project-form"
            onSubmit={createIssue}
          >

            {/* SELECT PROJECT */}

            <label>Select Project</label>

            <select

              value={projectId}

              onChange={(e) =>
                setProjectId(e.target.value)
              }

              disabled={loading || projects.length === 0}

              required

            >

              <option value="">

                {loading
                  ? "Loading projects..."
                  : projects.length === 0
                  ? "No projects available"
                  : "Select a project"}

              </option>

              {projects.map((project) => (

                <option
                  key={project.id}
                  value={project.id}
                >

                  {project.title}

                </option>

              ))}

            </select>

            {projectError && (

              <div className="error">

                {projectError}

              </div>

            )}

            {!loading &&
              !projectError &&
              projects.length === 0 && (

                <p>

                  No projects found. Create a project
                  in the Projects module first.

                </p>

              )}

            <button

              type="button"

              onClick={loadData}

              disabled={loading}

            >

              {loading
                ? "Loading..."
                : "Refresh Projects & Issues"}

            </button>

            {/* ISSUE TITLE */}

            <label>Issue Title</label>

            <input

              type="text"

              value={title}

              maxLength={150}

              onChange={(e) =>
                setTitle(e.target.value)
              }

              placeholder="Enter issue title"

              required

            />

            {/* ASSIGNED OWNER */}

            <label>Assigned Owner</label>

            <input

              type="text"

              value={owner}

              maxLength={80}

              onChange={(e) =>
                setOwner(e.target.value)
              }

              placeholder="Enter owner name"

              required

            />

            {/* SEVERITY */}

            <label>Severity</label>

            <select

              value={severity}

              onChange={(e) =>
                setSeverity(e.target.value)
              }

            >

              <option value="LOW">Low</option>

              <option value="MEDIUM">Medium</option>

              <option value="HIGH">High</option>

              <option value="CRITICAL">Critical</option>

            </select>

            {/* DUE DATE */}

            <label>Due Date</label>

            <input

              type="date"

              value={dueDate}

              onChange={(e) =>
                setDueDate(e.target.value)
              }

              required

            />

            {/* DESCRIPTION */}

            <label>Description</label>

            <textarea

              value={description}

              onChange={(e) =>
                setDescription(e.target.value)
              }

              placeholder="Describe the issue"

              rows={4}

            />

            {/* INTERNAL VISIBILITY */}

            <label className="visibility-checkbox">

              <input

                type="checkbox"

                checked={internalOnly}

                onChange={(e) =>
                  setInternalOnly(e.target.checked)
                }

              />

              Internal issue only

            </label>

            {/* SUBMIT BUTTON */}

            <button

              type="submit"

              disabled={
                submitting ||
                loading ||
                projects.length === 0
              }

            >

              {submitting
                ? "Creating Issue..."
                : "+ Create Issue"}

            </button>

          </form>

        </div>

      )}

      {/* ISSUES TABLE */}

      <div className="panel issues-panel">

        <h2>All Issues ({issues.length})</h2>

        {issueError && (

          <div className="error">

            {issueError}

          </div>

        )}

        <div className="table-wrapper">

          <table className="project-table">

            <thead>

              <tr>

                <th>ID</th>
                <th>Project</th>
                <th>Issue Title</th>
                <th>Owner</th>
                <th>Severity</th>
                <th>Due Date</th>
                <th>Status</th>
                <th>Visibility</th>

              </tr>

            </thead>

            <tbody>

              {issues.map((issue) => (

                <tr key={issue.id}>

                  <td>{issue.id}</td>

                  <td>{issue.projectTitle}</td>

                  <td>{issue.title}</td>

                  <td>{issue.owner}</td>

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

                  <td>{issue.dueDate}</td>

                  {/* STATUS UPDATE COMPONENT */}

                  <td>

                    <StatusSelect

                      entry={issue}

                      token={token}

                      user={user}

                      kind="ISSUE"

                      onUpdated={loadIssues}

                    />

                  </td>

                  <td>

                    {issue.internalOnly
                      ? "Internal"
                      : "Public"}

                  </td>

                </tr>

              ))}

              {loading && issues.length === 0 && (

                <tr>

                  <td colSpan={8}>

                    Loading issues...

                  </td>

                </tr>

              )}

              {!loading &&
                !issueError &&
                issues.length === 0 && (

                  <tr>

                    <td colSpan={8}>

                      No issues found.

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
