package portal;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;

public class AuthService {

    public static User authenticate(String email, String password)
            throws SQLException {

        String sql = "SELECT * FROM app_users WHERE email = ?";

        try (Connection db = Database.open();
             PreparedStatement ps = db.prepareStatement(sql)) {

            ps.setString(1, email);

            try (ResultSet rs = ps.executeQuery()) {

                if (rs.next()) {

                    String salt = rs.getString("salt");
                    String hash = rs.getString("password_hash");

                    boolean valid = PasswordUtil.verifyPassword(
                            password, salt, hash);

                    if (valid) {

                        return new User(
                                rs.getInt("id"),
                                rs.getString("display_name"),
                                rs.getString("email"),
                                rs.getString("role_code"),
                                rs.getObject("account_id", Integer.class)
                        );
                    }
                }

                return null;
            }
        }
    }

    public static boolean login(String email, String password)
            throws SQLException {

        return authenticate(email, password) != null;
    }
}