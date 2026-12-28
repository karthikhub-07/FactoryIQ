
package portal;

import java.sql.*;
import java.util.Set;

public class AccountService {

    private static void checkAccess(User user) {

        if (!Set.of("ADMIN", "MANAGER")
                .contains(user.getRole())) {

            throw new SecurityException("Access denied");
        }
    }

    public static String getAccounts(User user)
            throws SQLException {

        checkAccess(user);

        String sql = """
            SELECT a.id, a.name,
                (SELECT COUNT(*) FROM entries e
                 WHERE e.account_id = a.id
                 AND e.kind = 'PROJECT') AS projects,

                (SELECT COUNT(*) FROM entries e
                 WHERE e.account_id = a.id
                 AND e.kind = 'ISSUE') AS issues,

                (SELECT COUNT(*) FROM app_users u
                 WHERE u.account_id = a.id) AS users

            FROM accounts a
            ORDER BY a.id
            """;

        StringBuilder json = new StringBuilder("[");

        try (Connection con = Database.open();
             PreparedStatement ps = con.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {

            boolean first = true;

            while (rs.next()) {

                if (!first) json.append(",");

                first = false;

                json.append("{")
                    .append("\"id\":")
                    .append(rs.getInt("id"))

                    .append(",\"name\":")
                    .append(Main.quote(rs.getString("name")))

                    .append(",\"projects\":")
                    .append(rs.getInt("projects"))

                    .append(",\"issues\":")
                    .append(rs.getInt("issues"))

                    .append(",\"users\":")
                    .append(rs.getInt("users"))

                    .append("}");
            }
        }

        return json.append("]").toString();
    }

    public static void createAccount(
            User user, String name) throws SQLException {

        checkAccess(user);

        if (name == null || name.isBlank()
                || name.trim().length() > 100) {

            throw new IllegalArgumentException(
                "Enter a valid customer account name");
        }

        try (Connection con = Database.open()) {

            con.setAutoCommit(false);

            try {

                int id;

                try (PreparedStatement ps =
                        con.prepareStatement(
                            "SELECT id FROM accounts "
                            + "ORDER BY id DESC LIMIT 1 FOR UPDATE"
                        );
                     ResultSet rs = ps.executeQuery()) {

                    id = rs.next() ? rs.getInt("id") + 1 : 1;
                }

                String sql = """
                    INSERT INTO accounts (id, name)
                    VALUES (?, ?)
                    """;

                try (PreparedStatement ps =
                        con.prepareStatement(sql)) {

                    ps.setInt(1, id);
                    ps.setString(2, name.trim());

                    ps.executeUpdate();
                }

                con.commit();

            } catch (SQLException e) {

                con.rollback();

                if (e.getErrorCode() == 1062) {

                    throw new IllegalArgumentException(
                        "Account already exists or ID conflict. "
                        + "Refresh and try again.");
                }

                throw e;
            }
        }
    }
}
