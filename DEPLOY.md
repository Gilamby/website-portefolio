# Putting gilamby.com online

The domain gilamby.com is registered at TransIP.

## Now: GitHub Pages (free)

GitHub Actions builds the site and publishes it (see the README). Settings on
GitHub: Settings → Pages → Source: **GitHub Actions**, custom domain `gilamby.com`,
Enforce HTTPS on.

DNS at TransIP (Domains → gilamby.com → DNS):

| Name | Type | Value |
| --- | --- | --- |
| `@` | A | 185.199.108.153 |
| `@` | A | 185.199.109.153 |
| `@` | A | 185.199.110.153 |
| `@` | A | 185.199.111.153 |
| `www` | CNAME | `gilamby.github.io.` |

## Later: the full version on a VPS

With a server of my own the contact form, the visit counter and the admin work
online too.

A small VPS at TransIP or another provider is enough: 1 CPU, 1 GB RAM,
Ubuntu 24.04. All commands below are run on the VPS.

### 1. Install Node.js, nginx and git

```sh
sudo apt update
sudo apt install -y nginx git
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
```

### 2. Get the code

```sh
sudo mkdir -p /srv/portfolio && sudo chown $USER /srv/portfolio
git clone https://github.com/Gilamby/website-portefolio /srv/portfolio
cd /srv/portfolio
git checkout fullstack-portfolio      # or main, after merging
npm ci --omit=dev
```

### 3. Make the .env file

```sh
cp .env.example .env
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"   # put this in SESSION_SECRET
npm run hash-password                                                      # put the line in ADMIN_PASSWORD_HASH
nano .env
chmod 600 .env
```

### 4. Run it as a service, so it starts again after a reboot

Make `/etc/systemd/system/portfolio.service`:

```ini
[Unit]
Description=gilamby.com portfolio
After=network.target

[Service]
WorkingDirectory=/srv/portfolio
ExecStart=/usr/bin/node server/server.js
Restart=always
User=YOUR_USER_NAME

[Install]
WantedBy=multi-user.target
```

```sh
sudo systemctl daemon-reload
sudo systemctl enable --now portfolio
curl http://localhost:3000/api/health      # should answer {"ok":true,...}
```

### 5. nginx in front of it

Make `/etc/nginx/sites-available/portfolio`:

```nginx
server {
    listen 80;
    server_name gilamby.com www.gilamby.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

```sh
sudo ln -s /etc/nginx/sites-available/portfolio /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

Note: nginx does not pass on the visitor's IP address here, on purpose. The
site does not need it.

### 6. Point the domain to the VPS (TransIP control panel)

Domains → gilamby.com → DNS:

| Name | Type | Value |
| --- | --- | --- |
| `@` | A | the IP address of the VPS |
| `www` | CNAME | `@` |

Remove the old GitHub Pages records (the `185.199.x.x` A records and any
`github.io` CNAME). DNS changes can take up to a few hours.

### 7. HTTPS

```sh
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d gilamby.com -d www.gilamby.com
```

### Updating the site later

```sh
cd /srv/portfolio
git pull
npm ci --omit=dev
sudo systemctl restart portfolio
```

The database is in `data/portfolio.db`. Make a backup now and then:
`cp data/portfolio.db ~/portfolio-backup.db`

## A free Node.js host (Render and similar)

This works for trying it out, but on free plans the disk is wiped when the app
restarts, so contact messages, visit counts and admin changes are lost, and the
site falls asleep when nobody visits it. For gilamby.com a VPS is better.
