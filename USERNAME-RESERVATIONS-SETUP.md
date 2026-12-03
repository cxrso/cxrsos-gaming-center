# NEXUS unique username reservations

The welcome screen now reserves usernames through a Cloudflare Pages Function backed by D1. The database enforces uniqueness, case-insensitively, so `Carson`, `carson`, and `CARSON` are the same username.

## One-time Cloudflare setup

1. In the Cloudflare dashboard, open **Workers & Pages → D1 SQL Database** and create a database named `nexus-usernames`.
2. Open that database's **Console** and run the contents of `migrations/0001_usernames.sql`.
3. Open **Workers & Pages → your NEXUS Pages project → Settings → Functions → D1 database bindings**.
4. Add a binding with variable name **USERNAMES** and select the `nexus-usernames` database.
5. Redeploy the Pages project so the Function receives the binding.

## How it works

- The first browser to claim a username reserves it in the shared database.
- Names are unique regardless of capitalization.
- A random browser-local claim token lets that same browser return without reserving the name again.
- There are no passwords or accounts. The reservation is tied to that browser's local data; clearing it or switching devices means the name cannot be recovered automatically.
- If the D1 binding is missing, the page will show a service setup error rather than silently accepting a duplicate.
