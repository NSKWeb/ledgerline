# Ledgerline 📰

Turn press releases and motorcycle spec sheets into polished, **Blogspot-ready news articles** — with a full SEO kit — wrapped in a Literary Neo-Brutalism editorial layout.

Ledgerline reads your raw material (pasted text, an uploaded file, or a URL), extracts the facts, and drafts a complete article: headline, lead, body sections, spec table, byline, and SEO metadata. With an LLM configured it polishes the copy like a staff writer ✍️; without one, a built-in template engine still produces a clean draft 🧱.

<p align="center">
  <img src="docs/ledgerline-flow.svg" alt="How Ledgerline works" width="860">
</p>

## ✨ Highlights

| | |
| --- | --- |
| 📄 **Three ways in** | Paste text, upload a file (`.txt`, `.csv`, `.json`, `.md`), or fetch a URL server-side. |
| 🔍 **Structured extraction** | Press-release detection (dateline, company, quotes) and unit-aware motorcycle spec parsing (engine, power, torque, weight, price…). |
| ✨ **AI polish or template fallback** | Uses your LLM when a key is configured, and gracefully falls back to a deterministic template engine so the app works for everyone — even with no key. |
| 🔎 **Full SEO kit** | SEO title, meta description, URL slug, and labels/tags generated per article. |
| 📋 **Blogspot-ready output** | Copy-ready HTML — including a styled spec table — with a one-click copy button. |
| 🗂️ **Dashboard & history** | Past articles saved in your browser via `localStorage`; mass-copy labels or slugs. |
| 🎨 **Literary Neo-Brutalism design** | Fraunces display serif, Archivo sans, Space Mono; cream paper, ink, and burnt-signal palette. |
| 🔑 **Shared-key, no-auth model** | Deploy once with a server-side LLM key and every visitor gets AI generation with no login required. |

<p align="center">
  <img src="docs/ledgerline-anatomy.svg" alt="Anatomy of an article" width="860">
</p>

## 🧰 Tech stack

| Layer | Choice |
| --- | --- |
| 🏗️ Framework | [Next.js 16](https://nextjs.org) (App Router, Turbopack) |
| ⚛️ UI | React 19, TypeScript |
| 🎨 Styling | Tailwind CSS v4 |
| 🤖 LLM | Any OpenAI-compatible `chat/completions` endpoint (Nara Router preset) |
| 💾 Storage | Browser `localStorage` (settings + history) |

## 🚀 Getting started

Requirements: **Node.js 20.9+**

```bash
# Install dependencies
npm install

# Run the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### ⚙️ Configuration

Copy `.env.example` to `.env` and fill in your LLM credentials. The app works without them (template fallback mode); add them to unlock AI polish for every visitor.

```bash
cp .env.example .env
```

```env
# Shared server-side LLM key (recommended for an open, shared-key deployment).
# Anyone visiting the site can generate articles using this key; it never
# leaves the server and is never sent to the browser.
NARA_ROUTER_API_KEY=sk-nry-...
NARA_ROUTER_BASE_URL=https://router.bynara.id/v1
NARA_ROUTER_MODEL=agnes-2.0-flash
```

> 🔒 The `.env` file is git-ignored — never commit real keys.

Visitors can also supply their own key in **Settings**, which takes priority over the server key. The **Test connection** button verifies the endpoint without exposing the key.

## 🧭 Usage

1. **Dashboard** (`/`) — see saved articles, copy their SEO kit, or start a new one.
2. **New article** (`/new`) — three steps:
   1. 📥 Add source material (paste / upload / URL).
   2. 🔍 Review the extracted facts and quotes; choose content type, tone, and structure.
   3. 🖨️ Review the generated draft and output the Blogspot-ready HTML.
3. **Settings** (`/settings`) — pick a provider (including the Nara Router preset), set defaults, test the connection.

## ⚙️ Scripts

```bash
npm run dev     # 🚀 start the development server
npm run build   # 🏗️ production build
npm start       # 🚀 serve the production build
npm run lint    # 🧹 ESLint
```

## 🗺️ Project structure

```
src/
├── app/
│   ├── api/
│   │   ├── config/route.ts        # reports whether a server LLM key is configured
│   │   ├── generate/route.ts      # draft generation (template fallback or LLM)
│   │   ├── test-llm/route.ts      # provider connection tester
│   │   └── url-fetch/route.ts     # server-side URL → text extraction
│   ├── article/[id]/page.tsx      # saved article view
│   ├── new/page.tsx               # 3-step editor wizard
│   ├── settings/page.tsx          # provider + defaults + test connection
│   └── page.tsx                   # dashboard / history
├── components/
│   ├── AppShell.tsx               # app chrome and navigation
│   ├── editor/Editor.tsx          # step 1–3 wizard flow
│   ├── editor/OutputView.tsx      # draft + Blogspot HTML output
│   └── ui.tsx                     # Button, Card, Field, Tag, CopyButton, …
├── hooks/useHistory.ts            # history + mass-copy helpers
└── lib/
    ├── extract.ts                 # press-release & spec-sheet extraction
    ├── html.ts                    # Blogspot HTML / spec table builder
    ├── llm.ts                     # OpenAI-compatible JSON generation
    ├── serverConfig.ts            # server-side env key detection & merge
    ├── storage.ts                 # localStorage settings/history
    ├── templateGeneration.ts      # deterministic fallback engine
    ├── templates.ts               # tones, section templates, field defs
    └── types.ts                   # shared types
```

## 🔌 API

All routes live under `/api` and are used by the UI.

| Endpoint | Method | Purpose |
| --- | --- | --- |
| `/api/generate` | `POST` | Generate a draft from extracted facts (template or LLM mode) |
| `/api/url-fetch` | `POST` | Fetch and strip a URL to plain text |
| `/api/config` | `GET` | Report server LLM availability (never the key value) |
| `/api/test-llm` | `POST` | Test a provider connection (server or client key) |

## ☁️ Deployment

Build with `npm run build`, then deploy as a standard Next.js app on [Vercel](https://vercel.com) or [Netlify](https://www.netlify.com). Set `NARA_ROUTER_API_KEY`, `NARA_ROUTER_BASE_URL`, and `NARA_ROUTER_MODEL` as environment variables on the host. **No database is required** — history is per-browser.

## 🛣️ Roadmap

- [ ] ✍️ Blogger one-click publish (via Blogger API) instead of copy-ready HTML
- [ ] 👤 Author attribution and editing UI for drafts
- [ ] 📤 Export article to Markdown / Google Docs

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](./LICENSE) file for details.

