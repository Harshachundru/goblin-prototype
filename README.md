# GOBLIN DB Explorer (prototype)

A React app for browsing SQLite database versions: versions → tables → rows, with search,
sort, sharing and CSV export (one table, or all tables as a zip). There is no backend; the database files are read in the
browser with sql.js.

## Run

Needs Node 20.19 or newer.

    npm install
    npm run dev

Open http://localhost:5173.

| Username | Password  |
|----------|-----------|
| admin    | admin123  |
| viewer   | viewer123 |

Both accounts currently have the same permissions.

## Deploy to GitHub Pages

Every push to `main` builds and publishes the app
([.github/workflows/deploy.yml](.github/workflows/deploy.yml)). One-time setup: in the GitHub
repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.

The site is served at https://harshachundru.github.io/goblin-prototype/

## Add a database version

Copy the file into that database's folder under `databases/`, for example
`databases/landcover_lca/landcover_lca_database_0.4.0.db`. The folder name groups the versions
on the dashboard, and the number at the end of the file name becomes the version label. A new
folder adds a new database. Files appear in the app automatically (rebuild if you are serving
a build). "Open database file" in the sidebar opens a file for the current tab only.

## Limits

- **The login is not security.** Accounts are checked in the browser, and anyone who can reach
  a hosted copy can download the database files directly. Do not host sensitive data this way.
- Share links work only for people who can reach the running app.
- Each database is loaded fully into memory, which suits small files.
