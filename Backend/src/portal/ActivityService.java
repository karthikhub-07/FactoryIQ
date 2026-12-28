
package portal;

import java.sql.*;

public class ActivityService {

    public static void log(
            Connection con,
            int entryId,
            int authorId,
            String eventType,
            String message,
            String snapshot) throws SQLException {

        String sql = """
            INSERT INTO activity
            (entry_id, author_id, event_type,
             message, snapshot_json, attachment_id, created_at)
            VALUES (?, ?, ?, ?, ?, NULL, ?)
            """;

        try (PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setInt(1, entryId);
            ps.setInt(2, authorId);
            ps.setString(3, eventType);
            ps.setString(4, message);
            ps.setString(5, snapshot);
            ps.setLong(6, System.currentTimeMillis());

            ps.executeUpdate();
        }
    }

    public static String getActivities(User user)
            throws SQLException {

        String sql = """
            SELECT a.id, a.entry_id, a.event_type,
                   a.message, a.created_at,
                   e.title AS entry_title,
                   e.kind,
                   u.display_name AS author
            FROM activity a
            JOIN entries e ON a.entry_id = e.id
            LEFT JOIN entries p ON e.project_id = p.id
            LEFT JOIN app_users u ON a.author_id = u.id
            WHERE 1 = 1
            """;

        boolean customer = "CUSTOMER".equals(user.getRole());

        if (customer) {

            sql += """
                AND e.account_id = ?
                AND e.internal_only = FALSE
                AND (p.id IS NULL OR p.internal_only = FALSE)
                AND a.event_type IN
                    ('PROJECT_CREATED', 'ISSUE_CREATED',
                     'STATUS_UPDATED')
                """;
        }

        sql += " ORDER BY a.id DESC";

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
                        .append(",\"entryId\":")
                        .append(rs.getInt("entry_id"))
                        .append(",\"entryTitle\":")
                        .append(Main.quote(rs.getString("entry_title")))
                        .append(",\"kind\":")
                        .append(Main.quote(rs.getString("kind")))
                        .append(",\"eventType\":")
                        .append(Main.quote(rs.getString("event_type")))
                        .append(",\"message\":")
                        .append(Main.quote(rs.getString("message")))
                        .append(",\"author\":")
                        .append(Main.quote(rs.getString("author")))
                        .append(",\"createdAt\":")
                        .append(rs.getLong("created_at"))
                        .append("}");
                }
            }
        }

        return json.append("]").toString();
    }
}
