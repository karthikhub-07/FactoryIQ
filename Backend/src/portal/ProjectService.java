
package portal;

import java.sql.*;

public class ProjectService {

    public static boolean canCreate(User user) {

        return "ADMIN".equals(user.getRole())
            || "MANAGER".equals(user.getRole());
    }

    public static String getProjects(User user)
            throws SQLException {

        String sql = """
            SELECT id, account_id, title,
                   status, owner_name, due_date
            FROM entries
            WHERE kind = 'PROJECT'
            """;

        boolean customer = "CUSTOMER".equals(user.getRole());

        if (customer) {
            sql += " AND account_id = ? AND internal_only = FALSE";
        }

        sql += " ORDER BY id DESC";

        StringBuilder json = new StringBuilder("[");

        try (Connection con = Database.open();
             PreparedStatement ps = con.prepareStatement(sql)) {

            if (customer) {

                if (user.getAccountId() == null) {
                    return "[]";
                }

                ps.setInt(1, user.getAccountId());
            }

            try (ResultSet rs = ps.executeQuery()) {

                boolean first = true;

                while (rs.next()) {

                    if (!first) {
                        json.append(",");
                    }

                    first = false;

                    json.append("{")
                        .append("\"id\":")
                        .append(rs.getInt("id"))
                        .append(",\"accountId\":")
                        .append(rs.getInt("account_id"))
                        .append(",\"title\":")
                        .append(Main.quote(rs.getString("title")))
                        .append(",\"status\":")
                        .append(Main.quote(rs.getString("status")))
                        .append(",\"owner\":")
                        .append(Main.quote(rs.getString("owner_name")))
                        .append(",\"dueDate\":")
                        .append(Main.quote(rs.getString("due_date")))
                        .append("}");
                }
            }
        }

        return json.append("]").toString();
    }

    public static void createProject(
            User user, int accountId, String title)
            throws SQLException {

        if (!canCreate(user)) {
            throw new SecurityException("Access denied");
        }

        if (accountId <= 0 || title == null
                || title.isBlank() || title.length() > 150) {

            throw new IllegalArgumentException(
                    "Invalid project details");
        }

        String sql = """
            INSERT INTO entries
            (account_id, project_id, internal_only,
             kind, title, status, owner_name,
             due_date, details_json, revision, changed_at)
            VALUES (?, NULL, FALSE, 'PROJECT',
                    ?, 'OPEN', ?,
                    DATE_ADD(CURDATE(), INTERVAL 30 DAY),
                    '{}', 1, ?)
            """;

        try (Connection con = Database.open()) {

            con.setAutoCommit(false);

            try (PreparedStatement ps = con.prepareStatement(
                    sql, Statement.RETURN_GENERATED_KEYS)) {

                ps.setInt(1, accountId);
                ps.setString(2, title);
                ps.setString(3, user.getName());
                ps.setLong(4, System.currentTimeMillis());

                ps.executeUpdate();

                try (ResultSet keys = ps.getGeneratedKeys()) {

                    if (!keys.next()) {
                        throw new SQLException("Missing project ID");
                    }

                    int projectId = keys.getInt(1);

                    ActivityService.log(
                        con,
                        projectId,
                        user.getId(),
                        "PROJECT_CREATED",
                        "Project created: " + title,
                        "{\"status\":\"OPEN\"}"
                    );
                }

                con.commit();

            } catch (SQLException | RuntimeException e) {

                con.rollback();
                throw e;
            }
        }
    }
}
