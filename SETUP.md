# Setting up your admin (about 10 minutes, one time)

Your site works as-is. This setup adds a private admin at **yourdomain/admin** where you can
edit every word and image, and **Publish** so the live site updates instantly. No re-deploy needed.

Why Supabase? Netlify's drag-and-drop deploys can't run server code, so the editable content
lives in a free hosted database (Supabase) that your public site reads. Only your login can change it.

## 1. Create the project
1. Go to supabase.com, sign up (free), click **New project**. Pick the region nearest your visitors.
2. Wait for it to finish setting up.

## 2. Create the tables and image storage
1. In Supabase open **SQL Editor** → **New query**.
2. Paste everything from `supabase/setup.sql` and click **Run**. You should see "Success".

## 3. Create your admin login
1. **Authentication → Users → Add user → Create new user.**
2. Email: `segun.ogunsunlade@gmail.com`, choose a strong password, tick **Auto Confirm User**.
3. Then turn **off** public sign-ups: **Authentication → Sign In / Providers** (or Settings) →
   disable **Allow new users to sign up**. (Writes are already locked to your email by the SQL,
   this is a second lock.)

## 4. Connect the site
1. **Project Settings → API** (or "API Keys"). Copy the **Project URL** and the **anon / publishable key**.
2. Open `config.js` in this folder and paste them in:
   ```js
   supabaseUrl: "https://xxxx.supabase.co",
   supabaseAnonKey: "eyJ...",
   ```
3. Re-deploy the folder to Netlify one last time (drag it onto your site's Deploys page).

## 5. Use it
Go to `yourdomain/admin`, sign in, edit, and press **Publish**. Visitors see changes on their next visit.

* **Preview** shows your edits live as you type (desktop and phone sizes).
* **More ▾ → Load previous published version** restores the version before your last publish.
* **More ▾ → Download backup** saves everything as a file, a good habit before big edits.
* Your **draft is saved in your browser** as you type, so a closed tab never loses work.

## If Supabase is ever unavailable
The site automatically falls back to the content shipped in `content/content.js`, so it never goes blank.
(Supabase free projects can pause after a long period of inactivity. If that happens, open the
Supabase dashboard and click Restore.)

## Without Supabase ("local mode")
Leave `config.js` empty. The admin still works: edit, preview, then press **Download update**.
Unzip that file into your site folder (overwrite when asked) and re-deploy. Same editing experience,
one extra step.

## Good to know
* Change photos from the admin (About → Your portrait), no file swapping needed.
* Books: add a link per book to enable the live-preview popup; set your bookstore link under Writing.
  Some websites (Amazon and many stores) refuse to be shown inside other sites. If the phone stays blank,
  the **Open** button always works.
* Social-sharing image: after you have a domain, set the full URL in `index.html` (`og:image`).
