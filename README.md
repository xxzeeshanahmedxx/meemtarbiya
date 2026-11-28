# Meem Tarbiya classroom

Students sign up at `/sign-up`, choose one open course, and return to `/learn`. Teachers use the same `/login`; the academy assigns their course and they land on `/teach`. **Start class** and **Join class** open an in-site audio/video room during the timetable in `shared/courses.json` (Pakistan time). Microphones and cameras start off.

## Run locally

Use Node 22.12+ and run `npm ci`, `npm run build`, `npx wrangler d1 migrations apply meemtarbiya --local`, then `npm run preview -- --port 4174`. Open <http://127.0.0.1:4174>. For development, `npm run dev` runs the UI and Worker together. Accounts, course selections, and class sessions use the `DB` binding to D1. Local data stays in `.wrangler/state/`.

On Windows, the local Worker runtime also needs the Microsoft Visual C++ x64 runtime. If it is available through the Microsoft Store rather than on `PATH`, add it to the launch shell: `$env:Path = (Get-AppxPackage Microsoft.VCLibs.140.00.UWPDesktop | Where-Object Architecture -eq X64).InstallLocation + ';' + $env:Path`.

## Assign a teacher

Set a random `MEEMTARBIYA_ADMIN_KEY` in `.dev.vars` before building the local preview or starting the development server. For a hosted installation use the Worker secret of the same name. This key is only for the academy owner; it never goes in client code. From the project directory:

```sh
npm run academy -- courses
npm run academy -- teacher teacher@example.org 221 "Teacher name"
```

The command prints the teacher’s login and generated password. Running it again for the same assignment keeps the password. After verifying an account holder’s identity, `npm run academy -- reset EMAIL` creates a single-use, 15-minute password recovery link. The owner tool defaults to the local preview. In production, set `MEEMTARBIYA_ORIGIN=https://courses.catdevelopers.com` and `MEEMTARBIYA_ADMIN_KEY` in the owner’s shell.

## Hosting the classroom

The production D1 database is named `meemtarbiya`. Apply database migrations with `npx wrangler d1 migrations apply meemtarbiya --remote` before deploying code that uses them. Build with `npm run build` and deploy with `npx wrangler deploy`.

Set `DAILY_API_KEY` as a Worker secret for hosted calls, or in `.dev.vars` for local calls. The Worker creates one private Daily room per scheduled session. Only the assigned teacher can open it; enrolled students receive short-lived, room-specific meeting tokens. Daily Prebuilt runs inside the class page. Ending class expires the room for everyone. Accounts and course selection work independently of Daily.
