// ─────────────────────────────────────────────────────────────────────────
// pm2 process config.
//
// WHAT pm2 IS: a "process manager" — it keeps your website running in the
// background 24/7, automatically restarts it if it crashes, and starts it
// again if the server reboots. Without it, closing your SSH session would
// stop the site.
//
// This tells pm2 how to run the app: start Next.js on port 3000, and restart
// it if it ever uses more than 1.5 GB of RAM (a safety net on the 2 GB box).
// ─────────────────────────────────────────────────────────────────────────
module.exports = {
  apps: [
    {
      name: 'bondstore',
      script: 'node_modules/next/dist/bin/next',
      args: 'start -p 3000',
      cwd: '/home/ubuntu/bondstore',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '1500M',
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
}
