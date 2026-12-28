
import { useState, useEffect } from "react";

const API = "http://localhost:8080/api";

export default function Accounts({ token }) {

  const [accounts, setAccounts] = useState([]);
  const [name, setName] = useState("");
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  async function loadAccounts() {

    setLoading(true);
    setError("");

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

    } catch (err) {

      setError(err.message);

    } finally {

      setLoading(false);
    }
  }

  useEffect(() => {

    loadAccounts();

  }, [token]);

  async function createAccount(e) {

    e.preventDefault();

    setError("");
    setMessage("");

    if (!name.trim()) {

      setError("Enter customer account name");
      return;
    }

    setSubmitting(true);

    try {

      const response = await fetch(`${API}/accounts`, {

        method: "POST",

        headers: {

          Authorization: `Bearer ${token}`,

          "Content-Type":
            "application/x-www-form-urlencoded"
        },

        body: new URLSearchParams({
          name: name.trim()
        })

      });

      const data = await response.json();

      if (!response.ok) {

        throw new Error(
          data.message || "Account creation failed"
        );
      }

      setMessage(data.message);
      setName("");

      await loadAccounts();

    } catch (err) {

      setError(err.message);

    } finally {

      setSubmitting(false);
    }
  }

  const filtered = accounts.filter(account =>

    account.name.toLowerCase()
      .includes(search.toLowerCase())

  );

  const stats = [

    ["Customer Accounts", accounts.length, "blue"],

    ["Total Projects", accounts.reduce(
      (total, a) => total + a.projects, 0
    ), "green"],

    ["Total Issues", accounts.reduce(
      (total, a) => total + a.issues, 0
    ), "orange"],

    ["Customer Users", accounts.reduce(
      (total, a) => total + a.users, 0
    ), "purple"]

  ];

  return (

    <>

      <div className="dashboard-heading">

        <div>

          <h1>Customer Accounts</h1>

          <p className="subtitle">
            Manage customer organizations and their operations.
          </p>

        </div>

        <button

          className="dashboard-refresh"

          onClick={loadAccounts}

          disabled={loading}

        >

          {loading ? "Loading..." : "Refresh Accounts"}

        </button>

      </div>

      {message && (
        <div className="project-message">{message}</div>
      )}

      {error && (
        <div className="error">{error}</div>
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

        <h2>Create Customer Account</h2>

        <form

          className="project-form"

          onSubmit={createAccount}

        >

          <label>Organization Name</label>

          <input

            type="text"

            placeholder="Enter customer organization name"

            value={name}

            maxLength={100}

            onChange={e => setName(e.target.value)}

            required

          />

          <button type="submit" disabled={submitting}>

            {submitting
              ? "Creating Account..."
              : "+ Create Customer Account"}

          </button>

        </form>

      </div>

      <div className="panel issues-panel">

        <h2>All Customer Accounts ({filtered.length})</h2>

        <div className="activity-filters">

          <input

            type="text"

            placeholder="Search customer accounts..."

            value={search}

            onChange={e => setSearch(e.target.value)}

          />

        </div>

        <div className="table-wrapper">

          <table className="project-table">

            <thead>

              <tr>

                <th>Account ID</th>
                <th>Organization</th>
                <th>Projects</th>
                <th>Issues</th>
                <th>Users</th>

              </tr>

            </thead>

            <tbody>

              {filtered.map(account => (

                <tr key={account.id}>

                  <td>{account.id}</td>

                  <td>

                    <div className="account-name">

                      <div className="account-avatar">

                        {account.name.charAt(0).toUpperCase()}

                      </div>

                      <strong>{account.name}</strong>

                    </div>

                  </td>

                  <td>{account.projects}</td>

                  <td>{account.issues}</td>

                  <td>{account.users}</td>

                </tr>

              ))}

              {filtered.length === 0 && (

                <tr>

                  <td colSpan={5}>

                    {loading
                      ? "Loading accounts..."
                      : "No customer accounts found."}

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