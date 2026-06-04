# AI Founder Copilot - Production Deployment Handbook

This production handbook guides you through migrating **AI Founder Copilot (developed by CodewithK)** from a sandbox development container into a fully high-performance SaaS scaling seamlessly to 10,000+ active founders.

---

## 1. Cloud Database Setup (MongoDB Atlas)

To persist users, projects, and chat logs securely:

1. **Sign Up**: Navigate to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) and create a free or dedicated cluster tier.
2. **Access Control**: 
   - Under **Database Access**, create a user with read/write privileges.
   - Under **Network Access**, whitelist `0.0.0.0/0` (or select Railway's outbound IP ranges if restricted).
3. **Grab Connection String**: Click **Connect** -> **Drivers** -> Copy the connection URI:
   ```env
   mongodb+srv://<username>:<password>@cluster0.abcde.mongodb.net/AI_Founder_Copilot?retryWrites=true&w=majority
   ```

*(Your server automatically falls back safely to extremely robust file-system JSON database caches if the URI is not set, preventing startup crashes).*

---

## 2. API Keys & SaaS Credentials

Document and prepare your secrets:

| Variable | Source | Purpose |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | Google AI Studio Console | Directs real multi-agent step-by-step startup research with web grounding. |
| `MONGODB_URI` | MongoDB Atlas Console | Activates persistent cloud collection storage. |
| `JWT_SECRET` | Secure Random String | Computes and validates JWT sessions. |

---

## 3. Backend Deployment (Railway)

We recommend **Railway** because of its native support for containerized Node.js (via the `Dockerfile` we created).

### Automated Git Deploy:
1. Connect your Github account at [Railway.app](https://railway.app/).
2. Click **New Project** -> **Deploy from GitHub repository** -> Select your repo.
3. In **Variables**, input:
   - `PORT` = `3000`
   - `NODE_ENV` = `production`
   - `GEMINI_API_KEY` = *(your gemini key)*
   - `MONGODB_URI` = *(your mongodb cluster atlas uri)*
   - `JWT_SECRET` = *(keep it private & secure)*
4. In **Settings**, generate a custom domain or copy the automatic Railway service address (e.g., `https://aifoundercopilot.up.railway.app`).

---

## 4. Frontend Deployment (Vercel)

Since the application is built using standard React & Vite:

1. Create a project at [Vercel](https://vercel.com).
2. Direct Vercel to look inside the repository root.
3. Set **Framework Preset** to **Vite**.
4. In **Build & Development Settings**, configure:
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
5. In **Environment Variables**, add:
   - `VITE_API_URL` = *(Your Railway Backend Live URL)*
6. Click **Deploy**. Vercel serves the static frontend with high-concurrency Edge distributions automatically.

---

## 5. Local Docker Workflows

To run the full stack locally with a local MongoDB:

```bash
# 1. Clone & prepare environment
npm install

# 2. Start services in Docker
docker-compose up --build -d

# 3. View healthy containers
docker ps
```

---
*Created by **CodewithK** - All systems are production-ready.*
