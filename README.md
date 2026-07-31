This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

Copy `.env.example` to `.env.local` and fill in `MONGODB_URI` and `JWT_SECRET`
(at least 32 characters — `openssl rand -base64 48`).

Seed the 10 regions, the role catalog, and the first Superadmin account:

```bash
npm run seed
```

Then run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Authentication & Access Control

Staff sign in with their email address or phone number. The server issues a
signed JWT stored in an `httpOnly`, `SameSite=Lax` session cookie; nothing
about the caller's identity is ever trusted from the client.

| Route                       | Method | Access                |
| --------------------------- | ------ | --------------------- |
| `/api/auth/signup`          | POST   | Public (rate limited) |
| `/api/auth/login`           | POST   | Public (rate limited) |
| `/api/auth/logout`          | POST   | Authenticated         |
| `/api/auth/session`         | GET    | Authenticated         |
| `/api/auth/change-password` | POST   | Authenticated         |

Self-signup always creates an active, `staff`-level account and logs the user
in. Any `accessLevel` in the request body is ignored — only an existing admin
can grant a higher access level via `POST /api/staff`.

There are two independent notions of "role":

- **Job roles** (`roles` collection) — Campus Staff, Regional Coordinator, and
  so on. Admin-managed, extensible from the portal, and printed on the ID card.
  They carry no permissions.
- **Access levels** (`superadmin`, `admin_hr`, `staff`, `verifier`) — fixed in
  code at [src/lib/auth/access.ts](src/lib/auth/access.ts) so permissions can
  never be widened from the admin portal.

Guard a route by declaring the permission it needs:

```ts
import { withAuth } from '@/src/lib/api/guard'
import { PERMISSIONS } from '@/src/lib/auth/access'

export const POST = withAuth(
  async (request, context, session) => {
    // `session` is verified against the database on every request
  },
  { requires: PERMISSIONS.STAFF_CREATE }
)
```

[src/proxy.ts](src/proxy.ts) additionally redirects portal page traffic to the
right place, but it is an optimistic check only — `withAuth` is the
authorization boundary.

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
