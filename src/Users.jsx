
import { useState, useEffect } from "react";

const API = "http://localhost:8080/api";

export default function Users({ token }) {

  const [users, setUsers] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("ENGINEER");
  const [accountId, setAccountId] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  async function loadData() {

    setLoading(true);
    setError("");

    try {

      const headers = {
        Authorization: `Bearer ${token}`
      };

      const responses = await Promise.all([
        fetch(`${API}/users`, { headers }),
        fetch(`${API}/accounts`, { headers })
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

      setUsers(results[0]);
      setAccounts(results[1]);

    } catch (err) {

      setError(err.message);

    } finally {

      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [token]);

  async function createUser(e) {

    e.preventDefault();

    setError("");
    setMessage("");
    setSubmitting(true);

    try {

      const response = await fetch(`${API}/users`, {

        method: "POST",

        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type":
            "application/x-www-form-urlencoded"
        },

        body: new URLSearchParams({
          name: name.trim(),
          email: email.trim(),
          password,
          role,
          accountId: role === "CUSTOMER"
            ? accountId : ""
        })
      });

      const data = await response.json();

      if (!response.ok) {

        throw new Error(
          data.message || "User creation failed"
        );
      }

      setMessage(data.message);
      setName("");
      setEmail("");
      setPassword("");
      setRole("ENGINEER");
      setAccountId("");

      await loadData();

    } catch (err) {

      setError(err.message);

    } finally {

      setSubmitting(false);
    }
  }

  const filtered = users.filter(user => {

    const matchesRole =
      filter === "ALL" || user.role === filter;

    const text = `${user.name} ${user.email} ${
      user.accountName || ""
    }`.toLowerCase();

    return matchesRole &&
      text.includes(search.toLowerCase());
  });

  const stats = [

    ["Total Users", users.length, "blue"],

    ["Admins", users.filter(
      u => u.role === "ADMIN"
    ).length, "purple"],

    ["Managers", users.filter(
      u => u.role === "MANAGER"
    ).length, "green"],

    ["Engineers", users.filter(
      u => u.role === "ENGINEER"
    ).length, "orange"],

    ["Customers", users.filter(
      u => u.role === "CUSTOMER"
    ).length, "blue"]

  ];

  return (

    <>

      <div className="dashboard-heading">

        <div>

          <h1>User Management</h1>

          <p className="subtitle">
            Manage users, roles and customer access.
          </p>

        </div>

        <button
          className="dashboard-refresh"
          onClick={loadData}
          disabled={loading}
        >

          {loading ? "Loading..." : "Refresh Users"}

        </button>

      </div>

      {error && (
        <div className="error">{error}</div>
      )}

      {message && (
        <div className="project-message">
          {message}
        </div>
      )}

      <div className="live-stats-grid">

        {stats.map(([label, value, color]) => (

          <div
            className={`live-stat-card ${color}`}
            key={label}
          >

            <p>{label}</p>

            <h2>
              {loading || error ? "—" : value}
            </h2>

          </div>

        ))}

      </div>

      <div className="panel">

        <h2>Create New User</h2>

        <form
          className="project-form"
          onSubmit={createUser}
        >

          <label>Full Name</label>

          <input
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Enter full name"
            maxLength={80}
            required
          />

          <label>Email Address</label>

          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="Enter email address"
            maxLength={100}
            required
          />

          <label>Password</label>

          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="Minimum 12 characters"
            minLength={12}
            maxLength={128}
            autoComplete="new-password"
            required
          />

          <label>User Role</label>

          <select
            value={role}
            onChange={e => {
              setRole(e.target.value);
              setAccountId("");
            }}
          >

            <option value="ADMIN">
              Administrator
            </option>

            <option value="MANAGER">
              Manager
            </option>

            <option value="ENGINEER">
              Engineer
            </option>

            <option value="CUSTOMER">
              Customer
            </option>

          </select>

          {role === "CUSTOMER" && (

            <>

              <label>Customer Account</label>

              <select
                value={accountId}
                onChange={e =>
                  setAccountId(e.target.value)
                }
                required
              >

                <option value="">
                  Select customer account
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

            </>

          )}

          <button
            type="submit"
            disabled={submitting || loading}
          >

            {submitting
              ? "Creating User..."
              : "+ Create User"}

          </button>

        </form>

      </div>

      <div className="panel issues-panel">

        <h2>
          Registered Users ({filtered.length})
        </h2>

        <div className="activity-filters">

          <input
            placeholder="Search users..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />

          <select
            value={filter}
            onChange={e => setFilter(e.target.value)}
          >

            <option value="ALL">All Roles</option>
            <option value="ADMIN">Admin</option>
            <option value="MANAGER">Manager</option>
            <option value="ENGINEER">Engineer</option>
            <option value="CUSTOMER">Customer</option>

          </select>

        </div>

        <div className="table-wrapper">

          <table className="project-table">

            <thead>

              <tr>

                <th>ID</th>
                <th>Full Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Customer Account</th>

              </tr>

            </thead>

            <tbody>

              {filtered.map(user => (

                <tr key={user.id}>

                  <td>{user.id}</td>

                  <td>

                    <div className="account-name">

                      <div className="account-avatar">

                        {user.name.charAt(0).toUpperCase()}

                      </div>

                      <strong>{user.name}</strong>

                    </div>

                  </td>

                  <td>{user.email}</td>

                  <td>

                    <span className={
                      `user-role ${user.role.toLowerCase()}`
                    }>

                      {user.role}

                    </span>

                  </td>

                  <td>

                    {user.accountName || "Internal Staff"}

                  </td>

                </tr>

              ))}

              {filtered.length === 0 && (

                <tr>

                  <td colSpan={5}>

                    {loading
                      ? "Loading users..."
                      : "No users found."}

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