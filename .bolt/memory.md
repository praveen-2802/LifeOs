# Project memory

## Product intent & audience

- App renamed from "DocLens AI" to **LifeOS**; tagline: "Your life, organized intelligently."
- AI-powered document intelligence + smart reminder platform: extract key info, identify deadlines, suggest automated reminders from uploaded files.
- Audience: individuals managing documents, deadlines, and reminders in one workspace.

## Brand personality & voice

- Name is plain "LifeOS" (no "AI" suffix) across all UI.
- Tone: organized, intelligent, helpful; concise microcopy in empty states and loading screens.

## Visual design & UX direction

- Tech: Vite + React (JSX), Tailwind CSS, Lucide React icons, `@/` path alias → `src/`.
- Key UI surfaces: sidebar with brand logo mark + text, dashboard with welcome/tagline heading, upload page, settings (About + workspace text), empty states, loading screens, `index.html` browser tab title.
- Logo mark (icon-based) is distinct from the wordmark; text beside it is the brand name only.
- No external UI/icon packages beyond Lucide React unless explicitly requested.
- Build output lives in `dist/` and regenerates on rebuild; stale references there are not source-of-truth.

## Decisions, constraints & rationale

- Renaming is string-only: no design, database, functionality, or animation changes.
- All visible occurrences of "DocLens AI" and "DocLens" replaced with "LifeOS"; final grep across source + dist confirmed zero remaining references.
- Browser tab title format: "LifeOS — Your life, organized intelligently."
- Prefer direct edits in existing code over rebuilds unless refreshing `dist/`.

## Open questions & assumptions

- Database/backend schema assumed unchanged; persistence layer not inspected in this rename.
- Reminder automation delivery channel (email, push, in-app) not yet specified.
- Multi-workspace vs single-workspace model implied by "workspace text" in Settings — needs confirmation.