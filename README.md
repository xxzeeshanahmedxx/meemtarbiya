# Meem Tarbiya classroom

Students sign up at `/sign-up`, choose one open course, and return to `/learn`. Teachers use the same `/login`; the academy assigns their course and they land on `/teach`. **Start class** and **Join class** open an in-site audio/video room during the timetable in `shared/courses.json` (Pakistan time). Microphones and cameras start off.

## Run locally

Use Node 22.12+ and run `npm ci`, `npm run build`, then `npm run preview -- --port 4174`. Open <http://127.0.0.1:4174>. For development, `npm run dev` runs the UI and Worker together. Accounts and selections persist in `.wrangler/state/` locally and in the `ACADEMY` SQLite Durable Object on Cloudflare.

On Windows, the local Worker runtime also needs the Microsoft Visual C++ x64 runtime. If it is available through the Microsoft Store rather than on `PATH`, add it to the launch shell: `$env:Path = (Get-AppxPackage Microsoft.VCLibs.140.00.UWPDesktop | Where-Object Architecture -eq X64).InstallLocation + ';' + $env:Path`.

## Assign a teacher

Set a random `MEEMTARBIYA_ADMIN_KEY` in `.dev.vars` before building the local preview or starting the development server. For a hosted installation use the Worker secret of the same name. This key is only for the academy owner; it never goes in client code. From the project directory:

```sh
npm run academy -- courses
npm run academy -- teacher teacher@example.org 221 "Teacher name"
```

The command prints the teacher’s login and generated password. Running it again for the same assignment keeps the password. After verifying an account holder’s identity, `npm run academy -- reset EMAIL` creates a single-use, 15-minute password recovery link. The owner tool defaults to the local preview. For a hosted Worker set `MEEMTARBIYA_ORIGIN` to its HTTPS origin and `MEEMTARBIYA_ADMIN_KEY` in the owner’s shell.

## Hosting the classroom

Build with `npm run build`. The Cloudflare Vite plugin writes the frontend assets and Worker plus its Durable Object migration; deploy the generated Worker configuration with Wrangler. A static-file-only upload cannot run logins or rooms.

Audio/video uses WebRTC. For classrooms on networks that block direct connections, configure `TURN_URL` (a `turn:`/`turns:` URL) and `TURN_SECRET` (the TURN server’s time-limited credential signing secret) on the Worker. The classroom supplies temporary relay credentials only to authenticated participants in a live session.
