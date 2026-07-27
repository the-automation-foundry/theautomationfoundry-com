# Writing & Publishing Guide

How to write, review, and publish posts on theautomationfoundry.com — without touching Markdown in an IDE.

## The 5-minute loop

1. **Start the site with the editor:**
   ```bash
   cd ~/sites/foundry-astro
   npm run dev
   ```
2. **Open the editor:** http://localhost:4321/keystatic → **Writing** collection.
   Keystatic is a clean, WYSIWYG-ish writing UI. It saves normal files into
   `src/content/writing/` — no database, no external service.
3. **Write.** Fill in Title, Description (one honest sentence — it renders as the lead
   under the headline), Publish Date, Tags, and the **Apply-it Prompt** (the copy-paste
   prompt readers take to their AI chat; it renders as the "Take this and apply it"
   block at the end of the post). Leave **Draft** checked while working.
4. **Preview:** http://localhost:4321/writing — drafts are visible locally (with a
   `Draft` badge) but **never** appear in production builds.
5. **Publish:** uncheck **Draft**, save, then commit:
   ```bash
   git add src/content/writing && git commit -m "Post: <title>" && git push
   ```
   Netlify rebuilds and the post is live. That's the whole pipeline.

## Version control = edit history

Every save is a plain file in git, so history, diffs, and rollbacks are free:

```bash
git log --oneline -- src/content/writing/<slug>/   # history of one post
git diff HEAD~1 -- src/content/writing/            # what changed in the last commit
```

Set the **Updated Date** field when you materially revise a published post — it renders
under the headline.

## Special blocks (in the Content editor)

Insert via the `+` component menu in Keystatic:

- **Prompt** — for prompts meant to be read/copied as something you'd *say* to an AI.
  Renders as a styled, copyable card, distinct from code.
- **Callout** — info/success/warning/error asides.
- **Code fences** — normal Markdown code blocks; syntax-highlighted, with a hover
  copy button on the rendered post.

## Section visibility (current state: local-only)

- The **Writing** nav link only renders in dev (`import.meta.env.DEV` guards in
  `src/components/Header.astro` and `src/components/Nav.astro`). To take the section
  public, move `{ href: '/writing', label: 'Writing' }` into the static `links` array
  and drop the dev guard around `<Nav />` in the Header.
- Until then, published (non-draft) posts do build in production but are unlinked.
  Keep everything as **Draft** if it shouldn't be reachable by URL at all.

## Newsletter (Buttondown)

Every post and the writing index end with a **Get the next note** subscribe form. It's a
native HTML form POSTing keylessly to Buttondown's `embed-subscribe` endpoint — no
script embeds, no API key in the page. Each signup is tagged with the page it came from
(`writing/<slug>` or `writing-index`), so you can see which posts convert.

Setup is done: the `thefoundry` account is wired in `src/lib/newsletter.ts`
(`USERNAME` constant). Double opt-in is Buttondown's default — subscribers confirm
by email. Free to 100 subscribers, $9/mo after.

Agent-driven workflows: Buttondown is API-first (full OpenAPI spec at
docs.buttondown.com); a community MCP server exists (The-Focus-AI/buttondown-mcp).

## Responses

Each post ends with a contact form (Netlify Forms, same `contact` form as the contact
page) that tags submissions with the post slug in a hidden `context` field — so a note
sent from a post tells you which post it's about. Public comments are a possible later
phase; the current design intentionally keeps responses private.
