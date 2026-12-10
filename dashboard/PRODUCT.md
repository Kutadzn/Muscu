# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
One person: the owner of the Muscu PWA (strength training + nutrition tracker used on an iPhone at the gym). On the desktop they open this dashboard every day for a quick look: weight, calories, today's / last session, and how the week is going.

## Product Purpose
A private desktop companion to the Muscu PWA. It reads the same data (Supabase snapshots of the app's IndexedDB stores, sections `muscu` and `sante`) and shows what the phone screen is too small for: long-range progression, history, nutrition trends. It can also edit training programmes, conflict-safe (checks the remote version before saving, keeps 20 previous versions).

## Positioning
Not a generic fitness product: it is one person's own training log, seen at full size. Every number is theirs; nothing is shared, social or gamified.

## Operating Context
- Daily, short visits on a desktop browser (1440px class screens); occasional longer sessions to plan programmes.
- Training is logged on the phone; the dashboard is read-mostly.
- Muscu (training) and Santé (weight, calories) weigh equally.

## Capabilities and Constraints
- Pages, first batch: Accueil, Progression, Historique, Nutrition, Programmes. Later: volume per muscle, cross-analysis, export.
- Light and dark themes, both first-class.
- Stack: Vite + React + TypeScript + Tailwind in `dashboard/` of the Muscu repo, reusing `../src/lib` calculations; deployed as a second Vercel project with strict CSP (no inline scripts/styles from third parties, connect only to self + Supabase).
- Language: French UI.
- Desktop can be heavier than the PWA (performance budget is generous).

## Brand Commitments
- The PWA's accent colours are the link between the two: muscu blue (#2F6FEB light / #4C8DFF dark) and santé rose (#E5484D / #F2555A).
- The user asked for a design that is unique and spectacular; they rejected a clean but generic first proposal. Things that would make it feel wrong: looking like a SaaS/admin template, or being pretty but characterless ("trop sage").

## Evidence on Hand
Real data lives in Supabase and is not wired yet; the mockup uses deterministic synthetic sample data (`src/data/sample.ts`), to be replaced.

## Product Principles
1. The numbers are the user's own story: make today and this week legible in seconds.
2. Training and nutrition are equals.
3. Personal, not corporate: character over template.
4. Never misleading: honest comparisons (same stage of the week), no dual axes.
