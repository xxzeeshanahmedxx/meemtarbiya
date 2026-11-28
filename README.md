# Meem Tarbiya classroom

Students sign up at `/sign-up`, select one open course, and return to `/learn`. The same login takes an assigned teacher to `/teach` or school staff to `/staff`. D1 holds the catalog, faculty, accounts and Pakistan-time timetables. **Start class** and **Join class** open a private in-site Daily room; microphones and cameras start off. The [connections map](docs/site-connections.html) works offline and at `/docs/site-connections.html` on the site.

## Give the principal the controls

In **School workspace → Courses**, change a fee, weekly meeting or instructor, save, then open **View course**. **Faculty** edits the directory and the instructor name shown on assigned courses. The initial school assignments are examples, not verified staffing. A profile can appear on several course pages; each teacher login is scoped to one course. After changing an assignment, check **Teacher login**. A previous teacher loses access; if there is no available login for the new instructor, staff can issue one there.

In **Classroom walkthrough**, choose **Prepare walkthrough**. Keep this staff tab open. In a different browser profile, log in as Demo Teacher and start the class. On a phone or third profile, log in as Demo Student, select *School walkthrough*, and join. Have the teacher end class. The 30-minute practice window can be prepared again; each run resets the practice logins and enrollment. This hidden course never changes public fees, rosters or timetables.

Submit a sample message on `/contact-us`, then open **School workspace → Forms inbox** (`/staff#inbox`) and select **Refresh inbox**. Contact inquiries, instructor applications, coaching requests, sponsorship interests and newsletter signups are stored privately in D1. Expand a submission, use **Reply by email** to open your mail app, then **Mark as handled**. Handled items can be reopened. Newsletter signups are recorded once per email address; the site does not send email notifications or newsletter campaigns.

## Run locally

Use Node 22.12+ and run `npm ci`, `npm run build`, `npx wrangler d1 migrations apply meemtarbiya --local`, then `npm run preview -- --port 4174`. Open <http://127.0.0.1:4174>. For development, `npm run dev` runs the UI and Worker together. Accounts, course selections, and class sessions use the `DB` binding to D1. Local data stays in `.wrangler/state/`.

On Windows, the local Worker runtime also needs the Microsoft Visual C++ x64 runtime. If it is available through the Microsoft Store rather than on `PATH`, add it to the launch shell: `$env:Path = (Get-AppxPackage Microsoft.VCLibs.140.00.UWPDesktop | Where-Object Architecture -eq X64).InstallLocation + ';' + $env:Path`.

## Provision accounts

Set a random `MEEMTARBIYA_ADMIN_KEY` in `.dev.vars` before building the local preview or starting the development server. For a hosted installation use the Worker secret of the same name. This key is only for the academy owner; it never goes in client code. From the project directory:

```sh
npm run academy -- courses
npm run academy -- staff staff@example.org "School staff"
npm run academy -- teacher teacher@example.org 221
```

The command prints a generated password for private handoff. Teacher provisioning uses the course’s assigned D1 faculty profile; repeating the same assignment keeps the password. After verifying an account holder’s identity, `npm run academy -- reset EMAIL` creates a single-use, 15-minute password recovery link. The tool defaults to the local preview. For production, set `MEEMTARBIYA_ORIGIN=https://courses.catdevelopers.com` and `MEEMTARBIYA_ADMIN_KEY` in the owner’s shell.

## Hosting the classroom

The production D1 database is named `meemtarbiya`. Apply migrations (`npx wrangler d1 migrations apply meemtarbiya --remote`) before pushing application changes to GitHub `main`. Cloudflare Builds builds and deploys `main`. Catalog edits in `/staff` do not require Git or a build. The SQL catalog in `migrations/0002_catalog.sql` is the initial seed only; do not rerun it over staff edits.

Set `DAILY_API_KEY` as a Worker secret for hosted calls, or in `.dev.vars` for local calls. The Worker creates one private Daily room per scheduled session. Only the assigned teacher can open it; enrolled students receive short-lived, room-specific meeting tokens. Daily Prebuilt runs inside the class page. Ending class expires the room for everyone. Accounts and course selection work independently of Daily.
