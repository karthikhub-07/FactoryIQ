package portal;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.sql.Types;

public class SeedData {

    public static void main(String[] args) throws SQLException {

        try (Connection db = Database.open()) {

            createUser(db, 1, "Admin",
                    "admin@factoryiq.test",
                    "ADMIN", null);

            createUser(db, 2, "Project Manager",
                    "manager@factoryiq.test",
                    "MANAGER", null);

            createUser(db, 3, "Engineer",
                    "engineer@factoryiq.test",
                    "ENGINEER", null);

            createUser(db, 4, "Tata Customer",
                    "tata@factoryiq.test",
                    "CUSTOMER", 1);

            createUser(db, 5, "Mahindra Customer",
                    "mahindra@factoryiq.test",
                    "CUSTOMER", 2);

            createUser(db, 6, "Reliance Customer",
                    "reliance@factoryiq.test",
                    "CUSTOMER", 3);

            System.out.println("All demo users processed successfully!");
        }
    }

    public static void createUser(
            Connection db,
            int id,
            String name,
            String email,
            String role,
            Integer accountId) throws SQLException {

        String password = "Factory@123";

        String salt = PasswordUtil.generateSalt();

        String hash = PasswordUtil.hashPassword(password, salt);

        String sql = "INSERT INTO app_users "
                + "(id, display_name, email, role_code, "
                + "account_id, salt, password_hash) "
                + "VALUES (?, ?, ?, ?, ?, ?, ?) "
                + "ON DUPLICATE KEY UPDATE id = id";

        try (PreparedStatement ps = db.prepareStatement(sql)) {

            ps.setInt(1, id);
            ps.setString(2, name);
            ps.setString(3, email);
            ps.setString(4, role);

            if (accountId == null) {
                ps.setNull(5, Types.INTEGER);
            } else {
                ps.setInt(5, accountId);
            }

            ps.setString(6, salt);
            ps.setString(7, hash);

            int result = ps.executeUpdate();

            if (result > 0) {
                System.out.println("User created: " + email);
            } else {
                System.out.println("User already exists: " + email);
            }
        }
    }
}