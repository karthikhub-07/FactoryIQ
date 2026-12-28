package portal;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;

public final class Database {

    private Database() {
    }

    public static Connection open() throws SQLException {

        String password = System.getenv("DB_PASSWORD");

        if (password == null || password.isBlank()) {
            throw new IllegalStateException(
                "Set DB_PASSWORD in Eclipse"
            );
        }

        String port = System.getenv()
                .getOrDefault("DB_PORT", "3306");

        String url = "jdbc:mysql://127.0.0.1:" + port
                + "/factoryiq_lab?sslMode=REQUIRED"
                + "&connectionTimeZone=UTC";

        return DriverManager.getConnection(
                url, "factory_lab", password
        );
    }

    public static void main(String[] args)
            throws SQLException {

        try (
            Connection db = open();
            Statement query = db.createStatement();
            ResultSet rows = query.executeQuery(
                "SELECT DATABASE(), COUNT(*) FROM app_users"
            )
        ) {

            rows.next();

            System.out.println(
                "Connected to " + rows.getString(1)
            );

            System.out.println(
                "User count = " + rows.getInt(2)
            );
        }
    }
}