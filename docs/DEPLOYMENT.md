# Deploy Folio with MySQL

The production build is served by Express. This keeps the Vue UI and API on one origin, so there is no CORS configuration or separate frontend deployment to maintain.

## Railway

1. Push this project to a GitHub repository. Do not commit `.env`, `.local`, or `node_modules`.
2. Create a Railway project and add a **MySQL** database service.
3. Add an application service from the repository. Railway reads the included `Dockerfile` and `railway.json`.
4. On the application service, set `MYSQL_URL` to `${{MySQL.MYSQL_URL}}` (replace `MySQL` if you renamed the database service) and `NODE_ENV=production`. For the private-network MySQL service, set `DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true` so mysql2 can negotiate caching_sha2_password authentication. If connecting across a public network, configure verified TLS instead (`DB_SSL=true`, and `DB_SSL_CA_FILE` when a private CA is required). Keep database traffic on Railway's private network. Do not set DB_HOST or DB_PASSWORD as well when using MYSQL_URL.
5. Deploy. The application creates its notes table on startup. The database supplied by Railway already exists; no manual seed is required. The MySQL user must be able to create tables in that database.
6. In **Settings → Networking**, generate an HTTP domain for the application service. Railway supplies the PORT environment variable; the server listens on 0.0.0.0.
7. Open the generated HTTPS URL and create a note. Reload to confirm persistence, edit it, and verify both canceling and confirming deletion. `/api/health` should return `{"status":"ok","database":"connected"}`.
8. Add the actual URL to the top of README.md and submit it using the assessment link from your email.

A hosting account and connected repository are required to complete these steps. No live URL has been created as part of the source code itself.

References: [Railway MySQL](https://docs.railway.com/databases/mysql), [Railway Dockerfiles](https://docs.railway.com/guides/dockerfiles), [Railway public networking](https://docs.railway.com/guides/public-networking).

## Docker Compose

Install Docker Engine/Desktop with Compose. Add these two values to your `.env`:

```dotenv
COMPOSE_DB_PASSWORD=choose-a-long-random-app-password
COMPOSE_ROOT_PASSWORD=choose-a-different-long-random-root-password
```

Then run:

```sh
docker compose up --build -d
```

Open http://localhost:3000 (or the PORT configured in `.env`). The Compose app explicitly permits RSA public-key retrieval only on its private database network. MySQL is internal to the Compose network and persists in the `mysql_data` named volume. Use `docker compose logs -f app` to inspect startup and `docker compose down` to stop; the database volume remains. To insert the optional sample notes, run `docker compose exec app node database/seed.js`.

To host the containers on your own server, put an HTTPS reverse proxy in front of the application and configure regular database backups.

## Scope

This assessment implements a shared notes workspace without authentication. Anyone who can access the app can manage its notes. Use non-sensitive demonstration content for an assessment deployment. Add authentication and per-user ownership before using it as a personal notes service on the public internet.