
package portal;

import java.sql.*;
import java.util.Set;

public class IssueService {

    public static boolean canCreate(User user) {

        return Set.of("ADMIN", "MANAGER", "ENGINEER")
                .contains(user.getRole());
    }

    public static String getIssues(User user)
            throws SQLException {

        String sql = """
            SELECT e.*, p.title AS project_title
            FROM entries e
            JOIN entries p ON e.project_id = p.id
            WHERE e.kind = 'ISSUE'
              AND p.kind = 'PROJECT'
              AND e.account_id = p.account_id
            """;

        boolean customer = "CUSTOMER".equals(user.getRole());

        if (customer) {

            sql += """
                AND e.account_id = ?
                AND e.internal_only = FALSE
                AND p.internal_only = FALSE
                """;
        }

        sql += " ORDER BY e.id DESC";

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
                        .append(",\"projectId\":")
                        .append(rs.getInt("project_id"))
                        .append(",\"projectTitle\":")
                        .append(Main.quote(rs.getString("project_title")))
                        .append(",\"title\":")
                        .append(Main.quote(rs.getString("title")))
                        .append(",\"status\":")
                        .append(Main.quote(rs.getString("status")))
                        .append(",\"owner\":")
                        .append(Main.quote(rs.getString("owner_name")))
                        .append(",\"dueDate\":")
                        .append(Main.quote(rs.getString("due_date")))
                        .append(",\"details\":")
                        .append(rs.getString("details_json"))
                        .append(",\"internalOnly\":")
                        .append(rs.getBoolean("internal_only"))
                        .append("}");
                }
            }
        }

        return json.append("]").toString();
    }

    public static void createIssue(
            User user,
            int projectId,
            String title,
            String owner,
            String severity,
            String description,
            String dueDate,
            boolean internalOnly)
            throws SQLException {

        if (!canCreate(user)) {
            throw new SecurityException("Access denied");
        }

        if (projectId <= 0 || title == null
                || title.isBlank() || title.length() > 150
                || owner == null || owner.isBlank()
                || owner.length() > 80) {

            throw new IllegalArgumentException(
                    "Invalid issue details");
        }

        if (severity == null || !Set.of(
                "LOW", "MEDIUM", "HIGH", "CRITICAL"
        ).contains(severity)) {

            throw new IllegalArgumentException(
                    "Invalid severity");
        }

        Date date = Date.valueOf(dueDate);

        String details =
                "{\"severity\":" + Main.quote(severity)
                + ",\"description\":" + Main.quote(description)
                + "}";

        String sql = """
            INSERT INTO entries
            (account_id, project_id, internal_only,
             kind, title, status, owner_name,
             due_date, details_json, revision, changed_at)
            SELECT account_id, id, (internal_only OR ?),
                   'ISSUE', ?, 'OPEN', ?, ?, ?, 1, ?
            FROM entries
            WHERE id = ? AND kind = 'PROJECT'
            """;

        try (Connection con = Database.open()) {

            con.setAutoCommit(false);

            try (PreparedStatement ps = con.prepareStatement(
                    sql, Statement.RETURN_GENERATED_KEYS)) {

                ps.setBoolean(1, internalOnly);
                ps.setString(2, title);
                ps.setString(3, owner);
                ps.setDate(4, date);
                ps.setString(5, details);
                ps.setLong(6, System.currentTimeMillis());
                ps.setInt(7, projectId);

                if (ps.executeUpdate() == 0) {

                    throw new IllegalArgumentException(
                            "Project not found");
                }

                try (ResultSet keys = ps.getGeneratedKeys()) {

                    if (!keys.next()) {
                        throw new SQLException("Missing issue ID");
                    }

                    int issueId = keys.getInt(1);

                    ActivityService.log(
                        con,
                        issueId,
                        user.getId(),
                        "ISSUE_CREATED",
                        "Issue created: " + title,
                        details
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
