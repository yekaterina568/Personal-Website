package kz.kbtu.portfolio.i18n;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.io.IOException;
import java.io.InputStream;
import java.util.Properties;
import java.util.Set;
import org.junit.jupiter.api.Test;

class MessageBundleParityTest {
    private static final Set<String> LANGUAGES = Set.of("ru", "en", "tt");

    @Test
    void AC07_messageKeysHaveParityAcrossAllLanguages() throws IOException {
        Set<String> expected = null;
        for (String language : LANGUAGES) {
            Properties properties = load(language);
            Set<String> keys = properties.stringPropertyNames();
            if (expected == null) {
                expected = keys;
            } else {
                assertEquals(expected, keys, "Key mismatch in " + language);
            }
        }
    }

    private Properties load(String language) throws IOException {
        Properties properties = new Properties();
        try (InputStream input = getClass().getClassLoader()
                .getResourceAsStream("messages_" + language + ".properties")) {
            properties.load(input);
        }
        return properties;
    }
}
