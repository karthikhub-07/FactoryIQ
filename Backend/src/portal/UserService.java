
package portal;

import java.sql.*;
import java.util.Set;
import java.util.Base64;
import java.util.Locale;
import java.security.SecureRandom;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;

public class UserService {

    private static void checkAdmin(User user) {

        if (!"ADMIN".equals(user.getRole())) {

            throw new SecurityException(
                "Admin access required");
        }
    }

    public static String getUsers(User user)
            throws SQLException {

        checkAdmin(user);

        String sql = """
            SELECT u.id, u.display_name, u.email,
                   u.role_code, u.account_id,
                   a.name AS account_name
            FROM app_users u
            LEFT JOIN accounts a ON u.account_id = a.id
            ORDER BY u.id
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
                    .append(Main.quote(
                        rs.getString("display_name")))

                    .append(",\"email\":")
                    .append(Main.quote(
                        rs.getString("email")))

                    .append(",\"role\":")
                    .append(Main.quote(
                        rs.getString("role_code")))

                    .append(",\"accountId\":")
                    .append(rs.getObject("account_id"))

                    .append(",\"accountName\":")
                    .append(Main.quote(
                        rs.getString("account_name")))

                    .append("}");
            }
        }

        return json.append("]").toString();
    }

    public static void createUser(
            User admin,
            String name,
            String email,
            String password,
            String role,
            Integer accountId) throws Exception {

        checkAdmin(admin);

        if (name == null || name.isBlank()
                || name.length() > 80) {

            throw new IllegalArgumentException(
                "Invalid name");
        }

        if (email == null || email.length() > 100
                || !email.matches(
                    "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {

            throw new IllegalArgumentException(
                "Invalid email");
        }

        if (password == null || password.length() < 12
                || password.length() > 128) {

            throw new IllegalArgumentException(
                "Password must contain 12 to 128 characters");
        }

        if (role == null || !Set.of(
                "ADMIN",
                "MANAGER",
                "ENGINEER",
                "CUSTOMER"
            ).contains(role)) {

            throw new IllegalArgumentException(
                "Invalid role");
        }

        if ("CUSTOMER".equals(role)) {

            if (accountId == null || accountId <= 0) {

                throw new IllegalArgumentException(
                    "Select a customer account");
            }

        } else {

            accountId = null;
        }

        // Generate password salt

        byte[] saltBytes = new byte[16];

        new SecureRandom().nextBytes(saltBytes);

        String salt = Base64.getEncoder()
                .encodeToString(saltBytes);

        // Generate password hash

        PBEKeySpec spec = new PBEKeySpec(
            password.toCharArray(),
            saltBytes,
            600000,
            256
        );

        String hash;

        try {

            byte[] hashBytes = SecretKeyFactory
                .getInstance("PBKDF2WithHmacSHA256")
                .generateSecret(spec)
                .getEncoded();

            hash = Base64.getEncoder()
                    .encodeToString(hashBytes);

        } finally {

            spec.clearPassword();
        }

        // Store user in MySQL

        try (Connection con = Database.open()) {

            con.setAutoCommit(false);

            try {

                int id;

                String idSql = """
                    SELECT id FROM app_users
                    ORDER BY id DESC
                    LIMIT 1 FOR UPDATE
                    """;

                try (PreparedStatement ps =
                        con.prepareStatement(idSql);
                     ResultSet rs = ps.executeQuery()) {

                    id = rs.next()
                        ? rs.getInt("id") + 1
                        : 1;
                }

                String sql = """
                    INSERT INTO app_users
                    (
                        id,
                        display_name,
                        email,
                        role_code,
                        account_id,
                        salt,
                        password_hash
                    )
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    """;

                try (PreparedStatement ps =
                        con.prepareStatement(sql)) {

                    ps.setInt(1, id);

                    ps.setString(2, name.trim());

                    ps.setString(3,
                        email.trim().toLowerCase(Locale.ROOT));

                    ps.setString(4, role);

                    if (accountId == null) {

                        ps.setNull(5, Types.INTEGER);

                    } else {

                        ps.setInt(5, accountId);
                    }

                    ps.setString(6, salt);

                    ps.setString(7, hash);

                    ps.executeUpdate();
                }

                con.commit();

                System.out.println(
                    "User created successfully: " + email);

            } catch (SQLException e) {

                con.rollback();

                if (e.getErrorCode() == 1062) {

                    throw new IllegalArgumentException(
                        "Email already exists or ID conflict");
                }

                if (e.getErrorCode() == 1452) {

                    throw new IllegalArgumentException(
                        "Customer account does not exist");
                }

                throw e;
            }
        }
    }
}
