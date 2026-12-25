# صدا دوربین باشگاه

Run start.cmd on Windows with Python 3.10+ and visit http://127.0.0.1:8000. Keep the console open while using the site. Press Ctrl+C to stop. No packages are required.

For multiple people on a trusted local network, set NEWS_HOST to the machine's private LAN address before starting Python. Have everyone use the same address and port in their browsers. The default loopback address works only on this computer. Use NEWS_PORT to change port 8000.

Open http://127.0.0.1:8000/admin and enter the Admin code printed at startup. Keep it private. Anyone with this code can publish, edit and permanently delete any story from any browser. Choose خروج to sign out in this tab. Restarting the server replaces the code. This is a local prototype without accounts, moderation, TLS or abuse controls. Keep it off the public internet.

Server posts and images are in news.sqlite3. Back up the database while the server is stopped. Opening index.html directly is read-only and uses separate browser storage with limited space and no syncing. Refresh the page to see posts from other visitors.



