
package portal;

import java.sql.*;
import java.util.Set;

public class AttachmentService {

    public static final int MAX_SIZE = 5 * 1024 * 1024;

    public record Attachment(String filename, byte[] contents) {}

    public static boolean canUpload(User user) {
        return Set.of("ADMIN", "MANAGER", "ENGINEER")
                .contains(user.getRole());
    }

    private static String visibility(User user) {

        if ("CUSTOMER".equals(user.getRole())) {

            return """
                AND e.account_id = ?
                AND e.internal_only = FALSE
                AND (p.id IS NULL OR p.internal_only = FALSE)
                """;
        }

        return "";
    }

    public static String getAttachments(User user)
            throws SQLException {

        String sql = """
            SELECT a.id, a.entry_id, a.filename,
                   e.title, e.kind,
                   OCTET_LENGTH(a.contents) AS file_size
            FROM attachments a
            JOIN entries e ON a.entry_id = e.id
            LEFT JOIN entries p ON e.project_id = p.id
            WHERE 1 = 1
            """ + visibility(user) + " ORDER BY a.id DESC";

        StringBuilder json = new StringBuilder("[");

        try (Connection con = Database.open();
             PreparedStatement ps = con.prepareStatement(sql)) {

            if ("CUSTOMER".equals(user.getRole())) {

                if (user.getAccountId() == null) {
                    return "[]";
                }

                ps.setInt(1, user.getAccountId());
            }

            try (ResultSet rs = ps.executeQuery()) {

                boolean first = true;

                while (rs.next()) {

                    if (!first) json.append(",");
                    first = false;

                    json.append("{")
                        .append("\"id\":")
                        .append(rs.getInt("id"))
                        .append(",\"entryId\":")
                        .append(rs.getInt("entry_id"))
                        .append(",\"filename\":")
                        .append(Main.quote(rs.getString("filename")))
                        .append(",\"entryTitle\":")
                        .append(Main.quote(rs.getString("title")))
                        .append(",\"kind\":")
                        .append(Main.quote(rs.getString("kind")))
                        .append(",\"size\":")
                        .append(rs.getLong("file_size"))
                        .append("}");
                }
            }
        }

        return json.append("]").toString();
    }

    public static void upload(
            User user,
            int entryId,
            String filename,
            byte[] contents) throws SQLException {

        if (!canUpload(user)) {
            throw new SecurityException("Access denied");
        }

        if (entryId <= 0 || filename == null
                || filename.isBlank()
                || filename.length() > 150
                || !filename.matches("[a-zA-Z0-9._() -]+")) {

            throw new IllegalArgumentException(
                "Invalid filename or entry");
        }

        if (contents == null || contents.length == 0
                || contents.length > MAX_SIZE) {

            throw new IllegalArgumentException(
                "File must be between 1 byte and 5 MB");
        }

        String extension = filename.substring(
            filename.lastIndexOf('.') + 1
        ).toLowerCase(java.util.Locale.ROOT);

        if (!Set.of("pdf", "png", "jpg", "jpeg", "txt", "csv")
                .contains(extension)) {

            throw new IllegalArgumentException(
                "Unsupported file type");
        }

        String sql = """
            INSERT INTO attachments
            (entry_id, filename, contents)
            SELECT id, ?, ?
            FROM entries
            WHERE id = ?
              AND kind IN ('PROJECT', 'ISSUE')
            """;

        try (Connection con = Database.open()) {

            con.setAutoCommit(false);

            try (PreparedStatement ps = con.prepareStatement(
                    sql, Statement.RETURN_GENERATED_KEYS)) {

                ps.setString(1, filename);
                ps.setBytes(2, contents);
                ps.setInt(3, entryId);

                if (ps.executeUpdate() == 0) {

                    throw new IllegalArgumentException(
                        "Entry not found");
                }

                try (ResultSet keys = ps.getGeneratedKeys()) {

                    if (!keys.next()) {
                        throw new SQLException("Missing attachment ID");
                    }

                    int attachmentId = keys.getInt(1);

                    String activitySql = """
                        INSERT INTO activity
                        (entry_id, author_id, event_type,
                         message, snapshot_json,
                         attachment_id, created_at)
                        VALUES (?, ?, ?, ?, ?, ?, ?)
                        """;

                    try (PreparedStatement log =
                            con.prepareStatement(activitySql)) {

                        log.setInt(1, entryId);
                        log.setInt(2, user.getId());
                        log.setString(3, "ATTACHMENT_UPLOADED");
                        log.setString(4, "File uploaded: " + filename);
                        log.setString(5, "{}");
                        log.setInt(6, attachmentId);
                        log.setLong(7, System.currentTimeMillis());

                        log.executeUpdate();
                    }
                }

                con.commit();

            } catch (SQLException | RuntimeException e) {

                con.rollback();
                throw e;
            }
        }
    }

    public static Attachment download(User user, int id)
            throws SQLException {

        String sql = """
            SELECT a.filename, a.contents
            FROM attachments a
            JOIN entries e ON a.entry_id = e.id
            LEFT JOIN entries p ON e.project_id = p.id
            WHERE a.id = ?
            """ + visibility(user);

        try (Connection con = Database.open();
             PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setInt(1, id);

            if ("CUSTOMER".equals(user.getRole())) {

                if (user.getAccountId() == null) {
                    return null;
                }

                ps.setInt(2, user.getAccountId());
            }

            try (ResultSet rs = ps.executeQuery()) {

                if (rs.next()) {

                    return new Attachment(
                        rs.getString("filename"),
                        rs.getBytes("contents")
                    );
                }
            }
        }

        return null;
    }
}