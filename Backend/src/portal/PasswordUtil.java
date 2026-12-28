package portal;

import java.security.SecureRandom;
import java.security.MessageDigest;
import java.util.Base64;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;

public final class PasswordUtil {

    private PasswordUtil() {
    }

    // Generate a random salt
    public static String generateSalt() {

        byte[] salt = new byte[16];

        new SecureRandom().nextBytes(salt);

        return Base64.getEncoder().encodeToString(salt);
    }

    // Convert password into a secure hash
    public static String hashPassword(String password, String salt) {

        PBEKeySpec spec = new PBEKeySpec(
                password.toCharArray(),
                Base64.getDecoder().decode(salt),
                600000,
                256
        );

        try {
            SecretKeyFactory factory =
                    SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256");

            byte[] hash = factory.generateSecret(spec).getEncoded();

            return Base64.getEncoder().encodeToString(hash);

        } catch (Exception e) {
            throw new IllegalStateException("Password hashing failed", e);
        } finally {
            spec.clearPassword();
        }
    }

    // Verify the entered password
    public static boolean verifyPassword(
            String password, String salt, String storedHash) {

        String calculatedHash = hashPassword(password, salt);

        return MessageDigest.isEqual(
                Base64.getDecoder().decode(calculatedHash),
                Base64.getDecoder().decode(storedHash)
        );
    }

    // Test password hashing
    public static void main(String[] args) {

        String password = "Factory@123";

        String salt = generateSalt();

        String hash = hashPassword(password, salt);

        System.out.println("Salt: " + salt);
        System.out.println("Password Hash: " + hash);

        System.out.println("Password Verified: "
                + verifyPassword(password, salt, hash));
    }
}