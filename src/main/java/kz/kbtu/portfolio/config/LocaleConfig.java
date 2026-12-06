package kz.kbtu.portfolio.config;

import java.util.List;
import java.util.Locale;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.support.ReloadableResourceBundleMessageSource;
import org.springframework.context.MessageSource;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.web.servlet.LocaleResolver;

@Configuration
public class LocaleConfig {
    public static final List<Locale> SUPPORTED_LOCALES =
            List.of(Locale.forLanguageTag("ru"), Locale.forLanguageTag("en"), Locale.forLanguageTag("tt"));

    @Bean
    LocaleResolver localeResolver() {
        return new LocaleResolver() {
            @Override
            public Locale resolveLocale(HttpServletRequest request) {
                String uri = request.getRequestURI();
                if (uri.startsWith("/en/")) {
                    return Locale.ENGLISH;
                }
                if (uri.startsWith("/tt/")) {
                    return Locale.forLanguageTag("tt");
                }
                return Locale.forLanguageTag("ru");
            }

            @Override
            public void setLocale(HttpServletRequest request, HttpServletResponse response, Locale locale) {
                // Locale is defined by the URL and is not stored in a session.
            }
        };
    }

    @Bean
    MessageSource messageSource() {
        ReloadableResourceBundleMessageSource source = new ReloadableResourceBundleMessageSource();
        source.setBasename("classpath:messages");
        source.setDefaultEncoding("UTF-8");
        source.setFallbackToSystemLocale(false);
        source.setUseCodeAsDefaultMessage(false);
        return source;
    }
}

