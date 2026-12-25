# CI/CD for the company server

1. A push to `main` runs `.github/workflows/ci.yml` (install and build).
2. Every 5 minutes the server runs `harihar-deploy`. If `main` has a new commit and
   its CI passed, it builds it and swaps it into `/var/www/harihar`.

The server pulls from GitHub, so GitHub holds no server password or key.
Changes to the files in this folder are **not** picked up automatically; copy them
to the server by hand.

| Task | Command (on the server) |
|---|---|
| Deploy now | `systemctl start harihar-deploy` |
| See what happened | `journalctl -u harihar-deploy -n 50` |
| Pause deploys | `systemctl stop harihar-deploy.timer` |
| Roll back | pause, then `mv /var/www/harihar /var/www/harihar.bad && mv /var/www/harihar.prev /var/www/harihar` |

Build settings (public Supabase URL and anon key) are in `/etc/harihar/build.env`.
