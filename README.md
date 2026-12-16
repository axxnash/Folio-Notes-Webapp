# Folio

A minimal, responsive workspace for text notes. Built for the SuduAI Intern Full Stack Web Developer pre-task using **Vue.js, Node.js/Express, MySQL, and JavaScript**.

**Deployment:** Docker and Railway configuration are included. A public live URL still requires deployment to a connected hosting account. See [deployment instructions](docs/DEPLOYMENT.md).

## Features

- Create, read, update, and delete notes with a title and content.
- Confirmation before deletion, plus protection against accidentally discarding unsaved edits.
- Search titles and content; sort by last edit, title, or creation date.
- Pin useful notes and filter them in a dedicated view.
- Soft pastel note colors, grid/list layouts, word counts, and text-file downloads.
- Responsive layouts, keyboard shortcuts (`N` for new note and `/` to search), accessible native dialogs, visible focus states, and reduced-motion support.
- Animate.css entrance fades, staggered note cards, and smooth dialog/notification appearance with reduced-motion support.
- Real MySQL persistence, loading/empty/error states, and retryable save errors. Notes are never stored in browser localStorage; only the layout preference is.

## Stack

| Layer | Choice |
| --- | --- |
| Frontend | Vue 3 Composition API, JavaScript Single-File Components, Vite |
| Styling | Custom responsive CSS, locally bundled DM Sans font, Lucide icons, Animate.css |
| API | Node.js 22+, Express 5, JSON REST endpoints |
| Database | MySQL 8+, mysql2/promise, prepared statements, utf8mb4 |
| Testing | Node's test runner, Supertest, optional real-MySQL integration suite |
| Deployment | One Express service serves the built Vue app and API; Docker Compose includes MySQL |

## Run on this prepared Windows computer

The current workspace already has dependencies, an ignored `.env`, and an isolated MySQL database on port 3307. Keep the existing `.env`.

Open two VS Code PowerShell terminals in `C:\Users\abina\SuduAI`:

Terminal 1 (wait for MySQL to report ready for connections):

```powershell
npm.cmd run db:local
```

Terminal 2:

```powershell
npm.cmd run dev
```

Open **http://localhost:5173** and keep both terminals open. Use Ctrl+C to stop them. The helper starts the existing project database; it does not initialize a new database or alter the system MySQL service. If this project is copied to another computer, follow the general setup below instead.

## Run locally

Requirements: **Node.js 22.12+**, npm, and **MySQL 8+**.

```sh
npm install
```

On Windows PowerShell, use `npm.cmd` in place of `npm` if script execution policy blocks `npm.ps1`.

Copy `.env.example` to `.env` and enter your MySQL settings. Do not commit `.env`.

Create a database and app user using a MySQL administrator (replace the example password):

```sql
CREATE DATABASE folio CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'folio'@'localhost' IDENTIFIED BY 'choose-a-long-random-password';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, INDEX ON folio.* TO 'folio'@'localhost';
```

For MySQL 8 caching_sha2_password authentication, either configure verified TLS (`DB_SSL=true`, plus `DB_SSL_CA_FILE` if needed), or pin the server public key with `DB_SERVER_PUBLIC_KEY_FILE=/path/to/mysql/data/public_key.pem`. For loopback-only local development, `DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true` is an alternative; leave it false for untrusted networks.

Then initialize the table and start development:

```sh
npm run db:setup
npm run dev
```

Open **http://localhost:5173**. Vite proxies `/api` to Express on port 3000. If you change the API port, update the proxy target in `vite.config.js` too. `db:setup` is safe to rerun; it does not remove existing records. The API also ensures the table exists when it starts.

The workspace starts empty. To add five editable sample notes:

```sh
npm run db:seed
```

The seed only inserts into an empty workspace and leaves existing notes untouched.

### Production mode

```sh
npm run build
npm start
```

Open **http://localhost:3000**. Express serves the compiled frontend and the API from the same origin. For container setup, see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | Express listening port |
| `DB_HOST` | `127.0.0.1` | MySQL host |
| `DB_PORT` | `3306` | MySQL port |
| `DB_USER` | `folio` | MySQL application user |
| `DB_PASSWORD` | empty | MySQL password; set this explicitly |
| `DB_NAME` | `folio` | Database name |
| `MYSQL_URL` | unset | Full MySQL connection URL; takes precedence over DB_* connection settings |
| `DB_SSL` | `false` | Set `true` for a provider requiring verified TLS |
| `DB_SSL_CA_FILE` | unset | PEM CA certificate path for verified TLS |
| `DB_SERVER_PUBLIC_KEY_FILE` | unset | Trusted MySQL RSA public key for non-TLS authentication |
| `DB_ALLOW_PUBLIC_KEY_RETRIEVAL` | `false` | Explicit opt-in for trusted local/private database networks |
| `MYSQL_TEST_URL` | unset | Separate database ending in `_test`, used only by integration tests |

## REST API

Successful responses use `{ "data": ... }`; failures use `{ "error": { "message": "...", "fields": {} } }`. The optional `fields` property identifies invalid form fields.

| Method | Path | Result |
| --- | --- | --- |
| GET | `/api/health` | Database readiness; 200 or 503 |
| GET | `/api/notes` | All notes, newest edit first |
| GET | `/api/notes/:id` | One note, or 404 |
| POST | `/api/notes` | Create a note; 201 and Location header |
| PUT | `/api/notes/:id` | Replace a note's editable fields; 200 or 404 |
| DELETE | `/api/notes/:id` | Delete a note; 204 or 404 |

Example create/update payload:

```json
{
  "title": "A thought for later",
  "content": "Build something small, and make it useful.",
  "color": "sage",
  "pinned": true
}
```

Title and content are required strings and trimmed before saving. Titles are limited to 120 JavaScript characters and content to 20,000. Supported colors are `paper`, `peach`, `sage`, `lavender`, and `sky`; omitted color/pinned values default to `paper` and `false`. PUT is a full update: send title, content, and any optional values you want to preserve. Responses include `id`, `createdAt`, and `updatedAt` (UTC ISO timestamps).

The server validates positive integer IDs and field types, uses prepared statements for all note values, limits JSON request size, applies Helmet headers, and avoids leaking database errors. Vue renders note text through interpolation rather than raw HTML.

## Tests and verification

```sh
npm test
npm run build
npm run test:integration
```

The integration suite skips when `MYSQL_TEST_URL` is unset. To run it, create a separate database such as `folio_test`, grant the test user access, and set the URL in `.env`. The suite refuses a database name without the `_test` suffix, creates only its own records, and deletes them after the test. It verifies actual HTTP CRUD against MySQL, Unicode, injection-like text, and persistence through a second independent connection pool.

The regular tests cover HTTP response contracts, input validation, malformed and oversized JSON, missing records, database failure handling, health checks, and response headers. Their in-memory repository is explicitly a test double; the running app always requires MySQL.

See [verification notes](docs/VERIFICATION.md) for the checks actually completed in this workspace.

## Project structure

```text
client/
  src/App.vue              Workspace state and CRUD orchestration
  src/components/          Note cards, editor, native dialog, icons
  src/lib/api.js           Async fetch client and API error handling
  src/style.css            Responsive visual design
server/
  app.js                   REST routes and error middleware
  database.js              MySQL pool, schema initialization, repository
  validation.js            Shared API validation rules
  config.js                Environment and MySQL URL configuration
  index.js                 Startup and graceful shutdown
database/
  schema.sql               Persistent notes table
  setup.js                 Database/table initialization
  seed.js                  Optional sample notes
tests/                     API, validation, and MySQL tests
docs/                      Deployment and verification notes
Dockerfile                 Multi-stage production image
compose.yaml               App + persistent MySQL database
railway.json               Hosting build and readiness configuration
```

## Development Process

AI assistance was used to generate and refine the implementation. The examples below quote the actual request and attached task requirements supplied to Codex; the verification notes record which checks were executed. These are AI-assisted implementation decisions, not a claim that the candidate personally wrote or reviewed every line.

### 1. Technology stack and application architecture

- **Prompt summary:** "Develop the notes management application using Vue.js for the frontend, Node.js with Express for the REST API, MySQL for persistent data storage, and JavaScript as the primary programming language. Maintain a clear separation between frontend, backend, and database responsibilities. Additional libraries and tools may be introduced where appropriate, provided they comply with the assessment requirements."

- **AI output:** A Vue Single-File Component frontend, Express REST API, mysql2 database repository, and Docker deployment configuration.

- **Modification/verification:** Maintained a single root npm project and a unified production HTTP service to simplify deployment. Added a real MySQL integration test to verify database persistence rather than relying solely on mocked repository tests.

- **Reason:** The selected technology stack aligns with the assessment requirements. Serving the compiled Vue frontend through Express simplifies production deployment, reduces configuration overhead, and eliminates unnecessary cross-origin communication between the frontend and backend.

### 2. Light visual design and note interactions

- **Prompt summaries:**
  - "Design a clean and minimalist user interface that prioritises usability, readability, and intuitive navigation."
  - "Refine the interface using a light colour palette, subtle visual accents, and consistent spacing while maintaining a minimalist appearance."
  - "Implement a confirmation dialog before deleting a note to prevent accidental data loss and provide clear feedback during note management operations."

- **AI output:** A responsive notes workspace featuring sage-green accents, pastel note cards, a compact header, horizontal filters, a simplified note editor, and a deletion confirmation dialog.

- **Modification/verification:** Used the native HTML `<dialog>` element to support modal focus management. Set the default focus of the deletion confirmation dialog to "Keep note" to reduce accidental deletions. Retained the editor contents after unsuccessful save operations and introduced an unsaved-changes confirmation prompt. Reviewed application behaviour through API testing and browser-based verification.

- **Reason:** The interface was designed to balance visual simplicity with usability. Soft colours, subtle shadows, and consistent spacing establish a clear visual hierarchy without distracting users from their notes. Confirmation dialogs and error-handling mechanisms improve reliability and prevent unintended data loss.

### 3. Animation, testing, and delivery

- **Prompt summaries:**
  - "Integrate Animate.css to introduce subtle animations and transitions that enhance the user experience without compromising application performance or usability."
  - "Implement automated tests to verify CRUD operations, API responses, input validation, and database persistence. Review responsive layouts and user interactions to ensure consistent application behaviour."
  - "Prepare the application for deployment and provide clear documentation covering environment configuration, installation, testing, and execution."

- **AI output:** Animate.css transitions for headings, note cards, dialogs, empty states, and notifications, together with HTTP and validation tests, a dedicated MySQL persistence test suite, responsive CSS, and deployment documentation.

- **Modification/verification:** Isolated integration test records within a dedicated `_test` database to avoid interference with application data. Tested Unicode characters and injection-like inputs to evaluate input handling. Bundled fonts locally to reduce external dependencies. Documented installation procedures, test results, and deployment status in `docs/VERIFICATION.md`.

- **Reason:** Animation durations were limited to 220–500 ms, with card staggering capped at 275 ms, to maintain a responsive interface. Reduced-motion preferences are respected to improve accessibility. Automated testing helps identify regressions in critical application functionality, while database integration tests verify actual persistence. Clear technical documentation ensures that the application setup and verification procedures are reproducible for reviewers.


## Assessment scope

Folio is a shared workspace without login or per-user ownership, as authentication was not required by the brief. It manages text notes rather than uploaded binary files. Pagination and multi-user conflict resolution are outside this small assessment. Deployment instructions include the remaining hosting steps; do not submit a placeholder URL as a live deployment.

## Technical references

- [Animate.css documentation](https://animate.style/)
- [Vue: Quick Start](https://vuejs.org/guide/quick-start.html)
- [Express: error handling](https://expressjs.com/en/5x/guide/error-handling/)
- [mysql2: prepared statements](https://sidorares.github.io/node-mysql2/docs/documentation/prepared-statements)
- [Railway: MySQL](https://docs.railway.com/databases/mysql)