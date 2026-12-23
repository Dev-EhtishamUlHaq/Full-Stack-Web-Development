# Lab 13 · ShopNest Docker deployment and CI/CD

ShopNest is a React storefront with a Node.js REST API and PostgreSQL storage. Shoppers can browse products, update a guest cart, apply a coupon, and place a demo order. PostgreSQL stores products, carts, and orders. Checkout saves the order and clears the cart in one transaction. Checkout uses demo payments, and the sign-in and sign-up pages are static screens.

## Run the Docker stack

Install Docker with the Compose plugin and switch to Linux containers. From `Lab - 13`, run these commands in PowerShell.

```powershell
Copy-Item .env.example .env
docker compose -f compose.yaml -f compose.build.yaml up --build --wait
docker compose ps
```

Open the storefront at [http://localhost:8080](http://localhost:8080) and check [http://localhost:8080/api/health](http://localhost:8080/api/health). Change `STORE_PORT` in `.env` if the default port is in use. Use the example password for this loopback-only demo.

| Service | What it does |
| --- | --- |
| `web` | Nginx serves the Vite-built React pages on port 8080 and proxies `/api/` to the backend |
| `api` | Node.js validates carts and checkout, seeds the catalog on first start, and checks database readiness |
| `db` | PostgreSQL 17 stores products, carts and orders in the `postgres-data` named volume |

The API and database use the internal Compose network. The published web port binds to loopback. The deployed catalog allows reads, while guest carts and checkout accept shopper updates. Run `docker compose down` to stop the stack and retain the database volume.

## GitHub Actions pipeline

1. **Verify.** Pull requests and pushes to `main` install locked dependencies, run the API integration test with PostgreSQL, and build React. Pull requests also build and exercise the local Docker stack.
2. **Publish.** A verified `main` commit builds the web and API images and publishes both to GitHub Container Registry. Each image is tagged with the full commit SHA. Deployments use image digests.
3. **Staging.** A fresh GitHub-hosted runner pulls the published images and deploys them with Docker Compose. It checks storefront and API readiness, creates a guest cart, checks cart isolation and stale checkout, places an order, and confirms PostgreSQL retains the order after container replacement. The `shopnest-staging-evidence` artifact records the digests, container status, and test result. GitHub releases the staging runner after the job.
4. **Production.** When configured, the workflow promotes the same digests to a persistent Docker host after staging passes. The release script checks health and restores the previous application images and Compose configuration if the new release fails. The release script reuses the database volume.

### Configure a persistent deployment

Use a Linux host with Docker Engine, Docker Compose, Bash, curl and flock. Give the deployment account Docker access and create `$HOME/shopnest/.env` with permissions `600`, a strong `POSTGRES_PASSWORD`, and an optional `STORE_PORT`. For private GHCR packages, sign in to GHCR on that host using a credential with read access. To provide a public URL, point an HTTPS reverse proxy at `127.0.0.1:8080` or the chosen loopback port.

Create a GitHub environment named `production`. Set its variables `SHOPNEST_SSH_HOST` and `SHOPNEST_SSH_USER`. Add environment secrets `SHOPNEST_SSH_KEY` for the deployment key and `SHOPNEST_SSH_KNOWN_HOSTS` for the verified host key entry. Set the repository Actions variable `SHOPNEST_PRODUCTION_ENABLED` to `true`, add `SHOPNEST_PRODUCTION_URL` as a repository variable if available, and run **ShopNest CI/CD** from `main`.

## Development and checks

Use Node.js 24 and a PostgreSQL server with an `ecommerce` database for development outside Docker. Run `npm ci`, then start the API with `npm start` and React with `npm run dev` in separate terminals. The default connection settings are in `config/database.js` and accept the standard `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, and `PGDATABASE` variables. Vite proxies the API to port 3012.

Use `npm test` for the API integration test and `npm run build` for the frontend build. Use `node deploy/smoke.mjs` against a disposable Compose deployment to test the storefront and place a demo order.

## Submission

- Submit the GitHub link to the `Lab - 13` folder, plus the `.github/workflows/shopnest.yml` link if the portal accepts multiple links.
- Submit the successful **ShopNest CI/CD** run link and the `shopnest-staging-evidence` artifact as deployment evidence.
- If asked for screenshots, include the storefront, a demo order confirmation, and the green Actions run. Use the public HTTPS URL if a persistent production host is configured.
