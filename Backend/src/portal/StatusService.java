
package portal;

import java.sql.*;
import java.util.Set;

public class StatusService {

    public static boolean canUpdate(User user) {

        return Set.of("ADMIN", "MANAGER", "ENGINEER")
                .contains(user.getRole());
    }

    public static void updateStatus(
            User user, int entryId, String status)
            throws SQLException {

        if (!canUpdate(user)) {
            throw new SecurityException("Access denied");
        }

        String selectSql = """
            SELECT kind, status
            FROM entries
            WHERE id = ?
            FOR UPDATE
            """;

        String updateSql = """
            UPDATE entries
            SET status = ?,
                revision = revision + 1,
                changed_at = ?
            WHERE id = ?
            """;

        try (Connection con = Database.open()) {

            con.setAutoCommit(false);

            try {

                String kind;
                String oldStatus;

                try (PreparedStatement ps =
                        con.prepareStatement(selectSql)) {

                    ps.setInt(1, entryId);

                    try (ResultSet rs = ps.executeQuery()) {

                        if (!rs.next()) {

                            throw new IllegalArgumentException(
                                    "Entry not found");
                        }

                        kind = rs.getString("kind");
                        oldStatus = rs.getString("status");
                    }
                }

                Set<String> allowed;

                if ("PROJECT".equals(kind)) {

                    if (!Set.of("ADMIN", "MANAGER")
                            .contains(user.getRole())) {

                        throw new SecurityException("Access denied");
                    }

                    allowed = Set.of(
                        "OPEN", "IN_PROGRESS",
                        "COMPLETED", "CLOSED"
                    );

                } else if ("ISSUE".equals(kind)) {

                    allowed = Set.of(
                        "OPEN", "IN_PROGRESS",
                        "RESOLVED", "CLOSED"
                    );

                } else {

                    throw new IllegalArgumentException(
                            "Invalid entry type");
                }

                if (status == null || !allowed.contains(status)) {

                    throw new IllegalArgumentException(
                            "Invalid status");
                }

                if (oldStatus.equals(status)) {

                    con.commit();
                    return;
                }

                try (PreparedStatement ps =
                        con.prepareStatement(updateSql)) {

                    ps.setString(1, status);
                    ps.setLong(2, System.currentTimeMillis());
                    ps.setInt(3, entryId);

                    ps.executeUpdate();
                }

                String snapshot =
                    "{\"oldStatus\":" + Main.quote(oldStatus)
                    + ",\"newStatus\":" + Main.quote(status)
                    + "}";

                ActivityService.log(
                    con,
                    entryId,
                    user.getId(),
                    "STATUS_UPDATED",
                    "Status changed from "
                        + oldStatus + " to " + status,
                    snapshot
                );

                con.commit();

            } catch (SQLException | RuntimeException e) {

                con.rollback();
                throw e;
            }
        }
    }
}
