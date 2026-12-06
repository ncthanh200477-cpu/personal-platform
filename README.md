This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Member authentication and lab progress

- Configure `NEXT_PUBLIC_ADMIN_EMAIL` in `.env.local` and in the deployment environment to override the one email allowed to access `/admin`. If unset or blank, the allowlist defaults to `ncthanh200477@gmail.com`. The address is public configuration, not a secret.
- Apply [`supabase/migrations/20261204170000_lab_progress.sql`](./supabase/migrations/20261204170000_lab_progress.sql) to the Supabase project. It creates/upgrades `lab_progress`, enables row-level security, and restricts progress rows to their owner.
- Apply [`supabase/migrations/20261204174000_cv_profile.sql`](./supabase/migrations/20261204174000_cv_profile.sql) to create the public-read-only `cv_profile` row. Admin CV writes use a server API that verifies the configured admin email; configure `SUPABASE_SERVICE_ROLE_KEY` as a server-only secret for the API to save changes.
- In `/admin` → CV management, saving the Vietnamese profile can automatically synchronize an English draft. Translation uses local full-sentence templates and a mechanical-engineering terminology dictionary; unsupported Vietnamese text blocks the save rather than producing a mixed-language draft. Review and edit the English copy before publishing. CV content is not sent to an external translation service.
- Configure real practice file URLs in `data/cnc-lab.ts` and `data/english-lab.ts`. Download controls remain unavailable while their URLs are empty.
- Email/password sign-up and sign-in use Supabase Auth. Configure the project's email confirmation settings in Supabase Auth as desired.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
