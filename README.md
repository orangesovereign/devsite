# Sovereign County RP - Development Ledger

A responsive public dashboard and Supabase-powered staff publishing area for Sovereign County RP. The public site stays hosted by GitHub Pages; Supabase provides authentication, database content, and row-level access controls.

## Supabase setup

1. Create a Supabase project.
2. Open **SQL Editor** and run the complete `supabase-schema.sql` file. It creates the content tables, role/permission checks, row-level security policies, and editable starter entries.
3. In **Authentication  Providers**, enable Email sign-in and turn off public sign-ups. Staff accounts should be invited by the owner through the Supabase dashboard.
4. Invite the owner's email in **Authentication  Users**. After the owner accepts, run this SQL with the matching email and display name:

```sql
insert into public.staff_profiles (user_id, display_name, role, permissions)
select id, 'County Owner', 'owner', '{}'::jsonb
from auth.users
where email = 'OWNER_EMAIL_HERE'
on conflict (user_id) do update
set display_name = excluded.display_name,
    role = 'owner',
    permissions = '{}'::jsonb;
```

5. In **Project Settings  API**, copy the Project URL and the public `anon` / publishable key into `supabase-config.js`:

```js
window.SOVEREIGN_SUPABASE = {
  url: "https://YOUR_PROJECT.supabase.co",
  publicKey: "YOUR_SB_PUBLISHABLE_KEY_OR_LEGACY_ANON_KEY"
};
```

Only a public publishable key (or legacy anon key) belongs in this file. Never add a secret or `service_role` key to the repository or browser code.

6. Commit and push the project to `main`. GitHub Pages publishes the public dashboard and `admin.html` staff workspace.
7. The owner can invite staff accounts in Supabase Authentication, then open **Staff permissions** in `admin.html` to add each account's user UUID, display name, role, and section permissions. Admins can edit all content; editors can receive separate permissions for roadmap, daily reports, journal, and status/announcements. Only the owner can manage staff access.

## Known Issues setup

The public issue board and staff editor require one additive database migration. Open `supabase-known-issues-migration.sql` in the repository, copy its contents into the Supabase SQL Editor, and run it once. This creates the new table, public read policy, and staff write policy without changing existing content. Existing owners and admins can manage issues immediately; the owner can grant the Known issues permission to editors in Staff permissions.

## What staff can edit

- **Status & announcements:** server status, status badge and description, ticker message, notice board, and next work item.
- **Roadmap:** add, edit, reorder, publish, and delete roadmap items with completion percentages.
- **Daily reports:** publish fixes and daily development notes, or save drafts.
- **Journal:** create, edit, publish, unpublish, and remove posts.
- **Known issues:** track reports through reported, investigating, in progress, monitoring, and resolved states; choose what appears publicly.
- **Staff permissions:** owner-only role and per-section access controls for existing Supabase Auth users.

Edits publish directly to the public site after saving; visitors see the latest data when they refresh. The sample rows seeded by the SQL file are starter content and should be reviewed before launch.

## Local preview

Open `index.html` for the public preview. The staff editor requires a configured Supabase project and a staff account. If the project settings are blank, the public page uses its built-in sample preview content and the admin page displays setup guidance.

## GitHub Pages

The `.github/workflows/pages.yml` action deploys the static site from `main`. Supabase is the data/auth service, so no private credentials or server process are hosted on GitHub Pages.

