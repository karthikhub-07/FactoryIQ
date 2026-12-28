
import { useState } from "react";
import Projects from "./Projects.jsx";
import Issues from "./Issues.jsx";
import Dashboard from "./Dashboard.jsx";
import Activity from "./Activity.jsx";
import Attachments from "./Attachments.jsx";
import Accounts from "./Accounts.jsx";
import Users from "./Users.jsx";
import "./App.css";

const API = "http://localhost:8080/api";

export default function App() {

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [user, setUser] = useState(null);
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState("Overview");

  // LOGIN

  async function handleLogin(e) {

    e.preventDefault();

    setError("");
    setLoading(true);

    try {

      const response = await fetch(`${API}/login`, {

        method: "POST",

        headers: {
          "Content-Type":
            "application/x-www-form-urlencoded"
        },

        body: new URLSearchParams({
          email,
          password
        })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {

        throw new Error(
          data.message || "Login failed"
        );
      }

      setUser(data.user);
      setToken(data.token);
      setPassword("");
      setPage("Overview");

    } catch (err) {

      setError(err.message);

    } finally {

      setLoading(false);
    }
  }

  // LOGOUT

  async function handleLogout() {

    setError("");

    try {

      const response = await fetch(`${API}/logout`, {

        method: "POST",

        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (!response.ok) {

        throw new Error("Logout failed");
      }

      setUser(null);
      setToken("");
      setPassword("");
      setPage("Overview");

    } catch (err) {

      setError(err.message);
    }
  }

  // LOGIN PAGE

  if (!user) {

    return (

      <div className="login-container">

        <div className="login-banner">

          <h1>FactoryIQ</h1>

          <h2>Industrial Operations Management</h2>

          <p>
            Manage projects, track operational issues,
            monitor progress and collaborate securely.
          </p>

        </div>

        <div className="login-section">

          <form
            className="login-form"
            onSubmit={handleLogin}
          >

            <h1>Welcome Back</h1>

            <p>Sign in to your FactoryIQ account</p>

            {error && (

              <div className="error">
                {error}
              </div>

            )}

            <label>Email Address</label>

            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="Enter your email"
              autoComplete="username"
              required
            />

            <label>Password</label>

            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
            />

            <button
              type="submit"
              disabled={loading}
            >

              {loading ? "Signing in..." : "Sign In"}

            </button>

          </form>

        </div>

      </div>
    );
  }

  // ROLE-BASED SIDEBAR MENU

  const menuItems = [

    "Overview",
    "Projects",
    "Entries & Issues",
    "Attachments",
    "Activity History"

  ];

  if (["ADMIN", "MANAGER"].includes(user.role)) {

    menuItems.push("Customer Accounts");
  }

  if (user.role === "ADMIN") {

    menuItems.push("User Management");
  }

  // MAIN DASHBOARD

  return (

    <div className="dashboard-layout">

      {/* SIDEBAR */}

      <aside className="sidebar">

        <div className="sidebar-brand">

          <h2>FactoryIQ</h2>

          <p>Operations Portal</p>

        </div>

        <nav className="sidebar-menu">

          {menuItems.map(item => (

            <button

              key={item}

              className={
                page === item ? "active" : ""
              }

              onClick={() => {

                setPage(item);
                setError("");

              }}

            >

              {item}

            </button>

          ))}

        </nav>

        <div className="sidebar-footer">

          <p>{user.name}</p>

          <small>{user.role}</small>

          <button
            className="logout-btn"
            onClick={handleLogout}
          >

            Logout

          </button>

        </div>

      </aside>

      {/* MAIN CONTENT */}

      <main className="main-content">

        {/* TOP NAVIGATION */}

        <header className="topbar">

          <div>

            <strong>
              FactoryIQ Operations Portal
            </strong>

          </div>

          <div className="user-info">

            <span>{user.name}</span>

            <span className="role-badge">

              {user.role}

            </span>

          </div>

        </header>

        {/* PAGE CONTENT */}

        <section className="content">

          {error && (

            <div className="error">
              {error}
            </div>

          )}

          {/* OVERVIEW DASHBOARD */}

          {page === "Overview" ? (

            <Dashboard
              user={user}
              token={token}
              setPage={setPage}
            />

          /* PROJECT MANAGEMENT */

          ) : page === "Projects" ? (

            <Projects
              user={user}
              token={token}
            />

          /* ISSUE MANAGEMENT */

          ) : page === "Entries & Issues" ? (

            <Issues
              user={user}
              token={token}
            />

          /* ATTACHMENT MANAGEMENT */

          ) : page === "Attachments" ? (

            <Attachments
              user={user}
              token={token}
            />

          /* ACTIVITY HISTORY */

          ) : page === "Activity History" ? (

            <Activity
              token={token}
            />

          /* CUSTOMER ACCOUNT MANAGEMENT */

          ) : page === "Customer Accounts" &&
              ["ADMIN", "MANAGER"].includes(user.role) ? (

            <Accounts
              token={token}
            />

          /* USER MANAGEMENT */

          ) : page === "User Management" &&
              user.role === "ADMIN" ? (

            <Users
              token={token}
            />

          /* ACCESS DENIED */

          ) : (

            <div className="panel">

              <h2>Access Denied</h2>

              <p>
                You do not have permission to access
                this page.
              </p>

              <button
                className="dashboard-refresh"
                onClick={() => setPage("Overview")}
              >

                Back to Dashboard

              </button>

            </div>

          )}

        </section>

      </main>

    </div>
  );
}
