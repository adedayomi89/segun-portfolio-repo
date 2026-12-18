# v4: what's new and how to switch it on

Deploy this whole folder (it already contains your `config.js`). Your content, books and images
stay exactly as they are because they live in Supabase.

## One extra step for visitor stats (optional, 2 minutes)
1. Supabase → **SQL Editor → New query**.
2. Paste everything from `supabase/upgrade.sql` and click **Run**.
3. Done. Visits start counting. Open **Visitor stats** in the admin to see them.
(If you skip this, everything else works; stats simply stay empty.)

## What you can now do in /admin
* **Work → each project:** add a page address, your role, year, a story and extra screenshots.
  Every project now has its own shareable page (yourdomain/#/work/project-name).
* **Testimonials:** add real quotes. The section appears on Home with the first one.
* **Insights:** write articles with headings, lists, quotes and images. Tick Published to show them.
  The Insights tab appears automatically with your first published article.
* **Media kit:** edit the short bio. Visitors get a one-page profile they can save as PDF.
* **Enquiry guide:** edit the questions and which services each answer points to.
* **Contact page → Booking card:** paste a Calendly / Cal.com link (empty = "Book on WhatsApp").
* **Drag the ⠿ handle** to reorder anything. **↶ ↷** undo and redo. **More → Media library** to reuse images.
* You are signed out automatically after 30 minutes of inactivity. Your draft is kept.

## Honest limits
* Page links use `#`, so each article and project has its own shareable link, but Google
  is unlikely to list them as separate pages.
* Link previews on WhatsApp/LinkedIn show the site-wide card, not a per-article one.

## v4.1: YouTube
* **Home → "Learning, on screen."** shows a YouTube player (latest uploads, automatic) beside a channel card.
  Edit it in the admin under **YouTube**. Paste a single video link there to feature one specific video instead.
* A YouTube card on the Contact page, and "Watch on YouTube" in the ⌘K menu.
* Optional: add the channel to **Work** too (More ▾ → Import projects from a file → `study-lab-project.json`).

## v4.2: stuck intro screen fixed
A visitor's browser keeps a quick-start copy of your content. After an update, an old copy could be
missing new sections and the site would stop on the intro screen at 0. The saved copy is now
checked and merged with the latest defaults, a failsafe loads the site anyway if anything goes wrong,
and the saved-copy format is versioned so it can be reset for everyone after big updates.
