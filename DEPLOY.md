# Ex4 — Deploy checklist (Docker Hub + Render + Firebase)

All files are prepared. Below are the manual steps you still have to do yourself
(token creation, secret entry, web-console clicks, `firebase login`, etc.).

GitHub repo: https://github.com/minheragon12345/ex3-web
Docker Hub user used in workflow: `minheragon12345`
Image tag: `minheragon12345/ex3-backend:staging`

---

## 1. Push the new files to GitHub

From the repo root:

```
git add .gitignore Dockerfile .dockerignore .github/workflows/cicd-docker.yml \
        user-management/backend/server.js user-management/backend/package.json \
        user-management/backend/.env.example \
        user-management/frontend/public/index.html DEPLOY.md
git commit -m "Add Dockerfile, CI/CD workflow, dotenv refactor, FE API_BASE"
git push origin main
```

`.env` is in `.gitignore` and will NOT be committed — that is intentional.

After push, open the GitHub Actions tab — the first run will FAIL with
`Username and password required` because Docker Hub secrets aren't set yet.

## 2. Create a Docker Hub access token

1. Sign in at https://hub.docker.com/
2. Account → **Account Settings** → **Personal access tokens** → **Generate new token**
3. Description: `Github-CICD`, Expiration: as you like, Permissions: **Read, Write, Delete**
4. **Copy the token now** — Docker Hub won't show it again.

## 3. Add the secrets in GitHub

GitHub repo → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**

| Name                | Value                                          |
| ------------------- | ---------------------------------------------- |
| `DOCKERHUB_USERNAME`| Your Docker Hub username (must be `minheragon12345` — that's what the workflow expects; change the workflow's `tags:` line if you use a different DockerHub account) |
| `DOCKERHUB_TOKEN`   | The token from step 2                          |

Then go back to **Actions** → **Re-run failed jobs**, or push any new commit. The
`build-and-push` job should turn green and a new tag `staging` should appear on
Docker Hub under `minheragon12345/ex3-backend`.

The `deploy` job is gated by `if: ${{ false }}` and will be skipped — that's by
design (the PDF's SSH step has no real server to target).

## 4. Deploy backend to Render

1. https://dashboard.render.com/ → **Add new** → **Web Service**
2. Connect GitHub → pick `minheragon12345/ex3-web`
3. Settings:
   - **Name**: e.g. `ex3-backend`
   - **Region**: Singapore
   - **Root Directory**: `user-management/backend`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`  (runs `node server.js`)
   - **Instance Type**: Free
4. **Environment Variables** (CRITICAL — without these the server exits on boot):
   - `MONGO_URI` = your MongoDB Atlas connection string
     (the value currently in your local `.env`)
   - `PORT` = `3001`  *(Render also injects its own `PORT`; we read it via
     `process.env.PORT`, so this entry is optional — fine either way)*
5. Click **Deploy**. Wait for "Build successful", note the URL e.g.
   `https://ex3-backend.onrender.com`.
6. Sanity check in browser: `https://<your-render-url>/api/users` should return
   JSON (empty list is fine).

## 5. Point the frontend at the new URL

Open `user-management/frontend/public/index.html`, find line ~165:

```js
const API_BASE = "https://YOUR-RENDER-SERVICE.onrender.com";
```

Replace with the Render URL from step 4. Save.

## 6. Deploy frontend to Firebase Hosting

Firebase is already initialized (`.firebaserc` → project `minh-web-20225362`,
`firebase.json` → public dir `public`). So:

```
cd user-management/frontend
firebase login          # first time only, opens browser
firebase deploy
```

You'll get a Hosting URL like `https://minh-web-20225362.web.app`. Open it,
add/list users — the request should hit your Render backend.

## 7. (Optional) Re-trigger the CI/CD workflow

Any tiny commit on `main` (e.g. edit this DEPLOY.md, push) re-runs the workflow
and pushes a fresh `staging` tag to Docker Hub. That's exactly what the PDF asks
you to demonstrate.

---

## Local sanity tests

Before deploying, run locally:

```
cd user-management/backend
npm install
node server.js
# Expect: "Connected to MongoDB" and "Server running on http://localhost:3001"
```

Then test the Docker image locally (optional but reassuring):

```
# from the repo root
docker build -t ex3-backend:local .
docker run --rm -p 3001:3001 \
  -e MONGO_URI="<your-mongo-uri>" \
  -e PORT=3001 \
  ex3-backend:local
```

`curl http://localhost:3001/api/users` should return `{"data":[],...}` or your users.
