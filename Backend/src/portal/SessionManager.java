package portal;

import java.security.SecureRandom;
import java.util.Base64;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

public class SessionManager {

    private static final SecureRandom random =
            new SecureRandom();

    private static final Map<String, Session> sessions =
            new ConcurrentHashMap<>();

    // Session validity: 1 hour
    private static final long SESSION_DURATION =
            60 * 60 * 1000L;

    private static class Session {

        private final User user;
        private final long expiresAt;

        Session(User user) {
            this.user = user;
            this.expiresAt = System.currentTimeMillis()
                    + SESSION_DURATION;
        }
    }

    // Create a new session
    public static String createSession(User user) {

        byte[] bytes = new byte[32];

        random.nextBytes(bytes);

        String token = Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(bytes);

        sessions.put(token, new Session(user));

        return token;
    }

    // Retrieve authenticated user
    public static User getUser(String token) {

        if (token == null || token.isBlank()) {
            return null;
        }

        Session session = sessions.get(token);

        if (session == null) {
            return null;
        }

        if (System.currentTimeMillis()
                >= session.expiresAt) {

            sessions.remove(token);

            return null;
        }

        return session.user;
    }

    // Logout
    public static void removeSession(String token) {

        if (token != null) {
            sessions.remove(token);
        }
    }

    // Validate session
    public static boolean isValid(String token) {

        return getUser(token) != null;
    }

    // Test session management
    public static void main(String[] args) {

        User user = new User(
                1,
                "Admin",
                "admin@factoryiq.test",
                "ADMIN",
                null
        );

        String token = createSession(user);

        System.out.println("Session created successfully");

        System.out.println("Session valid: "
                + isValid(token));

        User loggedInUser = getUser(token);

        System.out.println("User: "
                + loggedInUser.getName());

        System.out.println("Role: "
                + loggedInUser.getRole());

        removeSession(token);

        System.out.println("Session valid after logout: "
                + isValid(token));
    }
}