# Docker Compose v2 Patterns

Compose patterns that carry a gotcha. Image tags are placeholders: use the current supported release and pin production images (tag and digest, per the Hard Rules in [SKILL.md](../SKILL.md#hard-rules)).

## Contents

- [Ordered Startup](#ordered-startup)
- [Profiles](#profiles)
- [Networking](#networking)
- [Volumes](#volumes)
- [Secrets](#secrets)
- [Multi-File Compose](#multi-file-compose)
- [Compose Watch](#compose-watch)
- [Production Checklist](#production-checklist)

---

## Ordered Startup

`depends_on` defaults to `service_started`, which does not wait for readiness. Use `service_healthy` for databases and caches, and `service_completed_successfully` for a one-shot job such as migrations. Run migrations as their own service, not in the app's startup, so they execute once.

```yaml
services:
  db:
    image: postgres:<version>
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 5s
      timeout: 3s
      retries: 5
      start_period: 10s
    environment:
      POSTGRES_PASSWORD_FILE: /run/secrets/db_password
    secrets: [db_password]

  migrations:
    build: .
    command: ["npm", "run", "migrate"]
    depends_on:
      db: { condition: service_healthy }
    restart: "no"

  api:
    build: .
    depends_on:
      db: { condition: service_healthy }
      migrations: { condition: service_completed_successfully }
```

---

## Profiles

A service with `profiles` starts only when the profile is enabled (`docker compose --profile dev up`); services without one always start. Use profiles for dev tools, monitoring, and one-off jobs such as backups.

```yaml
services:
  adminer:
    image: adminer:<version>
    profiles: ["dev"]
  grafana:
    image: grafana/grafana:<version>
    profiles: ["monitoring"]
```

---

## Networking

Services resolve each other by service name on a shared network. Put the database only on a backend network and mark it `internal: true` to cut external access; the proxy and API join the frontend network.

```yaml
services:
  api: { networks: [frontend, backend] }
  db:  { networks: [backend] }
networks:
  frontend: {}
  backend:
    internal: true   # no route to the outside
```

---

## Volumes

Named volumes hold persistent data (`pgdata:/var/lib/postgresql/data`). Bind mounts (`./src:/app/src`) are for development only. An anonymous volume on `/app/node_modules` keeps the bind mount from shadowing the container's installed dependencies.

Back up a named volume with a profile-gated service that mounts it read-only (`pgdata:/data:ro`) and writes a `tar` to a bind-mounted `./backups`.

---

## Secrets

Mount secrets from files and pass the path through a `*_FILE` variable; do not put credentials in `environment` or in connection URLs.

```yaml
services:
  api:
    environment:
      DB_PASSWORD_FILE: /run/secrets/db_password
    secrets: [db_password]

secrets:
  db_password:
    file: ./secrets/db_password.txt   # gitignored
```

The app reads the file when `DB_PASSWORD_FILE` is set and falls back to `DB_PASSWORD` otherwise. Build the connection string in the app from the file's content.

---

## Multi-File Compose

`docker-compose.yml` is the base and `docker-compose.override.yml` is loaded automatically for development (build target with dev tools, source bind mount, debug port). Production is explicit: `docker compose -f docker-compose.yml -f docker-compose.prod.yml up`, with a registry image (`image: registry.example.com/api:${TAG}`), `restart: unless-stopped`, resource limits, and `logging` with `max-size` and `max-file`.

Compose interpolates `${VAR}` from the shell and from `.env`; use it for image versions and ports, never for secrets. When an `env_file` and `environment` set the same key, `environment` wins.

---

## Compose Watch

```yaml
services:
  api:
    build: .
    develop:
      watch:
        - action: sync            # copy changed source into the container
          path: ./src
          target: /app/src
        - action: rebuild         # rebuild the image on dependency changes
          path: package.json
        - action: sync+restart    # copy, then restart the container
          path: ./config
          target: /app/config
```

Start with `docker compose watch`, or `docker compose up --watch`. `initial_sync: true` on a rule syncs all matching files once at startup.

---

## Production Checklist

A production Compose file combines the patterns above: `deploy.resources` (limits and reservations), `restart: unless-stopped`, a `healthcheck` on every service, `depends_on` with `service_healthy`, `secrets` for credentials, `logging` with `max-size` and `max-file`, and named volumes for persistent data.
