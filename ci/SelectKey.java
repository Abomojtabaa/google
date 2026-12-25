import java.io.File;
import java.security.KeyStore;
import java.security.PrivateKey;
import java.util.Collections;
import java.util.List;

/** Select a private key without writing alias names or keystore details to the log. */
class SelectKey {
    public static void main(String[] args) throws Exception {
        KeyStore store;
        try {
            store = KeyStore.getInstance(new File(args[0]),
                    System.getenv("ANDROID_KEYSTORE_PASSWORD").toCharArray());
        } catch (Exception e) {
            throw new IllegalArgumentException("Cannot open keystore. Check ANDROID_KEYSTORE_BASE64 and ANDROID_KEYSTORE_PASSWORD.");
        }
        List<String> keys = new java.util.ArrayList<>();
        for (String name : Collections.list(store.aliases())) {
            if (store.entryInstanceOf(name, KeyStore.PrivateKeyEntry.class)) keys.add(name);
        }
        if (keys.isEmpty()) throw new IllegalArgumentException("No private key found in the keystore.");
        String alias = System.getenv("ANDROID_KEY_ALIAS");
        if (alias == null || alias.isEmpty()) {
            if (keys.size() != 1) throw new IllegalArgumentException(
                    "More than one private key. Set the ANDROID_KEY_ALIAS repository secret.");
            alias = keys.get(0);
        }
        if (!store.entryInstanceOf(alias, KeyStore.PrivateKeyEntry.class)
                || alias.startsWith("-") || alias.contains("\n") || alias.contains("\r")) {
            throw new IllegalArgumentException("Invalid ANDROID_KEY_ALIAS.");
        }
        try {
            if (!(store.getKey(alias, System.getenv("ANDROID_KEY_PASSWORD").toCharArray()) instanceof PrivateKey))
                throw new IllegalStateException();
        } catch (Exception e) {
            throw new IllegalArgumentException("Cannot unlock private key. Check ANDROID_KEY_PASSWORD.");
        }
        System.out.print(alias);
    }
}
