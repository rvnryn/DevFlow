# DevFlow Backend

Spring Boot (Java 21, Maven) API for DevFlow.

## Local run

1. Copy `../.env.example` values into your environment (or a local env setup). Do not commit secrets.
2. Ensure Neon/PostgreSQL is reachable via `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`.
3. Run:

```bash
# Windows
.\mvnw.cmd spring-boot:run
```

Health check: `GET http://localhost:8080/api/health`
