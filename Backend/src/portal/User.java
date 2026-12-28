package portal;

public class User {

    private final int id;
    private final String name;
    private final String email;
    private final String role;
    private final Integer accountId;

    public User(int id, String name, String email,
                String role, Integer accountId) {

        this.id = id;
        this.name = name;
        this.email = email;
        this.role = role;
        this.accountId = accountId;
    }

    public int getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getEmail() {
        return email;
    }

    public String getRole() {
        return role;
    }

    public Integer getAccountId() {
        return accountId;
    }
}