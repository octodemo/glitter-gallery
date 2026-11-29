# ✨ Glitter Gallery

[![CI](https://github.com/ldennington/glitter-gallery/actions/workflows/ci.yml/badge.svg)](https://github.com/ldennington/glitter-gallery/actions/workflows/ci.yml)

🔗 [**Live site**](https://glitter-gallery-h6aqh3fbcpexc8hn.centralus-01.azurewebsites.net)

An e-commerce storefront for hand-mixed, ethically sourced glitter. 🦄

Built with
[Next.js](https://nextjs.org), [Prisma](https://www.prisma.io/), and PostgreSQL.

---

## 🛠️ Local Development Setup

### Prerequisites

- [Node.js](https://nodejs.org/) (v22+)
- [Docker](https://www.docker.com/)

### 1. Clone the repo

```bash
git clone https://github.com/ldennington/glitter-gallery.git
```

### 2. Start a local PostgreSQL database

```bash
docker run --name glitter-gallery-server \
  -e POSTGRES_USER=glitter \
  -e POSTGRES_PASSWORD=<any-password-you-choose> \
  -e POSTGRES_DB=glitter-gallery-db \
  -p 5432:5432 \
  -d postgres:16
```

### 2. Configure environment variables

Create a `.env` file in the project root:

```env
# PostgreSQL (must match Docker settings above)
DATABASE_URL="postgresql://glitter:<your-chosen-password>@localhost:5432/glitter-gallery-db"
```

> ⚠️ Never commit secrets. The `.env` file is already in `.gitignore`.

### 3. Install dependencies

```bash
npm install
```

### 4. Set up and seed the database

```bash
npm run prisma:generate   # Generate the Prisma client
npm run db:push           # Push the schema to your database
npm run db:seed           # Seed with sample glitter products
```

### 5. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the site.

---

## 🧪 Linting & Building

The cart is saved in browser session storage for the current tab, so page
reloads do not lose it. Placing an order clears it.

```bash
npm test        # Unit and cart regression tests
npm run lint    # ESLint
npm run build   # Production build
```

## Campaign review

The [campaign reviewer](.github/workflows/campaign-review.md) checks
promotion-related pull requests against an explicitly linked campaign brief,
storefront copy, and the existing CI results. It posts a
non-blocking review for actionable findings or missing information; it does not
change or merge code. Link the campaign brief in the pull request so its terms
can be checked. The existing web-team review workflow remains separate.

The reviewer runs on same-repository pull requests that touch `src/`, `prisma/`,
or `public/`, when the triggering actor has write access. After editing the
reviewer, run `gh aw compile campaign-review` and commit both the Markdown
source and generated `.lock.yml` file.

## Automatic CI/CD repair

The [CI failure repair agent](.github/workflows/ci-failure-repair.md) reacts to
failed **CI** and **CD** runs on `main`. It diagnoses failed-step logs and opens
one minimal draft repair PR for application or CI/CD workflow defects. Stale
runs and duplicate incidents are skipped. Credential, infrastructure, and
production database problems become actionable issues instead of speculative
code changes. It never merges, deploys, accesses production, or disables checks.
Pull-request failures are excluded to avoid executing untrusted PR code.

Before enabling repairs, install a GitHub App on `octodemo/glitter-gallery`
with repository permissions **Contents: read/write**, **Pull requests:
read/write**, **Issues: read/write**, and **Workflows: read/write**. Set the
repository Actions variable `CI_REPAIR_APP_ID` to its client ID and the Actions
secret `CI_REPAIR_APP_PRIVATE_KEY` to its private key. The App is used only for
safe-output writes; its commits trigger normal CI on repair PRs. Organization
Copilot billing must allow Actions inference through `copilot-requests: write`.
Missing configuration prevents successful operation.

Merge both the Markdown source and generated `.lock.yml` into `main` to activate
the completion trigger; existing failures are not replayed automatically.
After editing the agent, run `gh aw compile ci-failure-repair` and include the
regenerated lock file. Review and merge each repair normally; deployment and
production migration checks still run through the existing CD workflow.

---

## 🚀 Deployment

The [CD workflow](.github/workflows/cd.yml) deploys `main` to Azure App Service and runs Prisma migrations against Azure Database for PostgreSQL. It authenticates with OIDC and reads these secrets (repository- or `production` environment-level):

| Secret | Required | Description |
| --- | --- | --- |
| `AZURE_CLIENT_ID` | ✅ | Client ID of the identity with a federated credential for this repo |
| `AZURE_TENANT_ID` | ✅ | Microsoft Entra tenant ID |
| `AZURE_SUBSCRIPTION_ID` | ✅ | Subscription containing the resources |
| `AZURE_APP_NAME` | ✅ | App Service (web app) name |
| `DATABASE_URL` | ✅ | PostgreSQL connection string (`?sslmode=require`) |
| `AZURE_RESOURCE_GROUP` | Recommended | Resource group of the web app (and PostgreSQL server) |
| `AZURE_POSTGRES_SERVER_NAME` | Optional | If set, the runner's IP is temporarily allowed through the PostgreSQL firewall while migrations run |
