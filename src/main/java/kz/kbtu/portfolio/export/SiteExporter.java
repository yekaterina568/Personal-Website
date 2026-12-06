package kz.kbtu.portfolio.export;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.List;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(name = "site.export.enabled", havingValue = "true")
public class SiteExporter implements ApplicationRunner {
    private static final List<String> LANGUAGES = List.of("ru", "en", "tt");
    private static final List<String> PAGES = List.of("index", "404");

    private final String outputDir;
    private final int serverPort;

    public SiteExporter(
            @org.springframework.beans.factory.annotation.Value("${site.export.dir:target/site}") String outputDir,
            @org.springframework.beans.factory.annotation.Value("${server.port:8080}") int serverPort) {
        this.outputDir = outputDir;
        this.serverPort = serverPort;
    }

    @Override
    public void run(ApplicationArguments args) throws Exception {
        Path root = Path.of(outputDir).toAbsolutePath();
        Files.createDirectories(root);
        for (String lang : LANGUAGES) {
            for (String page : PAGES) {
                exportPage(lang + "/" + page + ".html", "/" + lang + "/" + page + ".html", root);
            }
        }
        exportPage("404.html", "/404.html", root);
        exportPage("index.html", "/ru/index.html", root);
        Path index = root.resolve("index.html");
        if (Files.exists(index)) {
            String html = Files.readString(index, StandardCharsets.UTF_8)
                    .replace("../ru/", "ru/")
                    .replace("../en/", "en/")
                    .replace("../tt/", "tt/")
                    .replace("../css/", "css/")
                    .replace("../js/", "js/")
                    .replace("../img/", "img/");
            Files.writeString(index, html, StandardCharsets.UTF_8);
        }
        copyStaticResources(root);
    }

    private void exportPage(String outputName, String requestPath, Path root) throws IOException, InterruptedException {
        HttpClient client = HttpClient.newHttpClient();
        HttpRequest request = HttpRequest.newBuilder(URI.create("http://localhost:" + serverPort + requestPath))
                .GET()
                .build();
        HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        if (response.statusCode() >= 400) {
            throw new IOException("Export failed for " + requestPath + ": HTTP " + response.statusCode());
        }
        Path output = root.resolve(outputName);
        Files.createDirectories(output.getParent());
        Files.writeString(output, response.body(), StandardCharsets.UTF_8);
    }

    private void copyStaticResources(Path root) throws IOException {
        PathMatchingResourcePatternResolver resolver = new PathMatchingResourcePatternResolver();
        for (Resource resource : resolver.getResources("classpath:/static/**/*")) {
            if (resource.isReadable()) {
                String url = resource.getURL().toExternalForm();
                int staticPath = url.lastIndexOf("/static/");
                if (staticPath < 0) {
                    throw new IOException("Static resource is outside the static classpath: " + url);
                }
                Path destination = root.resolve(url.substring(staticPath + "/static/".length()));
                Files.createDirectories(destination.getParent());
                try (var input = resource.getInputStream()) {
                    Files.copy(input, destination, StandardCopyOption.REPLACE_EXISTING);
                }
            }
        }
    }
}
