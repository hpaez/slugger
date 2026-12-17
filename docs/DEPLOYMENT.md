# Deployment

How to put slugger in production on Cloudflare: a D1 database, the Worker on its own domain,
and the admin panel behind Cloudflare Access. Everything here fits in Cloudflare's free plans.

The guide uses `hpaez.link` as the domain; replace it with yours.

## Contents

1. [Before you start](#1-before-you-start)
2. [Create the database](#2-create-the-database)
3. [Point the Worker at your domain](#3-point-the-worker-at-your-domain)
4. [Set the secrets](#4-set-the-secrets)
5. [Deploy](#5-deploy)
6. [Protect the admin panel with Cloudflare Access](#6-protect-the-admin-panel-with-cloudflare-access)
7. [Deploy from GitHub Actions (optional)](#7-deploy-from-github-actions-optional)
8. [Day-to-day operations](#8-day-to-day-operations)

## 1. Before you start

You need:

- A Cloudflare account, with the domain added as a zone whose status is **Active** (its
  nameservers point to Cloudflare).
- The repository cloned, with dependencies installed (`npm ci`, Node.js as in
  `.node-version`), or the Docker setup from the README.
- Wrangler signed in to your account:

  ```sh
  npx wrangler login
  npx wrangler whoami   # shows the account and its ID
  ```

The Worker serves the whole domain: `https://hpaez.link/<slug>` redirects, `/admin` is the
panel and `/healthz` answers `ok`. Before going further, look at the domain's DNS records in
the dashboard (**your domain** > **DNS** > **Records**). A record on the bare domain (`A`,
`AAAA` or `CNAME` named `hpaez.link` or `@`) blocks the Worker's custom domain and must be
removed first, which takes down whatever it served. Mail records (`MX`, `TXT`) are not
affected.

## 2. Create the database

```sh
npx wrangler d1 create slugger
```

Wrangler prints the new database's `database_id`. Put it in `wrangler.jsonc`, replacing the
placeholder of zeros. The ID is not a secret: only someone with access to your account can
use it, so it is committed like the rest of the configuration.

```jsonc
"d1_databases": [
  {
    "binding": "DB",
    "database_name": "slugger",
    "database_id": "<the ID that wrangler printed>",
    "migrations_dir": "migrations",
  },
],
```

Then create the tables in the remote database:

```sh
npm run db:migrate:remote
```

## 3. Point the Worker at your domain

Add the custom domain to `wrangler.jsonc`, and turn off the `workers.dev` address and preview
URLs so the Worker answers only on your domain:

```jsonc
"routes": [{ "pattern": "hpaez.link", "custom_domain": true }],
"workers_dev": false,
"preview_urls": false,
```

On deploy, Cloudflare creates the DNS record and the certificate for the domain itself.

## 4. Set the secrets

Each command asks for the value, so it never lands in your shell history or in the
repository. Secrets survive later deploys.

```sh
# Salt for the anonymous visitor IDs that count unique visitors. Use a long random value,
# for example the output of `openssl rand -hex 32`, and never change it: a new salt makes
# every returning visitor count as new.
npx wrangler secret put VISITOR_ID_SALT

# Time zone for dates in the panel, for example America/Santiago (UTC when unset).
npx wrangler secret put ADMIN_TIME_ZONE
```

`ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` come in step 6. Until both are set, the panel refuses
everyone, so it is never open by mistake.

## 5. Deploy

```sh
npm run deploy
```

This applies any pending migrations, then uploads the Worker and its static files. Check it:

- `https://hpaez.link/healthz` answers `ok`.
- `https://hpaez.link/admin` answers `403 Forbidden`, because Access is not set up yet.

## 6. Protect the admin panel with Cloudflare Access

Access asks for sign-in before any request reaches `/admin`, and the Worker then checks the
token Access adds. Access is free for up to 50 users.

1. **Turn on Zero Trust.** In the dashboard, open **Zero Trust**. The first time, it asks
   for a team name and a plan: pick the **Free** plan. The team name gives your team
   domain, `<team-name>.cloudflareaccess.com` (shown later under **Settings**).
2. **Sign-in method.** Under **Settings** > **Authentication**, keep **One-time PIN**: Access
   emails a code to the address you sign in with. You can add Google, GitHub or another
   identity provider instead.
3. **Create the application.** Go to **Access controls** > **Applications** > **Create new
   application** > **Self-hosted and private** > **Add public hostname**:
   - **Domain**: `hpaez.link`, **Path**: `admin`. This covers `/admin` and every page under
     it.
   - **Access policies**: create a policy with the action **Allow** and an **Include** rule
     of type **Emails** listing the people who may use the panel.
   - Save with **Create**.
4. **Copy the audience tag.** Edit the application and copy the **Application Audience (AUD)
   Tag** from **Additional settings**.
5. **Give both values to the Worker:**

   ```sh
   npx wrangler secret put ACCESS_TEAM_DOMAIN   # e.g. your-team.cloudflareaccess.com
   npx wrangler secret put ACCESS_AUD           # the AUD tag from step 4
   ```

6. **Check it** in a private browser window: `https://hpaez.link/admin` asks for your email
   and a code, then shows the panel with your email in the footer. An email that the policy
   does not list never gets a code.

If the panel answers `403 Forbidden` after you sign in, the Worker rejected the token: check
that both secrets are set, that the team domain is the one shown in Zero Trust, and that the
AUD tag belongs to this application.

## 7. Deploy from GitHub Actions (optional)

Two workflows can do steps 2 to 5 from GitHub, with nothing to install locally:

- **Provision** (`.github/workflows/provision.yml`) finds or creates the `slugger` D1
  database and prints its ID in the run summary.
- **Deploy** (`.github/workflows/deploy.yml`) refuses the placeholder database ID, runs the
  tests, applies pending migrations, deploys, then sets the Worker secrets: it generates
  `VISITOR_ID_SALT` once on the first deploy, and copies `ADMIN_TIME_ZONE`,
  `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` from the environment's variables when they are set.

To use them:

1. **Create an API token** in the dashboard under **My Profile** > **API Tokens** > **Create
   Token**, starting from the **Edit Cloudflare Workers** template. Add the permission
   **Account** > **D1** > **Edit** so it can create the database and apply migrations. Limit
   **Account Resources** to your account and **Zone Resources** to the domain.
2. **Create a GitHub environment** named `production` (**Settings** > **Environments**), with
   two secrets: `CLOUDFLARE_API_TOKEN` (the token) and `CLOUDFLARE_ACCOUNT_ID` (shown in
   the dashboard under **Workers & Pages**, or by `wrangler whoami`). You can also require
   your approval for each deploy there.
3. **Run Provision** from **Actions** > **Provision** > **Run workflow**, and put the
   printed ID in `wrangler.jsonc` (step 2), together with the domain settings (step 3).
4. **Add environment variables** to `production`: `ADMIN_TIME_ZONE` (for example
   `America/Santiago`) now, and `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` once Access is set up
   (step 6).
5. **Run Deploy** from **Actions** > **Deploy** > **Run workflow**. Run it again after
   changing any of the variables.
6. **To deploy every merge** to `main`, add the repository variable `DEPLOY_ON_PUSH` with the
   value `true` (**Settings** > **Secrets and variables** > **Actions** > **Variables**).

## 8. Day-to-day operations

| Task                         | Command                                                                     |
| ---------------------------- | --------------------------------------------------------------------------- |
| Deploy the current code      | `npm run deploy`                                                            |
| See live logs                | `npx wrangler tail`                                                         |
| Go back to the last version  | `npx wrangler rollback` (code only; the database keeps its schema and data) |
| Back up the database         | `npx wrangler d1 export slugger --remote --output backup.sql`               |
| Restore to a point in time   | `npx wrangler d1 time-travel restore slugger --timestamp <ISO time>`        |
| List or change secrets       | `npx wrangler secret list`, `npx wrangler secret put <NAME>`                |
| Run SQL against the database | `npx wrangler d1 execute slugger --remote --command "<SQL>"`                |

Migrations only move forward. To undo one, write a new migration that reverses it.

The database stores visitors' IP addresses and approximate locations: treat backups and
exports as personal data, and keep them out of issues, chats and public storage.
