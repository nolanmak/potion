# Potion

A team collaboration platform built for **The Greenfield Games Ep. 4**.

The challenge: solve the problems Notion solves — shared docs, structured data, team knowledge — without building a Notion clone. This is our take, custom-tuned for the way we work.

The full brief lives at [`docs/The Greenfield Games Ep 4.pdf`](docs/The%20Greenfield%20Games%20Ep%204.pdf).

## What we're building

### Core requirements

- **Documents** — individual pages with properties and a rich-text body
- **Collections** — database-style groupings of documents, with relationships between them
- **Views** — render a collection as Card, Table, or Kanban
- **Team management** — invite teammates, manage access
- **Slash commands** — at minimum: embed a YouTube video, turn a link into a share card

### Stretch goals

- Drag-and-drop block reordering
- Collaborative real-time editing
- Sorting and filtering on collection properties
- Search (ideally agentic)

### Judge walkthrough — the app must let a judge

1. Create a new document, format it, and share it with a teammate
2. Run a slash command to embed a YouTube video
3. Run a slash command to turn a link into a share card
4. Create a Table view of a collection
5. Create a Kanban board view of a collection

## Stack

- **Vite 8** + **React 19** + **TypeScript 6**
- **ESLint 10** + `typescript-eslint`
- **Netlify** for deployment (see `netlify.toml`)

## Scripts

```bash
npm install      # install dependencies
npm run dev      # start the dev server
npm run build    # type-check and build for production
npm run lint     # run ESLint
npm run preview  # preview the production build locally
```

## Working principles (from the brief)

- **Basics first.** Judges score the requirements before they score the polish. Hit the brief, then take creative liberties.
- **Ship on milestones.** Always be in a state where we can roll back and deploy. Don't merge half-finished features into the trunk.
- **Onboarding matters.** Judges open the URL cold — first-run experience is part of the product.
- **Stay anonymous.** Blind judging. No identifying info anywhere in the app.
- **Be resilient.** Flaky wifi is expected. Design for offline-tolerant workflows where possible.

## Repo layout

```
potion/
├── docs/                # Brief and reference material
├── public/              # Static assets served as-is
├── src/                 # App source
├── netlify.toml         # Deploy config
└── ...                  # Vite / TS / ESLint config
```
