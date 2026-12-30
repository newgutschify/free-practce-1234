# HuisTuinVergelijk.nl — Hostinger Deployment Guide

This app is a full-stack **React + Vite + Express** web application (with `/admin`, CSV imports, `/go/:offerId` affiliate redirects, SEO `308` redirects, CMS pages, and buying guide blogs).

Because it uses a Node.js backend, deploy it using **Hostinger Node.js Web App Hosting** or a **Hostinger VPS** (not static-only PHP shared hosting).

---

## Option A: Hostinger Node.js Web App Hosting (Recommended)

1. Push this project to a GitHub repository (or upload the project folder ZIP excluding `node_modules`, `.data`, `dist`, and `dist-server`).
2. In **Hostinger hPanel → Websites → Add Website → Node.js Web App**:
   - **Node.js version**: `20 LTS` or `22 LTS` (minimum `18.18`).
   - **Install command**: `npm install`
   - **Build command**: `npm run build`
   - **Start command**: `npm start`
   - **Entry file** (if asked): `dist-server/server.js`
3. Add these **Environment Variables** in Hostinger hPanel:
   ```env
   NODE_ENV=production
   PORT=3000
   APP_URL=https://huistuinvergelijk.nl
   ADMIN_USERNAME=shahzaib
   ADMIN_PASSWORD=<your-strong-password>
   SESSION_SECRET=<random-64-char-hex-string>
   ```
   *(Generate `SESSION_SECRET` with: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)*
4. Deploy. Hostinger automatically enables HTTPS and routes traffic to the app.
5. Verify health check at `https://your-domain.nl/api/health` and sign in at `https://your-domain.nl/admin`.

> **Database**: Both Part 1 (`cmp_*`) and Part 2 (`cpn_*`) are connected to **Firebase Firestore** via `firebase-applet-config.json` (zero extra database secrets required in Hostinger `.env`). Open `/admin/settings` after deploying to sign in with Google and click **Alle data naar Firebase sturen** or **Herstellen vanuit Firebase**.

---

## Option B: Hostinger VPS (Ubuntu + PM2 + Nginx + SSL)

```bash
# 1. Connect via SSH and install Node 20 LTS + PM2
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs nginx certbot python3-certbot-nginx
sudo npm install -g pm2

# 2. Upload or clone repo into /var/www/huistuinvergelijk
cd /var/www/huistuinvergelijk
cp .env.example .env
# Edit .env with your real APP_URL, ADMIN_USERNAME, ADMIN_PASSWORD, and SESSION_SECRET

# 3. Install dependencies and build both frontend + server bundle
npm install
npm run build

# 4. Start with PM2 and enable boot persistence
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup
```

Add this Nginx site config (`/etc/nginx/sites-available/huistuinvergelijk`):

```nginx
server {
    listen 80;
    server_name huistuinvergelijk.nl www.huistuinvergelijk.nl;
    client_max_body_size 16M;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

Enable the site and issue free SSL:

```bash
sudo ln -s /etc/nginx/sites-available/huistuinvergelijk /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d huistuinvergelijk.nl -d www.huistuinvergelijk.nl
```
