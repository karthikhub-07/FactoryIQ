
package portal;

import com.sun.net.httpserver.HttpServer;
import com.sun.net.httpserver.HttpExchange;

import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;
import java.util.Set;

public class Main {

    public static void main(String[] args) throws IOException {

        HttpServer server = HttpServer.create(
            new InetSocketAddress("127.0.0.1", 8080), 0
        );

        server.createContext("/api/health", Main::health);
        server.createContext("/api/login", Main::login);
        server.createContext("/api/me", Main::profile);
        server.createContext("/api/logout", Main::logout);
        server.createContext("/api/projects", Main::projects);
        server.createContext("/api/issues", Main::issues);
        server.createContext("/api/status", Main::updateStatus);
        server.createContext("/api/activity", Main::activity);
        server.createContext("/api/attachments", Main::attachments);
        server.createContext("/api/attachments/download", Main::downloadAttachment);
        server.createContext("/api/accounts", Main::accounts);
        server.createContext("/api/users", Main::users);

        server.setExecutor(null);
        server.start();

        System.out.println("================================");
        System.out.println("FactoryIQ Backend Started");
        System.out.println("http://localhost:8080");
        System.out.println("================================");

        System.out.println("/api/health");
        System.out.println("/api/login");
        System.out.println("/api/me");
        System.out.println("/api/logout");
        System.out.println("/api/projects");
        System.out.println("/api/issues");
        System.out.println("/api/status");
        System.out.println("/api/activity");
        System.out.println("/api/attachments");
        System.out.println("/api/attachments/download");
        System.out.println("/api/accounts");
        System.out.println("/api/users");
    }

    // HEALTH CHECK

    private static void health(HttpExchange exchange)
            throws IOException {

        if (!checkMethod(exchange, "GET")) return;

        sendResponse(exchange, 200,
            "{\"status\":\"FactoryIQ backend is running\"}");
    }

    // LOGIN

    private static void login(HttpExchange exchange)
            throws IOException {

        if (!checkMethod(exchange, "POST")) return;

        try {

            Map<String, String> form = readForm(exchange);

            String email = form.get("email");
            String password = form.get("password");

            if (email == null || email.isBlank()
                    || password == null || password.isBlank()) {

                throw new IllegalArgumentException(
                    "Email and password are required");
            }

            User user = AuthService.authenticate(email, password);

            if (user == null) {

                sendResponse(exchange, 401,
                    "{\"success\":false,"
                    + "\"message\":\"Invalid email or password\"}");

                return;
            }

            String token = SessionManager.createSession(user);

            sendResponse(exchange, 200,

                "{\"success\":true,"
                + "\"token\":" + quote(token) + ","
                + "\"user\":" + userJson(user) + "}"
            );

        } catch (Exception e) {

            handleError(exchange, e);
        }
    }

    // USER PROFILE

    private static void profile(HttpExchange exchange)
            throws IOException {

        if (!checkMethod(exchange, "GET")) return;

        User user = requireUser(exchange);

        if (user == null) return;

        sendResponse(exchange, 200, userJson(user));
    }

    // LOGOUT

    private static void logout(HttpExchange exchange)
            throws IOException {

        if (!checkMethod(exchange, "POST")) return;

        String token = getToken(exchange);

        if (token != null) {

            SessionManager.removeSession(token);
        }

        sendResponse(exchange, 200,
            "{\"success\":true,"
            + "\"message\":\"Logged out successfully\"}");
    }

    // PROJECT MANAGEMENT

    private static void projects(HttpExchange exchange)
            throws IOException {

        if (handleOptions(exchange)) return;

        User user = requireUser(exchange);

        if (user == null) return;

        try {

            if ("GET".equals(exchange.getRequestMethod())) {

                sendResponse(exchange, 200,
                    ProjectService.getProjects(user));

            } else if ("POST".equals(exchange.getRequestMethod())) {

                Map<String, String> form = readForm(exchange);

                String title = form.get("title");

                int accountId = Integer.parseInt(
                    form.getOrDefault("accountId", "0")
                );

                ProjectService.createProject(
                    user, accountId, title
                );

                sendResponse(exchange, 201,
                    "{\"success\":true,"
                    + "\"message\":\"Project created successfully\"}");

            } else {

                methodNotAllowed(exchange);
            }

        } catch (Exception e) {

            handleError(exchange, e);
        }
    }

    // ISSUE MANAGEMENT

    private static void issues(HttpExchange exchange)
            throws IOException {

        if (handleOptions(exchange)) return;

        User user = requireUser(exchange);

        if (user == null) return;

        try {

            if ("GET".equals(exchange.getRequestMethod())) {

                sendResponse(exchange, 200,
                    IssueService.getIssues(user));

            } else if ("POST".equals(exchange.getRequestMethod())) {

                Map<String, String> form = readForm(exchange);

                int projectId = Integer.parseInt(
                    form.getOrDefault("projectId", "0")
                );

                String title = form.get("title");
                String owner = form.get("owner");

                String severity = form.getOrDefault(
                    "severity", "MEDIUM"
                );

                String description = form.getOrDefault(
                    "description", ""
                );

                String dueDate = form.get("dueDate");

                boolean internalOnly = Boolean.parseBoolean(
                    form.getOrDefault("internalOnly", "false")
                );

                IssueService.createIssue(
                    user,
                    projectId,
                    title,
                    owner,
                    severity,
                    description,
                    dueDate,
                    internalOnly
                );

                sendResponse(exchange, 201,
                    "{\"success\":true,"
                    + "\"message\":\"Issue created successfully\"}");

            } else {

                methodNotAllowed(exchange);
            }

        } catch (Exception e) {

            handleError(exchange, e);
        }
    }

    // STATUS MANAGEMENT

    private static void updateStatus(HttpExchange exchange)
            throws IOException {

        if (!checkMethod(exchange, "POST")) return;

        User user = requireUser(exchange);

        if (user == null) return;

        try {

            Map<String, String> form = readForm(exchange);

            int entryId = Integer.parseInt(
                form.getOrDefault("entryId", "0")
            );

            String status = form.get("status");

            if (status == null || status.isBlank()) {

                throw new IllegalArgumentException(
                    "Status is required");
            }

            StatusService.updateStatus(user, entryId, status);

            sendResponse(exchange, 200,
                "{\"success\":true,"
                + "\"message\":\"Status updated successfully\"}");

        } catch (Exception e) {

            handleError(exchange, e);
        }
    }

    // ACTIVITY HISTORY

    private static void activity(HttpExchange exchange)
            throws IOException {

        if (!checkMethod(exchange, "GET")) return;

        User user = requireUser(exchange);

        if (user == null) return;

        try {

            sendResponse(exchange, 200,
                ActivityService.getActivities(user));

        } catch (Exception e) {

            handleError(exchange, e);
        }
    }

    // ATTACHMENT MANAGEMENT

    private static void attachments(HttpExchange exchange)
            throws IOException {

        if (handleOptions(exchange)) return;

        User user = requireUser(exchange);

        if (user == null) return;

        try {

            if ("GET".equals(exchange.getRequestMethod())) {

                sendResponse(exchange, 200,
                    AttachmentService.getAttachments(user));

            } else if ("POST".equals(exchange.getRequestMethod())) {

                if (!AttachmentService.canUpload(user)) {

                    throw new SecurityException("Access denied");
                }

                String entryHeader = exchange.getRequestHeaders()
                        .getFirst("X-Entry-Id");

                String filename = exchange.getRequestHeaders()
                        .getFirst("X-Filename");

                if (entryHeader == null || filename == null) {

                    throw new IllegalArgumentException(
                        "Missing entry ID or filename");
                }

                int entryId = Integer.parseInt(entryHeader);

                filename = URLDecoder.decode(
                    filename, StandardCharsets.UTF_8
                );

                byte[] contents = exchange.getRequestBody()
                        .readNBytes(AttachmentService.MAX_SIZE + 1);

                AttachmentService.upload(
                    user, entryId, filename, contents
                );

                sendResponse(exchange, 201,
                    "{\"success\":true,"
                    + "\"message\":\"Attachment uploaded successfully\"}");

            } else {

                methodNotAllowed(exchange);
            }

        } catch (Exception e) {

            handleError(exchange, e);
        }
    }

    // ATTACHMENT DOWNLOAD

    private static void downloadAttachment(HttpExchange exchange)
            throws IOException {

        if (!checkMethod(exchange, "GET")) return;

        User user = requireUser(exchange);

        if (user == null) return;

        AttachmentService.Attachment file;

        try {

            String query = exchange.getRequestURI().getQuery();

            if (query == null || !query.matches("id=[0-9]+")) {

                throw new IllegalArgumentException(
                    "Attachment ID required");
            }

            int id = Integer.parseInt(query.substring(3));

            file = AttachmentService.download(user, id);

            if (file == null) {

                sendResponse(exchange, 404,
                    "{\"message\":\"Attachment not found\"}");

                return;
            }

        } catch (Exception e) {

            handleError(exchange, e);
            return;
        }

        String safeFilename = file.filename()
                .replaceAll("[^a-zA-Z0-9._() -]", "_");

        addCorsHeaders(exchange);

        exchange.getResponseHeaders().set(
            "Content-Type", "application/octet-stream"
        );

        exchange.getResponseHeaders().set(
            "Content-Disposition",
            "attachment; filename=\"" + safeFilename + "\""
        );

        exchange.getResponseHeaders().set(
            "Cache-Control", "no-store"
        );

        exchange.getResponseHeaders().set(
            "X-Content-Type-Options", "nosniff"
        );

        exchange.sendResponseHeaders(
            200, file.contents().length
        );

        try (OutputStream os = exchange.getResponseBody()) {

            os.write(file.contents());
        }
    }

    // CUSTOMER ACCOUNT MANAGEMENT

    private static void accounts(HttpExchange exchange)
            throws IOException {

        if (handleOptions(exchange)) return;

        User user = requireUser(exchange);

        if (user == null) return;

        try {

            if ("GET".equals(exchange.getRequestMethod())) {

                sendResponse(exchange, 200,
                    AccountService.getAccounts(user));

            } else if ("POST".equals(exchange.getRequestMethod())) {

                Map<String, String> form = readForm(exchange);

                String name = form.get("name");

                AccountService.createAccount(user, name);

                sendResponse(exchange, 201,
                    "{\"success\":true,"
                    + "\"message\":\"Customer account created successfully\"}");

            } else {

                methodNotAllowed(exchange);
            }

        } catch (Exception e) {

            handleError(exchange, e);
        }
    }

    // USER MANAGEMENT

    private static void users(HttpExchange exchange)
            throws IOException {

        if (handleOptions(exchange)) return;

        User user = requireUser(exchange);

        if (user == null) return;

        if (!"ADMIN".equals(user.getRole())) {

            sendResponse(exchange, 403,
                "{\"message\":\"Admin access required\"}");

            return;
        }

        try {

            if ("GET".equals(exchange.getRequestMethod())) {

                sendResponse(exchange, 200,
                    UserService.getUsers(user));

            } else if ("POST".equals(exchange.getRequestMethod())) {

                Map<String, String> form = readForm(exchange);

                String name = form.get("name");
                String email = form.get("email");
                String password = form.get("password");
                String role = form.get("role");

                String account = form.get("accountId");

                Integer accountId =
                    account == null || account.isBlank()
                    ? null
                    : Integer.parseInt(account);

                UserService.createUser(
                    user,
                    name,
                    email,
                    password,
                    role,
                    accountId
                );

                sendResponse(exchange, 201,
                    "{\"success\":true,"
                    + "\"message\":\"User created successfully\"}");

            } else {

                methodNotAllowed(exchange);
            }

        } catch (Exception e) {

            handleError(exchange, e);
        }
    }

    // AUTHENTICATION VALIDATION

    private static User requireUser(HttpExchange exchange)
            throws IOException {

        String token = getToken(exchange);

        if (token == null || token.isBlank()) {

            sendResponse(exchange, 401,
                "{\"message\":\"Authentication required\"}");

            return null;
        }

        User user = SessionManager.getUser(token);

        if (user == null) {

            sendResponse(exchange, 401,
                "{\"message\":\"Invalid or expired session\"}");

            return null;
        }

        if (!Set.of(
                "ADMIN",
                "MANAGER",
                "ENGINEER",
                "CUSTOMER"
            ).contains(user.getRole())) {

            sendResponse(exchange, 403,
                "{\"message\":\"Access denied\"}");

            return null;
        }

        return user;
    }

    // TOKEN EXTRACTION

    private static String getToken(HttpExchange exchange) {

        String authorization = exchange.getRequestHeaders()
                .getFirst("Authorization");

        if (authorization != null
                && authorization.startsWith("Bearer ")) {

            return authorization.substring(7);
        }

        return null;
    }

    // USER JSON RESPONSE

    private static String userJson(User user) {

        return "{"
            + "\"id\":" + user.getId() + ","
            + "\"name\":" + quote(user.getName()) + ","
            + "\"email\":" + quote(user.getEmail()) + ","
            + "\"role\":" + quote(user.getRole()) + ","
            + "\"accountId\":" + user.getAccountId()
            + "}";
    }

    // READ FORM DATA

    private static Map<String, String> readForm(
            HttpExchange exchange) throws IOException {

        byte[] bytes = exchange.getRequestBody()
                .readNBytes(65537);

        if (bytes.length > 65536) {

            throw new IllegalArgumentException(
                "Form data is too large");
        }

        String body = new String(
            bytes, StandardCharsets.UTF_8
        );

        Map<String, String> form = new HashMap<>();

        if (body.isBlank()) return form;

        for (String pair : body.split("&")) {

            String[] parts = pair.split("=", 2);

            String key = URLDecoder.decode(
                parts[0], StandardCharsets.UTF_8
            );

            String value = parts.length > 1

                ? URLDecoder.decode(
                    parts[1], StandardCharsets.UTF_8
                )

                : "";

            form.put(key, value);
        }

        return form;
    }

    // JSON STRING ESCAPING

    public static String quote(String value) {

        if (value == null) return "null";

        StringBuilder result = new StringBuilder("\"");

        for (char c : value.toCharArray()) {

            switch (c) {

                case '"' -> result.append("\\\"");
                case '\\' -> result.append("\\\\");
                case '\n' -> result.append("\\n");
                case '\r' -> result.append("\\r");
                case '\t' -> result.append("\\t");

                default -> {

                    if (c < 32) {

                        result.append(
                            String.format("\\u%04x", (int) c)
                        );

                    } else {

                        result.append(c);
                    }
                }
            }
        }

        return result.append("\"").toString();
    }

    // ERROR HANDLING

    private static void handleError(
            HttpExchange exchange,
            Exception e) throws IOException {

        if (e instanceof SecurityException) {

            sendResponse(exchange, 403,
                "{\"message\":" + quote(e.getMessage()) + "}");

        } else if (e instanceof IllegalArgumentException) {

            sendResponse(exchange, 400,
                "{\"message\":" + quote(e.getMessage()) + "}");

        } else {

            e.printStackTrace();

            sendResponse(exchange, 500,
                "{\"message\":\"Internal server error\"}");
        }
    }

    // OPTIONS REQUEST HANDLING

    private static boolean handleOptions(
            HttpExchange exchange) throws IOException {

        addCorsHeaders(exchange);

        if ("OPTIONS".equals(exchange.getRequestMethod())) {

            exchange.sendResponseHeaders(204, -1);
            exchange.close();

            return true;
        }

        return false;
    }

    // HTTP METHOD VALIDATION

    private static boolean checkMethod(
            HttpExchange exchange,
            String method) throws IOException {

        if (handleOptions(exchange)) return false;

        if (!method.equals(exchange.getRequestMethod())) {

            methodNotAllowed(exchange);

            return false;
        }

        return true;
    }

    private static void methodNotAllowed(
            HttpExchange exchange) throws IOException {

        sendResponse(exchange, 405,
            "{\"message\":\"Method not allowed\"}");
    }

    // CORS CONFIGURATION

    private static void addCorsHeaders(HttpExchange exchange) {

        exchange.getResponseHeaders().set(
            "Access-Control-Allow-Origin",
            "http://localhost:5173"
        );

        exchange.getResponseHeaders().set(
            "Access-Control-Allow-Methods",
            "GET, POST, OPTIONS"
        );

        exchange.getResponseHeaders().set(
            "Access-Control-Allow-Headers",
            "Content-Type, Authorization, X-Entry-Id, X-Filename"
        );

        exchange.getResponseHeaders().set(
            "Access-Control-Expose-Headers",
            "Content-Disposition"
        );
    }

    // SEND HTTP RESPONSE

    private static void sendResponse(
            HttpExchange exchange,
            int status,
            String response) throws IOException {

        addCorsHeaders(exchange);

        exchange.getResponseHeaders().set(
            "Content-Type",
            "application/json; charset=UTF-8"
        );

        exchange.getResponseHeaders().set(
            "Cache-Control", "no-store"
        );

        byte[] bytes = response.getBytes(
            StandardCharsets.UTF_8
        );

        exchange.sendResponseHeaders(status, bytes.length);

        try (OutputStream os = exchange.getResponseBody()) {

            os.write(bytes);
        }
    }
}
