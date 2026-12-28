# FactoryIQ

**Manufacturing project and issue tracking with React, Core Java and MySQL**

FactoryIQ helps factory teams and their customers follow a project from the first reported fault to its resolution. An engineer can log a sensor fault, assign an owner, attach an inspection report and record the fix. The customer can follow the shared work for their organization while the team keeps internal checks private.

[Local setup](#local-setup) · [Try the demo](#try-the-demo) · [API reference](#api-reference) · [Troubleshooting](#troubleshooting)

## What you can do

| Screen | Main actions |
| --- | --- |
| Overview | Check project progress, open issues and critical issues. |
| Projects | Create a project for a customer and track its owner, deadline and status. |
| Entries & Issues | Link a fault to a project, set its severity and choose who can see it. |
| Attachments | Upload inspection files and download documents linked to a project or issue. |
| Activity History | Search changes by title or author and filter by event type. |
| Customer Accounts | Add organizations and review their projects, issues and users. |
| User Management | Create logins, assign roles and link customers to their organizations. |

## How it works

| Layer | Technology | Local address |
| --- | --- | --- |
| Frontend | React, JavaScript, CSS and Vite | [localhost:5173](http://localhost:5173) |
| Backend | Java 21, JDK HTTP Server and JDBC | [localhost:8080/api/health](http://localhost:8080/api/health) |
| Database | MySQL 8 and MySQL Connector/J | `127.0.0.1:3306` |

React submits the login form to `POST /api/login`. Java checks the credentials against `app_users` and returns a user profile and session token. React keeps the token in memory and sends it with later requests. Java uses the session to decide which records the user can read or change.

For example, when an engineer selects **Resolved**, React sends the issue ID and the new status to `POST /api/status`. Java checks the role, updates the issue in `entries` and records the change in `activity`. React reloads the affected data so the new status appears on screen.

## Local setup

These steps use Windows, Eclipse, VS Code and MySQL Workbench. Install JDK 21, MySQL Server 8, MySQL Connector/J and Node.js with npm. Node.js 24 is a suitable starting point for the frontend.

Open the project folder that contains `Frontend` and the Java project. The Java project is called `FactoryIQBackend` in Eclipse and may be inside `Backend`. Locate it by looking for `src/portal/Main.java`.

### 1. Prepare MySQL

1. Start MySQL Server and connect in MySQL Workbench.
2. Choose **File → Open SQL Script** and open `database/schema.sql` from the backend folder. Run the whole script using the lightning bolt.
3. Run the following checks in a new query tab.

```sql
USE factoryiq_lab;
SHOW TABLES;
SELECT id, name FROM accounts ORDER BY id;
```

Expect five tables. `accounts` stores organizations, `app_users` stores logins, `entries` stores projects and issues, `attachments` stores files and `activity` stores change history. An issue's `project_id` points to its parent project in `entries`.

If `accounts` is empty, run `database/demo-accounts.sql` before creating the demo users. If that script is missing, the following sample data matches the reference seed IDs. **Skip this insert if the table already has rows.**

```sql
INSERT INTO factoryiq_lab.accounts (id, name) VALUES
    (1, 'Tata Motors'),
    (2, 'Mahindra Industries'),
    (3, 'Reliance Industries');
```

In **Administration → Users and Privileges**, create the local MySQL user `factory_lab` with host `localhost` if needed. Choose a private password. Under **Schema Privileges**, grant `SELECT`, `INSERT` and `UPDATE` on `factoryiq_lab` and click **Apply**.

### 2. Start the Java backend

1. In Eclipse, choose **File → Import → General → Existing Projects into Workspace**. Select the Java project folder and click **Finish**. If Eclipse finds no project metadata, use **File → New → Java Project**, clear **Use default location** and select the folder containing `src`.
2. Right-click the project and select **Build Path → Configure Build Path → Libraries**. Add the MySQL Connector/J JAR and any other required JARs from `lib`. Click **Apply and Close**.
3. Open **Run → Run Configurations → Java Application**. Create a configuration for each class below. Select the project and enter the fully qualified class name under **Main class**.
4. In each configuration, open **Environment → New**, set `DB_PASSWORD` to the local MySQL user's password and click **Apply**. Add `DB_PORT` only if MySQL uses a port other than `3306`.

| Run in order | Purpose |
| --- | --- |
| `portal.Database` | Check the database connection. A user count of zero is normal before seeding. |
| `portal.SeedData` | Create the sample portal users once for a fresh database. |
| `portal.Main` | Start the API. Leave this process running. |

Open the [health endpoint](http://localhost:8080/api/health) to check that Java is listening. Signing in will also check database access.

> Keep the MySQL password in the Java run configuration. The source code reads `System.getenv("DB_PASSWORD")`. Never put the password in Java source, React code or a committed configuration file.

### 3. Start the React frontend

In VS Code, open the project root and choose **Terminal → New Terminal**. Run these commands in PowerShell.

```powershell
Set-Location .\Frontend
npm.cmd ci
npm.cmd run dev -- --port 5173 --strictPort
```

If the project has no `package-lock.json`, use `npm.cmd install` in place of `npm.cmd ci`. Open [http://localhost:5173](http://localhost:5173). Keep the terminal open. To check the frontend build, run `npm.cmd run build` in another terminal inside `Frontend`.

**On later starts**, run MySQL Server, `portal.Main` and the Vite dev command. Workbench can stay closed.

## Try the demo

The examples below follow the reference seed data. Check `SeedData.java` for the sample portal password and the emails used by your copy. The MySQL password is only for the backend.

| Demo login | Role | Access |
| --- | --- | --- |
| `admin@factoryiq.test` | Admin | Manage users, organizations, projects, issues and files. |
| `manager@factoryiq.test` | Manager | Manage organizations, projects, issues and files. |
| `engineer@factoryiq.test` | Engineer | View projects, log and resolve issues, and upload files. |
| `tata@factoryiq.test` | Customer | View shared records and files for the linked organization. |

### Follow a sensor fault

1. Sign in as **Admin**. In **Projects**, create **Smart Factory Automation** for the organization linked to the demo customer.
2. Sign out and sign in as **Engineer**. Under **Entries & Issues**, select that project. Create **Sensor fault** with high severity, an owner and a future due date. Leave **Internal only** unchecked.
3. Add a second issue called **Staff check** and select **Internal only**.
4. Attach a small text file to **Sensor fault**, change its status to **Resolved** and check **Activity History**.
5. Sign in as the matching **Customer**. Confirm that **Sensor fault** and its file are visible and **Staff check** stays hidden.

To compare the screen with the saved data, run this read-only query in Workbench.

```sql
SELECT p.title AS project, i.title AS issue, i.status, i.internal_only
FROM factoryiq_lab.entries AS i
JOIN factoryiq_lab.entries AS p ON p.id = i.project_id
WHERE i.kind = 'ISSUE' AND p.title = 'Smart Factory Automation'
ORDER BY i.id;
```

## API reference

The base URL is `http://localhost:8080/api`. Protected requests include the header `Authorization: Bearer <token>`.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | Check the HTTP server. |
| POST | `/login` | Start a session. |
| GET | `/me` | Read the signed-in profile. |
| POST | `/logout` | End the session. |
| GET, POST | `/projects` | List or create projects. |
| GET, POST | `/issues` | List or create issues. |
| POST | `/status` | Change a project or issue status. |
| GET | `/activity` | Read visible history. |
| GET, POST | `/attachments` | List or upload files. |
| GET | `/attachments/download?id=<id>` | Download a permitted file. |
| GET, POST | `/accounts` | List or add customer organizations. |
| GET, POST | `/users` | List or add portal users. |

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| `Set DB_PASSWORD in Eclipse` | Check the **Environment** tab for the specific Java class you started. |
| `No suitable driver` | Check that Connector/J is on the Java runtime path. |
| Health works but login fails | Check MySQL access, run the database connection test and confirm that the demo user exists. |
| Project dropdown is empty | Create a project first, then inspect `GET /api/projects` in the browser's Network panel with the current role. |
| Vite cannot start on port 5173 | Stop the other process using that port and restart Vite. The Java API expects the frontend at `http://localhost:5173`. |

## Scope

This is a local demonstration using sample data. React keeps the login token in memory, so refreshing the page requires another sign-in. Restarting Java clears server sessions. Project and issue updates come from user actions. Live equipment monitoring and production deployment are outside this version.
