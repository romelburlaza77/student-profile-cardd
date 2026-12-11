# Student Portal

React frontend and Express API for student records, backed by MySQL or MariaDB.

## Run locally

1. Install Node.js and start MySQL/MariaDB.
2. Create a database and compatible `students` table using [`database/schema.sql`](./database/schema.sql).
3. Copy `.env.example` to `.env` and set your local database values.
4. Run `npm install`, then `npm run dev` and open the URL printed by Vite.

The table needs `id`, `student_name`, `student_id`, `course`, `year_level`, `section`, `email`, and `is_deleted` columns. The `.env` file is private and ignored by Git.

## Upload to GitHub with GitHub Desktop

1. Install and sign in to GitHub Desktop.
2. Choose **File → Add local repository**, then select this project folder. If it says the folder is not a Git repository, choose the option to create a repository there.
3. Confirm the local path is this project folder. Keep the existing `.gitignore` and do not add `.env`.
4. Commit the project, then choose **Publish repository**. A private repository is a good default; Vercel can deploy from a private repository after you connect GitHub.

Before publishing, check that `.env`, `node_modules`, and `dist` are not included in the changes list. `.env` contains database credentials and must stay private.

## Deploy on Vercel

1. Create or sign in to Vercel and choose **Add New → Project**.
2. Import the GitHub repository. Vercel should detect the included `vercel.json`; the build command is `npm run build` and the output folder is `dist`.
3. In the project settings, add these server-side environment variables using credentials for a remotely hosted MySQL/MariaDB database:

   - `DB_HOST`
   - `DB_PORT`
   - `DB_USER`
   - `DB_PASSWORD`
   - `DB_NAME`
   - `DB_TABLE` (usually `students`)

   Do not add database credentials as `VITE_` variables. Do not use `127.0.0.1` or your local Laragon database values on Vercel; Vercel needs a database host it can reach over the internet. Restrict the database user to this app's database and use a provider connection option that permits Vercel's serverless functions.

4. Deploy. The site and `/api/students` endpoints are served by this project. If you add or change environment variables later, redeploy for them to take effect.

For a new database, create it with the SQL in [`database/schema.sql`](./database/schema.sql), using your database provider's SQL console. Keep backups of any real student records.

## Deployment notes

`api/[...path].js` adapts the Express API for Vercel functions. `server/index.js` remains the local API entry point. The database connection uses the same `DB_*` environment variables in both environments.
