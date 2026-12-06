# Personal Website

Multilingual single-page personal website for Yekaterina Idrissova, a KBTU FIT / Information Systems student.

## Run locally

Requires Java 26.

```bash
./mvnw spring-boot:run
```

Open `http://localhost:8080`.

The canonical localized pages are `/ru/index.html`, `/en/index.html`, and `/tt/index.html`. Each is one scrollable page; section links use URL hashes.

## Run with Docker Compose

Docker Compose builds the application from source and binds port 8080 to loopback only:

```bash
docker compose up --build
```

Open `http://localhost:8080`. This default avoids exposing the site over the local network. For public hosting, terminate HTTPS at a trusted reverse proxy or hosting platform instead of exposing this plain-HTTP port directly. Stop the containers with:

```bash
docker compose down
```

## Public deployment

The base Compose file is local-only. For a public deployment, use the Caddy overlay; it keeps the application port private and terminates HTTPS automatically. Point your domain's DNS to the server and allow inbound ports 80 and 443.

PowerShell:

```powershell
$env:SITE_DOMAIN = "your-domain.example"
docker compose -f compose.yaml -f compose.production.yaml up -d --build
```

Linux/macOS:

```bash
SITE_DOMAIN=your-domain.example docker compose -f compose.yaml -f compose.production.yaml up -d --build
```

Caddy stores certificates in Docker volumes. Set `SITE_DOMAIN` to a real hostname; the example value is not a deployable domain.

## Build

```bash
./mvnw clean verify
```

## Static export

```bash
./mvnw spring-boot:run -Dspring-boot.run.arguments="--site.export.enabled=true --site.export.dir=target/site"
```

The export is written to `target/site/`.

## Project layout

- `src/main/java/kz/kbtu/portfolio/` — application, route, and export code
- `src/main/resources/templates/` — one layout and page templates
- `src/main/resources/static/` — CSS and vanilla JavaScript
- `src/main/resources/messages_*.properties` — translated UI text
- `src/test/java/kz/kbtu/portfolio/` — MockMvc and i18n tests
- `src/test/js/` — chess, navigation-hash, and static-export smoke checks
- `diagrams/` — editable PlantUML use-case and component diagram sources
