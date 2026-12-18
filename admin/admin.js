(() => {
"use strict";
const Store = window.SOStore, R = window.SORender, CFG = window.SO_CONFIG || {};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clone = o => JSON.parse(JSON.stringify(o));
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v == null) continue;
    if (k === "class") el.className = v; else if (k.startsWith("on")) el.addEventListener(k.slice(2), v); else if (k === "html") el.innerHTML = v; else el.setAttribute(k, v === true ? "" : v);
  }
  kids.flat().forEach(k => k != null && el.append(k.nodeType ? k : document.createTextNode(k)));
  return el;
}
let toastT;
function toast(m, bad) { const t = $("#toast"); t.textContent = m; t.className = "on" + (bad ? " bad" : ""); clearTimeout(toastT); toastT = setTimeout(() => t.className = "", bad ? 5000 : 2600); }

/* =============== Schema: every editable thing on the site =============== */
const FMT = "Tip: wrap words in *stars* for the accent style. A new line makes a line break.";
const T = (k, label, o) => ({ t: "text", k, label, ...o });
const A = (k, label, o) => ({ t: "area", k, label, rows: 3, ...o });
const S = (k, label, o) => ({ t: "strings", k, label, ...o });
const G = (k, label, fields, o) => ({ t: "group", k, label, fields, ...o });
const headG = (k, lede) => G(k, "Page heading", [T("eyebrow", "Small label above the title", { half: 1 }), A("title", "Title", { rows: 2, hint: FMT }), ...(lede ? [A("lede", "Intro sentence", { rows: 2 })] : [])]);
const sectionHead = (k, label) => G(k, label, [T("eyebrow", "Small label", { half: 1 }), T("title", "Title (use *stars* for accent)", { half: 1 })]);

const SCHEMA = [
  { id: "settings", label: "Site & contact", route: "contact", icon: "⚙", fields: [
    G("settings", "Site settings", [
      T("siteName", "Site name (shown in browser tab)"), T("homeTitleSuffix", "Browser title on the Home page"),
      A("metaDescription", "Description for Google and link previews", { rows: 3 }),
      { t: "select", k: "defaultAccent", label: "Default accent colour", options: ["blue", "violet", "rose", "amber", "green"] },
      { t: "bool", k: "showIntro", label: "Show the intro animation on a visitor's first visit" },
      { t: "bool", k: "analytics", label: "Collect anonymous visit statistics (no cookies). Needs supabase/upgrade.sql" }, T("footerText", "Footer text (after the © name)"),
      T("siteUrl", "Your website address (used by the Windows/Android apps for the contact form)", { hint: "e.g. https://segun-ogunsunlade.netlify.app/" })]),
    G("profile", "Contact details and identity", [
      T("name", "Full name", { half: 1 }), T("mark", "Monogram (2 letters)", { half: 1 }),
      T("email", "Email"), T("jobTitle", "Job title line"), T("org", "Organisation"),
      { t: "list", k: "phones", label: "Phone numbers", addLabel: "Add a phone number", title: o => o.display || o.number || "New number", blank: () => ({ label: "Phone", number: "", display: "" }),
        item: [T("label", "Label", { half: 1 }), T("number", "Number with country code, no spaces (e.g. +2348130561884)", { half: 1 }), T("display", "How it should look (e.g. +234 813 056 1884)")] },
      T("whatsapp", "WhatsApp number (digits only, with country code, e.g. 2348130561884)"), T("linkedin", "LinkedIn URL"), T("youtube", "YouTube channel link")])] },

  { id: "home", label: "Home", route: "home", icon: "⌂", fields: [G("home", "", [
    G("hero", "Hero (top of the page)", [
      T("eyebrow", "Small line above the headline"), A("headline", "Headline", { rows: 2, hint: FMT + " Put {swap} where the rotating word should appear." }),
      S("words", "Rotating words", {}), A("lede", "Sentence under the headline", { rows: 3 }), T("cta1", "Main button text", { half: 1 }), T("cta2", "Second button text", { half: 1 })]),
    { t: "list", k: "stats", label: "Headline numbers", addLabel: "Add a number", title: o => `${o.n}${o.suffix || ""} · ${o.label}`, blank: () => ({ n: 0, suffix: "+", label: "" }),
      item: [{ t: "number", k: "n", label: "Number", half: 1 }, T("suffix", "After the number (e.g. +)", { half: 1 }), T("label", "Caption")] },
    S("marquee", "Scrolling ribbon phrases", {}),
    G("statement", "Big statement", [T("eyebrow", "Small label"), A("text", "Statement", { rows: 4 })]),
    G("capabilities", "Capabilities grid", [T("eyebrow", "Small label", { half: 1 }), T("title", "Title", { half: 1 }),
      { t: "list", k: "items", label: "Tiles", addLabel: "Add a tile", title: o => o.title, blank: () => ({ icon: "compass", title: "New capability", text: "", size: "3", deco: "none" }),
        item: [{ t: "select", k: "icon", label: "Icon", options: ["compass", "layers", "user", "grid", "badge", "mail", "book"], half: 1 }, { t: "select", k: "size", label: "Tile width (out of 6)", options: ["2", "3", "4"], half: 1 }, { t: "select", k: "deco", label: "Decoration", options: ["none", "bars", "avatars"] }, T("title", "Title"), A("text", "Text", { rows: 3 })] }]),
    G("featured", "Featured work strip", [T("eyebrow", "Small label", { half: 1 }), T("title", "Title", { half: 1 }), T("button", "Button text (project count is added automatically)"), { t: "note", text: "Choose which projects appear here with “Show on Home page” in the Work section." }]),
    G("cta", "Closing call-to-action", [T("eyebrow", "Small label"), A("title", "Title", { rows: 2, hint: FMT }), A("text", "Text", { rows: 2 }), T("button", "Button text")])])] },

  { id: "about", label: "About", route: "about", icon: "☺", fields: [G("about", "", [
    headG("head"),
    G("portrait", "Your portrait", [{ t: "image", k: "image", label: "Photo (upload a large, sharp photo — it is auto-optimised)", max: 1400 }, T("alt", "Image description (for accessibility)"), T("name", "Caption name", { half: 1 }), T("role", "Caption role", { half: 1 })]),
    G("", "Introduction", [A("lead", "Opening statement", { rows: 4 }), S("paragraphs", "Paragraphs", { multi: 1 }),
      { t: "list", k: "facts", label: "Quick facts", addLabel: "Add a fact", title: o => o.label, blank: () => ({ label: "", value: "" }), item: [T("label", "Label"), T("value", "Value")] }]),
    sectionHead("rolesHead", "Roles section heading"),
    { t: "list", k: "roles", label: "Roles and platforms", addLabel: "Add a role", title: o => o.name, blank: () => ({ name: "New role", role: "", text: "" }), item: [T("name", "Organisation"), T("role", "Your role"), A("text", "Description", { rows: 3 })] },
    sectionHead("principlesHead", "Principles section heading"),
    { t: "list", k: "principles", label: "Principles", addLabel: "Add a principle", title: o => o.title, blank: () => ({ title: "New principle", text: "" }), item: [T("title", "Title"), A("text", "Text", { rows: 2 })] }])] },

  { id: "work", label: "Work", route: "work", icon: "▦", fields: [G("work", "", [
    headG("head", true),
    { t: "list", k: "projects", label: "Projects", addLabel: "Add a project", title: o => o.name || "New project",
      blank: () => ({ name: "New project", cat: "learning", tag: "Learning product", url: "", kind: "list", c1: "#2563eb", c2: "#0b1b3d", image: "", featured: false, desc: "", feats: [] }),
      item: [T("name", "Project name"), T("url", "Live link (https://…)"), { t: "select", k: "cat", label: "Filter group", options: [["learning", "Learning products"], ["client", "Client work"], ["tools", "Everyday tools"]], half: 1 }, T("tag", "Badge text (e.g. Client work)", { half: 1 }),
        { t: "bool", k: "featured", label: "Show on the Home page (featured)" },
        A("desc", "Short description", { rows: 4 }), S("feats", "Highlights (bullets)", {}),
        T("slug", "Page address (optional)", { hint: "Used in the link to this project's page. Leave blank to use the project name." }),
        T("role", "Your role (e.g. Designer and developer)", { half: 1 }), T("year", "Year", { half: 1 }),
        A("story", "Story for the project page", { rows: 6, hint: "Separate paragraphs with a blank line. Leave empty to skip." }),
        { t: "list", k: "gallery", label: "Extra screenshots for the project page", addLabel: "Add a screenshot", title: o => o.caption || "Screenshot", blank: () => ({ image: "", caption: "" }), item: [{ t: "image", k: "image", label: "Screenshot", max: 2000 }, T("caption", "Caption (optional)")] },
        { t: "image", k: "image", label: "Cover screenshot (optional — replaces the illustrated phone on the card)", max: 1400 },
        { t: "color", k: "c1", label: "Card colour A", half: 1 }, { t: "color", k: "c2", label: "Card colour B", half: 1 },
        { t: "select", k: "kind", label: "Illustrated phone style (when no screenshot)", options: ["list", "ring", "grid"] }] }])] },

  { id: "studies", label: "Case studies", route: "studies", icon: "◫", fields: [G("studies", "", [
    headG("head", true),
    { t: "list", k: "items", label: "Case studies", addLabel: "Add a case study", title: o => (o.chip ? o.chip + " · " : "") + (o.title || "").replace(/\*/g, ""),
      blank: () => ({ kind: "gallery", chip: "New case study", title: "Title with an *accent*", lede: "", shots: [], columns: [{ title: "The challenge", text: "" }, { title: "The approach", text: "" }, { title: "What I built", text: "" }], pathwayTitle: "", pathway: [], note: "" }),
      item: [T("chip", "Label (e.g. Case study 03)", { half: 1 }), T("title", "Title (use *stars* for accent)", { half: 1 }), A("lede", "Intro", { rows: 3 }),
        { t: "list", k: "shots", label: "Screenshots (visitors can switch between them)", addLabel: "Add a screenshot", show: o => o.kind !== "readiness", title: o => o.tab || "New screenshot", blank: () => ({ tab: "New screen", url: "", image: "", caption: "" }),
          item: [T("tab", "Tab name", { half: 1 }), T("url", "Address shown in the browser bar", { half: 1 }), { t: "image", k: "image", label: "Screenshot", max: 2000 }, A("caption", "Caption", { rows: 2 })] },
        { t: "strings", k: "dims", label: "The six readiness dimensions (names on the chart)", show: o => o.kind === "readiness" },
        { t: "list", k: "columns", label: "Three text cards", addLabel: "Add a card", title: o => o.title, blank: () => ({ title: "", text: "" }), item: [T("title", "Heading"), A("text", "Text", { rows: 4 })] },
        T("pathwayTitle", "Timeline heading (optional)", { show: o => o.kind !== "readiness" }),
        { t: "list", k: "pathway", label: "Timeline steps (optional)", addLabel: "Add a step", show: o => o.kind !== "readiness", title: o => o.label + " · " + o.title, blank: () => ({ label: "", title: "" }), item: [T("label", "Label (e.g. Q1 · M1)", { half: 1 }), T("title", "Title", { half: 1 })] },
        A("note", "Footnote", { rows: 2 })] }])] },

  { id: "services", label: "Services", route: "services", icon: "✦", fields: [G("services", "", [
    headG("head", true),
    { t: "list", k: "items", label: "Service lines", addLabel: "Add a service", title: o => o.title, blank: () => ({ title: "New service", text: "", tags: [] }), item: [T("title", "Title"), A("text", "Description", { rows: 3 }), S("tags", "Tags", {})] },
    sectionHead("topicsHead", "Training topics heading"), S("topics", "Training topics", {}),
    sectionHead("processHead", "Process heading"),
    { t: "list", k: "steps", label: "Process steps", addLabel: "Add a step", title: o => o.title, blank: () => ({ title: "", text: "" }), item: [T("title", "Title"), A("text", "Text", { rows: 2 })] },
    G("cta", "Closing call-to-action", [A("title", "Title", { rows: 2, hint: FMT }), T("button", "Button text")])])] },

  { id: "writing", label: "Writing & books", route: "writing", icon: "❡", fields: [G("writing", "", [
    headG("head", true),
    G("bookstore", "Your online bookstore", [T("title", "Heading"), A("text", "Text", { rows: 2 }), T("label", "Button text", { half: 1 }), T("url", "Bookstore link (https://…)", { half: 1 }), { t: "note", text: "When a link is set, a “Visit the bookstore” card and a live-preview button appear under the books." }]),
    { t: "list", k: "books", label: "Books", addLabel: "Add a book", title: o => o.title || "New book", blank: () => ({ title: "New book", image: "", c1: "#2563eb", c2: "#0f172a", url: "", desc: "" }),
      item: [T("title", "Title"), { t: "image", k: "image", label: "Cover image (optional — otherwise a styled cover is generated)", max: 900 }, T("url", "Link to this book (enables the live preview popup)"), A("desc", "Short blurb (shown in the popup)", { rows: 3 }), { t: "color", k: "c1", label: "Generated cover colour A", half: 1 }, { t: "color", k: "c2", label: "Generated cover colour B", half: 1 }] },
    { t: "list", k: "panels", label: "Panels under the books", addLabel: "Add a panel", title: o => o.title, blank: () => ({ eyebrow: "", title: "", text: "" }), item: [T("eyebrow", "Small label"), T("title", "Title"), A("text", "Text", { rows: 3 })] }])] },

  { id: "credentials", label: "Credentials", route: "credentials", icon: "✓", fields: [G("credentials", "", [
    headG("head"),
    { t: "list", k: "education", label: "Degrees and diplomas", addLabel: "Add a qualification", title: o => o.title, blank: () => ({ type: "", title: "", place: "" }), item: [T("type", "Type (e.g. MBA)", { half: 1 }), T("title", "Title", { half: 1 }), T("place", "Institution")] },
    sectionHead("certsHead", "Certifications heading"), S("certs", "Certifications", {}),
    G("memberships", "Memberships box", [T("title", "Box title"), S("items", "Items", {})]),
    G("curricula", "Curriculum box", [T("title", "Box title"), S("items", "Items", {})])])] },

  { id: "contact", label: "Contact page", route: "contact", icon: "✉", fields: [G("contact", "", [
    headG("head", true),
    G("booking", "Booking card", [T("title", "Small heading", { half: 1 }), T("label", "Button text", { half: 1 }), T("url", "Booking link (Calendly, Cal.com, Google Calendar…)", { hint: "Leave empty to offer “Book on WhatsApp” instead, using your WhatsApp number." })]),
    T("guideNote", "Text on the guide card (Enquiry guide)"),
    S("topics", "“I'm interested in” options on the form", {}), A("success", "Message shown after the form is sent", { rows: 2 }),
    { t: "note", text: "Phone numbers, email, WhatsApp and LinkedIn are edited under “Site & contact”." }])] }
,

  { id: "testimonials", label: "Testimonials", route: "home", icon: "❝", fields: [G("testimonials", "", [
    sectionHead("head", "Section heading"),
    { t: "note", text: "Only add real quotes you have permission to use. The section appears on the Home page as soon as you add the first one." },
    { t: "list", k: "items", label: "Testimonials", addLabel: "Add a testimonial", title: o => o.name || "New testimonial", blank: () => ({ quote: "", name: "", role: "", org: "", photo: "" }),
      item: [A("quote", "Quote", { rows: 4 }), T("name", "Name", { half: 1 }), T("role", "Role", { half: 1 }), T("org", "Organisation"), { t: "image", k: "photo", label: "Photo (optional)", max: 400 }] }])] },

  { id: "insights", label: "Insights", route: "insights", icon: "✎", fields: [G("insights", "", [
    headG("head", true),
    G("teaser", "Home page teaser", [T("eyebrow", "Small label", { half: 1 }), T("title", "Title", { half: 1 }), T("button", "Button text")]),
    { t: "note", text: "The Insights tab appears automatically once at least one article is marked Published. Drafts stay hidden." },
    { t: "list", k: "items", label: "Articles", addLabel: "Write a new article", title: o => (o.published === false ? "[Draft] " : "") + (o.title || "New article"),
      blank: () => ({ title: "New article", slug: "", date: new Date().toISOString().slice(0, 10), tag: "", excerpt: "", cover: "", body: "", published: false }),
      item: [T("title", "Title"), { t: "bool", k: "published", label: "Published (visible on the site)" }, { t: "date", k: "date", label: "Date", half: 1 }, T("tag", "Topic tag", { half: 1 }),
        A("excerpt", "Summary (shown on cards and link previews)", { rows: 2 }), { t: "image", k: "cover", label: "Cover image (optional)", max: 1600 },
        T("slug", "Page address (optional)", { hint: "Leave blank to use the title." }), { t: "md", k: "body", label: "Article text" }] }])] },

  { id: "kit", label: "Media kit", route: "kit", icon: "⎙", fields: [G("kit", "", [
    { t: "note", text: "The kit is a one-page profile visitors can save as PDF. It pulls your name, photo, headline numbers, services, credentials, featured projects and contact details automatically." },
    { t: "bool", k: "enabled", label: "Show the media kit link in the footer" }, T("title", "Page title"),
    A("shortBio", "Short biography", { rows: 7 }), S("topics", "Speaks and trains on", {})])] },

  { id: "guide", label: "Enquiry guide", route: "contact", icon: "✦", fields: [G("guide", "", [
    { t: "note", text: d => "Each answer can point to services by number. Your services: " + d.services.items.map((s, i) => (i + 1) + " = " + s.title).join(" · ") },
    { t: "bool", k: "enabled", label: "Show the guide (button on Home, Contact and the footer)" },
    T("button", "Button text", { half: 1 }), T("cta", "Final button text", { half: 1 }), A("intro", "Opening line", { rows: 2 }),
    T("resultTitle", "Result heading"), A("resultNote", "Result note", { rows: 2 }),
    { t: "list", k: "steps", label: "Questions", addLabel: "Add a question", title: o => o.q, blank: () => ({ q: "New question", options: [] }),
      item: [T("q", "Question"), { t: "list", k: "options", label: "Answers", addLabel: "Add an answer", title: o => o.label, blank: () => ({ label: "", services: "", topic: "" }),
        item: [T("label", "Answer"), T("services", "Points to service numbers (e.g. 3,1). First number counts most.", { half: 1 }), { t: "select", k: "topic", label: "Contact-form topic to pre-select", options: () => [["", "(none)"], ...draft.contact.topics.map(t => [t, t])], half: 1 }] }] }])] },

  { id: "watch", label: "YouTube", route: "home", icon: "▶", fields: [G("watch", "", [
    { t: "note", text: "Shows a video player and a channel card on the Home page. With a channel link, the player plays your latest uploads automatically. New videos appear without any editing." },
    { t: "bool", k: "enabled", label: "Show the YouTube section on the Home page" },
    T("eyebrow", "Small label", { half: 1 }), T("title", "Title (use *stars* for accent)", { half: 1 }),
    T("channelName", "Channel name"), A("text", "About the channel", { rows: 4 }),
    T("url", "Channel link (https://www.youtube.com/channel/UC…)", { hint: "Use the long link that contains /channel/UC… for the automatic latest-videos player." }),
    T("video", "Feature one specific video instead (optional)", { hint: "Paste a video link. Leave empty to play the channel's latest uploads." }), T("button", "Button text")])] },

  { id: "apps", label: "Get the app", route: "app", icon: "⬇", fields: [G("apps", "", [
    { t: "note", text: "The “Get the app” page lets visitors install the site as an app and download your Android and Windows apps. Paste the download links (your GitHub Releases page) once the first release exists." },
    { t: "bool", k: "enabled", label: "Show the “Get the app” page (link appears in the footer)" },
    T("eyebrow", "Small label / footer link text", { half: 1 }), T("title", "Title (use *stars* for accent)", { half: 1 }), A("lede", "Intro", { rows: 3 }),
    T("installLabel", "Install button text"),
    T("androidLabel", "Android button text", { half: 1 }), T("androidUrl", "Android download link", { half: 1 }),
    T("windowsLabel", "Windows button text", { half: 1 }), T("windowsUrl", "Windows download link", { half: 1 }),
    T("iosNote", "iPhone / iPad tip"), A("note", "Small print", { rows: 3 })])] },

  { id: "analytics", label: "Visitor stats", route: "home", icon: "▤", custom: "analytics" }
];

/* =============== State =============== */
const DKEY = "so-admin-draft";
let draft = null, published = null, pubJSON = "", active = "settings", refreshers = [], saveT, pvT, pvReady = false;

/* =============== Image handling =============== */
async function shrink(file, max) {
  if (file.type === "image/svg+xml") return file;
  const bmp = await createImageBitmap(file), sc = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas"); c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, "image/webp", .86));
  return blob && blob.type === "image/webp" ? blob : await new Promise(r => c.toBlob(r, "image/jpeg", .88));
}
const toDataURL = b => new Promise((res, rej) => { const f = new FileReader(); f.onload = () => res(f.result); f.onerror = rej; f.readAsDataURL(b); });
const extOf = t => ({ "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png", "image/svg+xml": "svg" }[t] || "img");

async function storeImage(fl, max) {
  const blob = await shrink(fl, max || 1600);
  const name = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}.${extOf(blob.type)}`;
  return Store.live ? await Store.upload(blob, "uploads/" + name) : await toDataURL(blob);
}
function imageField(f, parent) {
  const th = h("div", { class: "th" }), info = h("small"), file = h("input", { type: "file", accept: "image/*" });
  const paste = h("input", { type: "text", placeholder: "…or paste an image link", style: "flex:1;min-width:150px;padding:8px 12px;font-size:13px" });
  const box = h("div", { class: "img" });
  const refresh = () => { const v = parent[f.k]; th.style.backgroundImage = v ? `url("${R.img(v, Store.base)}")` : ""; th.textContent = v ? "" : "No image"; info.textContent = v ? (v.startsWith("data:") ? "Uploaded (stored in this draft)" : v.split("/").pop().slice(0, 46)) : "JPG, PNG or WebP. Automatically optimised."; paste.value = v && !v.startsWith("data:") ? v : ""; };
  async function handle(fl) {
    if (!fl || !fl.type.startsWith("image/")) return toast("Please choose an image file.", 1);
    info.textContent = Store.live ? "Optimising and uploading…" : "Processing…";
    try { parent[f.k] = await storeImage(fl, f.max); refresh(); changed(); toast("Image added"); } catch (e) { refresh(); toast(e.message || "Image failed", 1); }
  }
  file.onchange = () => handle(file.files[0]);
  paste.onchange = () => { parent[f.k] = paste.value.trim(); refresh(); changed(); };
  ["dragenter", "dragover"].forEach(ev => box.addEventListener(ev, e => { e.preventDefault(); box.classList.add("drag"); }));
  ["dragleave", "drop"].forEach(ev => box.addEventListener(ev, e => { e.preventDefault(); box.classList.remove("drag"); }));
  box.addEventListener("drop", e => handle(e.dataTransfer.files[0]));
  box.append(th, h("div", { class: "ctl" }, info, h("button", { class: "btn ghost sm", type: "button", onclick: () => file.click() }, "Choose image"),
    Store.live ? h("button", { class: "btn ghost sm", type: "button", onclick: () => openLibrary(u => { parent[f.k] = u; refresh(); changed(); }) }, "Library") : null,
    h("button", { class: "btn ghost sm", type: "button", onclick: () => { parent[f.k] = ""; refresh(); changed(); } }, "Remove"), paste, file));
  refresh();
  return h("div", { class: "fld" }, h("span", {}, f.label), box);
}

/* Markdown-style article editor with a small toolbar */
function mdField(f, parent) {
  const ta = h("textarea", { rows: 18, spellcheck: "true", oninput: e => { parent[f.k] = e.target.value; changed(); } }, parent[f.k] ?? ""), bar = h("div", { class: "mdbar" });
  const fire = () => { ta.dispatchEvent(new Event("input")); ta.focus(); };
  const wrap = (l, r) => { const s = ta.selectionStart, e = ta.selectionEnd, v = ta.value; ta.value = v.slice(0, s) + l + (v.slice(s, e) || "text") + (r ?? l) + v.slice(e); ta.selectionStart = s + l.length; ta.selectionEnd = s + l.length + (e - s || 4); fire(); };
  const pre = p => { const s = ta.selectionStart, v = ta.value, ls = v.lastIndexOf("\n", s - 1) + 1; ta.value = v.slice(0, ls) + p + v.slice(ls); fire(); };
  const file = h("input", { type: "file", accept: "image/*", style: "display:none" });
  file.onchange = async () => { const fl = file.files[0]; if (!fl) return; toast("Uploading image…"); try { const u = await storeImage(fl, 1600), s = ta.selectionStart; ta.value = ta.value.slice(0, s) + `\n\n![](${u})\n\n` + ta.value.slice(s); fire(); toast("Image inserted"); } catch (e) { toast(e.message, 1); } file.value = ""; };
  [["H2", () => pre("## ")], ["B", () => wrap("**")], ["I", () => wrap("*")], ["Link", () => wrap("[", "](https://)")], ["• List", () => pre("- ")], ["❝ Quote", () => pre("> ")], ["Image", () => file.click()]]
    .forEach(([t, fn]) => bar.append(h("button", { type: "button", onclick: fn }, t)));
  return h("div", { class: "fld" }, h("span", {}, f.label, h("div", { class: "hint" }, "Write normally. Blank line = new paragraph. Use the toolbar for headings, bold, lists, quotes and images.")), bar, ta, file);
}

/* =============== Field renderers =============== */
function fieldsInto(container, fields, parent) {
  let row = null;
  fields.forEach(f => {
    if (f.show && !f.show(parent)) return;
    const el = renderField(f, parent);
    if (f.half) { if (!row) { row = h("div", { class: "row2" }); container.append(row); } row.append(el); if (row.children.length === 2) row = null; }
    else { row = null; container.append(el); }
  });
}
function renderField(f, parent) {
  const set = v => { parent[f.k] = v; changed(); };
  const lab = (inner, extra) => h("label", { class: "fld" }, h("span", {}, f.label, f.hint ? h("div", { class: "hint" }, f.hint) : null), inner, extra);
  switch (f.t) {
    case "note": return h("p", { class: "sec-sub", style: "margin:0 0 14px;font-size:13px" }, typeof f.text === "function" ? f.text(draft) : f.text);
    case "date": return lab(h("input", { type: "date", value: parent[f.k] ?? "", oninput: e => set(e.target.value) }));
    case "md": return mdField(f, parent);
    case "text": return lab(h("input", { type: "text", value: parent[f.k] ?? "", oninput: e => set(e.target.value) }));
    case "number": return lab(h("input", { type: "number", value: parent[f.k] ?? 0, oninput: e => set(+e.target.value) }));
    case "area": return lab(h("textarea", { rows: f.rows || 3, oninput: e => set(e.target.value) }, parent[f.k] ?? ""));
    case "select": return lab(h("select", { onchange: e => set(e.target.value) }, (typeof f.options === "function" ? f.options() : f.options).map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return h("option", { value: v, selected: String(parent[f.k]) === String(v) }, l); })));
    case "color": { const c = h("input", { type: "color", value: /^#[0-9a-f]{6}$/i.test(parent[f.k]) ? parent[f.k] : "#2563eb" }), t = h("input", { type: "text", value: parent[f.k] || "" });
      c.oninput = () => { t.value = c.value; set(c.value); }; t.oninput = () => { if (/^#[0-9a-f]{6}$/i.test(t.value)) c.value = t.value; set(t.value); };
      return lab(h("div", { class: "color" }, c, t)); }
    case "bool": return h("label", { class: "switch" }, h("input", { type: "checkbox", checked: !!parent[f.k], onchange: e => set(e.target.checked) }), f.label);
    case "image": return imageField(f, parent);
    case "strings": return stringsField(f, parent);
    case "list": return listField(f, parent);
    case "group": {
      const obj = f.k ? (parent[f.k] || (parent[f.k] = {})) : parent;
      const g = h("div", { class: f.label ? "group" : "" }, f.label ? h("h3", {}, f.label) : null);
      fieldsInto(g, f.fields, obj); return g;
    }
  }
  return h("span");
}
function ctrl(txt, title, fn, cls) { return h("button", { type: "button", title, class: cls || "", onclick: e => { e.preventDefault(); e.stopPropagation(); fn(); } }, txt); }
function stringsField(f, parent) {
  const arr = parent[f.k] || (parent[f.k] = []), wrap = h("div", { class: "fld" }), box = h("div", { class: "strs" });
  function draw() {
    box.innerHTML = "";
    arr.forEach((v, i) => {
      const inp = f.multi ? h("textarea", { rows: 3, oninput: e => { arr[i] = e.target.value; changed(); } }, v) : h("input", { type: "text", value: v, oninput: e => { arr[i] = e.target.value; changed(); } });
      box.append(h("div", { class: "str" }, inp, h("div", { class: "ctrls" }, ctrl("↑", "Move up", () => { if (i) { [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; draw(); changed(); } }), ctrl("↓", "Move down", () => { if (i < arr.length - 1) { [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]]; draw(); changed(); } }), ctrl("✕", "Remove", () => { arr.splice(i, 1); draw(); changed(); }))));
    });
  }
  draw(); wrap.append(h("span", { class: "lbl" }, f.label), box, h("button", { class: "add", type: "button", onclick: () => { arr.push(""); draw(); changed(); const l = $$("input,textarea", box).pop(); l && l.focus(); } }, "+ Add"));
  return wrap;
}
let dragSrc = null;
function listField(f, parent) {
  const arr = parent[f.k] || (parent[f.k] = []), wrap = h("div", { class: "fld" }), list = h("div", { class: "list" });
  function draw(open) {
    list.innerHTML = "";
    arr.forEach((o, i) => {
      const t = h("span", { class: "t" }), det = h("details", { class: "li", open: i === open });
      const upd = () => { t.textContent = f.title ? f.title(o, i) : "Item " + (i + 1); }; upd(); refreshers.push(upd);
      const grip = h("span", { class: "grip", title: "Drag to reorder", draggable: "true" }, "⠿");
      grip.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); });
      grip.addEventListener("dragstart", e => { dragSrc = { arr, i }; e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", String(i)); try { e.dataTransfer.setDragImage(det, 24, 24); } catch (er) {} det.classList.add("dragging"); });
      grip.addEventListener("dragend", () => { det.classList.remove("dragging"); $$(".li.over").forEach(x => x.classList.remove("over")); dragSrc = null; });
      det.addEventListener("dragover", e => { if (dragSrc && dragSrc.arr === arr) { e.preventDefault(); det.classList.add("over"); } });
      det.addEventListener("dragleave", () => det.classList.remove("over"));
      det.addEventListener("drop", e => { if (!dragSrc || dragSrc.arr !== arr) return; e.preventDefault(); const from = dragSrc.i; dragSrc = null; if (from === i) return; const [it] = arr.splice(from, 1); arr.splice(i, 0, it); draw(i); changed(); });
      det.append(h("summary", {}, grip, h("span", { class: "n" }, i + 1), t, h("span", { class: "ctrls" },
        ctrl("↑", "Move up", () => { if (i) { [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; draw(i - 1); changed(); } }),
        ctrl("↓", "Move down", () => { if (i < arr.length - 1) { [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]]; draw(i + 1); changed(); } }),
        ctrl("⧉", "Duplicate", () => { arr.splice(i + 1, 0, clone(o)); draw(i + 1); changed(); }),
        ctrl("✕", "Delete", () => { if (confirm("Delete this item?")) { arr.splice(i, 1); draw(); changed(); } }, "del")), h("span", { class: "ch" }, "›")));
      const body = h("div", { class: "body" }); fieldsInto(body, f.item, o); det.append(body); list.append(det);
    });
  }
  draw();
  wrap.append(h("span", { class: "lbl" }, f.label), list, h("button", { class: "add", type: "button", onclick: () => { arr.push(f.blank()); draw(arr.length - 1); changed(); list.lastElementChild.scrollIntoView({ behavior: "smooth", block: "center" }); } }, "+ " + (f.addLabel || "Add")));
  return wrap;
}

/* =============== App shell =============== */
function buildSide() {
  const s = $("#side"); s.innerHTML = "";
  SCHEMA.forEach(sec => s.append(h("button", { class: sec.id === active ? "on" : "", "data-id": sec.id, onclick: () => show(sec.id) }, h("span", { class: "i" }, sec.icon), sec.label)));
}
function show(id, keep) {
  active = id; refreshers = []; buildSide();
  const sec = SCHEMA.find(x => x.id === id), f = $("#form"); f.innerHTML = "";
  f.append(h("h1", { class: "sec-title" }, sec.label));
  if (sec.custom === "analytics") renderAnalytics(f);
  else { f.append(h("p", { class: "sec-sub" }, sec.id === "settings" ? "Your name, contact details and site-wide settings." : "Edit anything below. Changes appear in the live preview instantly. Nothing goes public until you press Publish.")); fieldsInto(f, sec.fields, draft); }
  if (!keep) f.scrollTop = 0;
  sendRoute();
}
function sendRouteFor(sec) { return sec.route; }
function changed() {
  refreshers.forEach(fn => fn());
  clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(DKEY, JSON.stringify(draft)); } catch (e) { toast("Browser storage is full. Publish or export soon.", 1); } }, 350);
  clearTimeout(pvT); pvT = setTimeout(sendDraft, 220); status();
  clearTimeout(hist.t); hist.t = setTimeout(snap, 600);
}
/* ---- undo / redo ---- */
const hist = { s: [], i: -1, t: null };
function snap() { clearTimeout(hist.t); hist.t = null; const j = JSON.stringify(draft); if (hist.s[hist.i] === j) return; hist.s = hist.s.slice(0, hist.i + 1); hist.s.push(j); if (hist.s.length > 60) hist.s.shift(); hist.i = hist.s.length - 1; undoBtns(); }
function undoBtns() { $("#b-undo").disabled = hist.i <= 0; $("#b-redo").disabled = hist.i >= hist.s.length - 1; }
function jump(d) {
  if (hist.t) snap(); const n = hist.i + d; if (n < 0 || n >= hist.s.length) return;
  hist.i = n; draft = JSON.parse(hist.s[n]); const f = $("#form"), top = f.scrollTop; show(active, true); f.scrollTop = top;
  try { localStorage.setItem(DKEY, JSON.stringify(draft)); } catch (e) {} sendDraft(); status(); undoBtns(); toast(d < 0 ? "Undone" : "Redone");
}
$("#b-undo").onclick = () => jump(-1); $("#b-redo").onclick = () => jump(1);
function status() {
  const dirty = JSON.stringify(draft) !== pubJSON, s = $("#status");
  s.className = "status " + (dirty ? "dirty" : "ok"); $("span", s).textContent = dirty ? "Unpublished changes" : "Everything is published";
}
function sendDraft() { const w = $("#pv-iframe").contentWindow; if (w && pvReady) w.postMessage({ type: "so-draft", content: draft }, location.origin); }
function sendRoute() { const w = $("#pv-iframe").contentWindow, sec = SCHEMA.find(x => x.id === active); if (w && pvReady) w.postMessage({ type: "so-route", route: sec.route }, location.origin); }
addEventListener("message", e => { if (e.origin === location.origin && e.data && e.data.type === "so-preview-ready") { pvReady = true; sendDraft(); sendRoute(); } });

function togglePreview(on) {
  const sh = $(".shell"); const want = on == null ? !sh.classList.contains("pv-on") : on;
  sh.classList.toggle("pv-on", want);
  if (want && $("#pv-iframe").getAttribute("src") === "about:blank") $("#pv-iframe").src = "../index.html?preview=1#/" + SCHEMA.find(x => x.id === active).route;
}
$("#b-preview").onclick = () => togglePreview();
$("#pv-x").onclick = () => togglePreview(false);
$$(".pv-sz button").forEach(b => b.onclick = () => { $$(".pv-sz button").forEach(x => x.classList.toggle("on", x === b)); $(".pv-frame").classList.toggle("phone", b.dataset.w === "phone"); });

/* =============== Publish / export =============== */
const crcT = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = u => { let c = ~0; for (let i = 0; i < u.length; i++) c = crcT[(c ^ u[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
function makeZip(files) {
  const enc = new TextEncoder(), parts = [], central = []; let off = 0; const n = new Date();
  const dt = (n.getHours() << 11) | (n.getMinutes() << 5) | (n.getSeconds() >> 1), dd = ((n.getFullYear() - 1980) << 9) | ((n.getMonth() + 1) << 5) | n.getDate();
  for (const f of files) {
    const nm = enc.encode(f.name), crc = crc32(f.data), sz = f.data.length, lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(10, dt, true); lh.setUint16(12, dd, true); lh.setUint32(14, crc, true); lh.setUint32(18, sz, true); lh.setUint32(22, sz, true); lh.setUint16(26, nm.length, true);
    parts.push(new Uint8Array(lh.buffer), nm, f.data);
    const ch = new DataView(new ArrayBuffer(46)); ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(12, dt, true); ch.setUint16(14, dd, true); ch.setUint32(16, crc, true); ch.setUint32(20, sz, true); ch.setUint32(24, sz, true); ch.setUint16(28, nm.length, true); ch.setUint32(42, off, true);
    central.push(new Uint8Array(ch.buffer), nm); off += 30 + nm.length + sz;
  }
  const cs = central.reduce((a, b) => a + b.length, 0), end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, cs, true); end.setUint32(16, off, true);
  return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type: "application/zip" });
}
function dataUrlBytes(u) { const [m, b] = u.split(","), bin = atob(b), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return { mime: m.match(/data:(.*?);/)[1], bytes: a }; }
function download(blob, name) { const a = h("a", { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove(); }
const contentJs = o => "/* Default content. The admin can override this live (Supabase) or export a replacement of this file. */\nwindow.SO_DEFAULT = " + JSON.stringify(o, null, 1) + ";\n";
function exportZip() {
  const files = [], out = clone(draft); let n = 0;
  (function walk(o) { for (const k of Object.keys(o)) { const v = o[k];
    if (typeof v === "string" && v.startsWith("data:image/")) { const { mime, bytes } = dataUrlBytes(v), nm = `assets/uploads/img-${Date.now().toString(36)}-${++n}.${extOf(mime)}`; files.push({ name: nm, data: bytes }); o[k] = nm; }
    else if (v && typeof v === "object") walk(v); } })(out);
  files.unshift({ name: "content/content.js", data: new TextEncoder().encode(contentJs(out)) });
  download(makeZip(files), `portfolio-update-${new Date().toISOString().slice(0, 10)}.zip`);
  toast("Downloaded. Unzip into your site folder (overwrite) and re-deploy.");
}
async function publish() {
  if (!Store.live) return exportZip();
  const b = $("#b-publish"); b.disabled = true; b.textContent = "Publishing…";
  try { await Store.publish(draft); published = clone(draft); pubJSON = JSON.stringify(published); status(); toast("Published. Your live site is updated."); }
  catch (e) { toast(e.message, 1); } finally { b.disabled = false; b.textContent = "Publish"; }
}
$("#b-publish").onclick = publish;

$("#b-more").onclick = e => { e.stopPropagation(); $("#menu").hidden = !$("#menu").hidden; };
document.addEventListener("click", () => $("#menu").hidden = true);
$("#menu").addEventListener("click", async e => {
  const a = e.target.closest("button")?.dataset.a; if (!a) return;
  if (a === "discard") { if (confirm("Discard your draft and go back to what is currently published?")) { draft = clone(published); localStorage.removeItem(DKEY); show(active); changed(); toast("Draft discarded"); } }
  if (a === "prev") { if (!Store.live) return toast("Version history needs a Supabase connection.", 1); try { const p = await Store.loadPrev(); if (!p) return toast("No previous version yet.", 1); draft = Store.merge(window.SO_DEFAULT, p); show(active); changed(); toast("Previous version loaded as a draft. Review, then Publish."); } catch (er) { toast(er.message, 1); } }
  if (a === "import") { $("#imp").click(); }
  if (a === "library") { if (!Store.live) return toast("The media library needs Supabase.", 1); openLibrary(null); }
  if (a === "backup") { download(new Blob([contentJs(draft)], { type: "text/javascript" }), "content-backup.js"); toast("Backup downloaded"); }
  if (a === "logout") { Store.logout(); location.reload(); }
});
$("#imp").addEventListener("change", async e => {
  const f = e.target.files[0]; e.target.value = ""; if (!f) return;
  try {
    let list = JSON.parse(await f.text()); if (!Array.isArray(list)) list = list.projects;
    if (!Array.isArray(list)) throw new Error("Expected a list of projects.");
    const have = new Set(draft.work.projects.map(p => String(p.url || "").replace(/\/+$/, "").toLowerCase()));
    let n = 0;
    list.forEach(p => { const u = String(p.url || "").replace(/\/+$/, "").toLowerCase(); if (!p.name || have.has(u)) return; draft.work.projects.push({ name: "", cat: "learning", tag: "", url: "", kind: "list", c1: "#2563eb", c2: "#0b1b3d", image: "", featured: false, desc: "", feats: [], ...p }); have.add(u); n++; });
    show("work"); changed(); toast(n ? `Added ${n} project${n > 1 ? "s" : ""}. Review them, then Publish.` : "Nothing new to add (those links are already there).");
  } catch (er) { toast("Couldn't import: " + er.message, 1); }
});
addEventListener("keydown", e => {
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName), k = e.key.toLowerCase();
  if ((e.metaKey || e.ctrlKey) && !typing && (k === "z" || k === "y")) { e.preventDefault(); jump(k === "y" || e.shiftKey ? 1 : -1); }
});
addEventListener("keydown", e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") { e.preventDefault(); try { localStorage.setItem(DKEY, JSON.stringify(draft)); } catch (er) {} toast("Draft saved in this browser"); } });

/* =============== Media library =============== */
async function openLibrary(onPick) {
  const lib = $("#lib"), grid = $("#lib-grid"), msg = $("#lib-msg"); lib.hidden = false; grid.innerHTML = ""; msg.textContent = "Loading…";
  try {
    const items = await Store.listMedia();
    msg.textContent = items.length ? (onPick ? "Click an image to use it." : "Click an image to open it. ✕ deletes it permanently.") : "No uploaded images yet.";
    items.forEach(it => {
      const t = h("div", { class: "lib-t" },
        h("button", { class: "lib-img", type: "button", title: it.name, style: `background-image:url("${it.url}")`, onclick: () => { if (onPick) { onPick(it.url); lib.hidden = true; } else window.open(it.url, "_blank", "noopener"); } }),
        h("small", {}, it.size ? Math.round(it.size / 1024) + " KB" : ""),
        h("button", { class: "lib-del", type: "button", title: "Delete", onclick: async () => { if (!confirm("Delete this image permanently? Anywhere it is used will show a gap.")) return; try { await Store.removeMedia(it.name); t.remove(); toast("Deleted"); } catch (e) { toast(e.message, 1); } } }, "✕"));
      grid.append(t);
    });
  } catch (e) { msg.textContent = e.message; }
}
$("#lib-x").onclick = () => { $("#lib").hidden = true; };
$("#lib").addEventListener("pointerdown", e => { if (e.target.id === "lib") $("#lib").hidden = true; });

/* =============== Visitor stats =============== */
function renderAnalytics(box) {
  box.append(h("p", { class: "sec-sub" }, "Anonymous, cookie-free counts from your live site. Your own visits while signed in are never counted."));
  if (!Store.live) { box.append(h("div", { class: "group" }, h("h3", {}, "Needs Supabase"), h("p", { class: "sec-sub" }, "Connect Supabase (SETUP.md), then run supabase/upgrade.sql to start counting visits."))); return; }
  const bar = h("div", { class: "an-bar" }), out = h("div"); box.append(bar, out); let days = 30;
  [7, 30, 90].forEach(d => bar.append(h("button", { class: "btn ghost sm" + (d === days ? " on" : ""), onclick: e => { days = d; $$("button", bar).forEach(b => b.classList.toggle("on", b === e.currentTarget)); load(); } }, `Last ${d} days`)));
  async function load() {
    out.innerHTML = '<p class="sec-sub">Loading…</p>';
    try { const ev = await Store.events(days); out.innerHTML = ""; out.append(dash(ev, days)); }
    catch (e) { out.innerHTML = ""; out.append(e.message === "NO_TABLE" ? h("div", { class: "group" }, h("h3", {}, "One quick setup step"), h("p", { class: "sec-sub" }, "Run supabase/upgrade.sql once in your Supabase SQL Editor (safe to run again). Visits start counting right after.")) : h("div", { class: "group" }, e.message)); }
  }
  load();
}
function dash(ev, days) {
  const pv = ev.filter(e => e.type === "pageview"), count = (arr, fn) => { const m = {}; arr.forEach(e => { const k = fn(e); if (k) m[k] = (m[k] || 0) + 1; }); return Object.entries(m).sort((x, y) => y[1] - x[1]); };
  const ps = R.projSlugs(draft), as = R.artSlugs(draft), names = { home: "Home", about: "About", work: "Work", studies: "Case studies", services: "Services", writing: "Writing", insights: "Insights", credentials: "Credentials", contact: "Contact", kit: "Media kit" };
  const nameOf = l => l.startsWith("work/") ? ((draft.work.projects[ps.indexOf(l.slice(5))] || {}).name || l) + " · page" : l.startsWith("insights/") ? ((draft.insights.items[as.indexOf(l.slice(9))] || {}).title || l) : (names[l] || l);
  const sessions = new Set(ev.map(e => e.sid)), dev = {}; ev.forEach(e => { if (e.device) dev[e.sid] = e.device; });
  const mob = Object.values(dev).filter(x => x === "mobile").length, tot = Object.keys(dev).length || 1;
  const by = {}; for (let i = days - 1; i >= 0; i--) by[new Date(Date.now() - i * 864e5).toISOString().slice(0, 10)] = 0; pv.forEach(e => { const d = e.created_at.slice(0, 10); if (d in by) by[d]++; });
  const max = Math.max(1, ...Object.values(by)), n = t => ev.filter(e => e.type === t).length;
  const card = (v, l) => h("div", { class: "an-card" }, h("b", {}, v), h("span", {}, l));
  const list = (title, rows, fmt) => h("div", { class: "group" }, h("h3", {}, title), rows.length ? h("div", { class: "an-list" }, rows.slice(0, 8).map(([k, v]) => h("div", {}, h("span", {}, fmt ? fmt(k) : k), h("b", {}, v)))) : h("p", { class: "sec-sub", style: "margin:0" }, "Nothing yet."));
  return h("div", {},
    h("div", { class: "an-grid" }, card(sessions.size, "Visitors"), card(pv.length, "Page views"), card(n("outbound"), "Live-site clicks"), card(n("contact_submit"), "Messages sent"), card(n("guide_done"), "Guides completed"), card(n("kit_print"), "Media kits saved")),
    h("div", { class: "group" }, h("h3", {}, "Page views per day ", h("small", {}, `last ${days} days`)), h("div", { class: "an-bars" }, Object.entries(by).map(([d, v]) => h("i", { title: `${d}: ${v}`, style: `height:${Math.max(3, v / max * 100)}%` })))),
    h("div", { class: "row2" }, list("Most viewed pages", count(pv, e => e.label), nameOf), list("Live sites opened from your portfolio", count(ev.filter(e => e.type === "outbound"), e => e.label))),
    h("div", { class: "row2" }, list("Where visitors came from", count(ev.filter(e => e.type === "pageview"), e => e.ref)), h("div", { class: "group" }, h("h3", {}, "Devices"), h("div", { class: "an-list" }, h("div", {}, h("span", {}, "Mobile"), h("b", {}, Math.round(mob / tot * 100) + "%")), h("div", {}, h("span", {}, "Desktop"), h("b", {}, Math.round((tot - mob) / tot * 100) + "%"))))));
}

/* =============== Auto sign-out when idle (live mode) =============== */
function idleGuard() {
  if (!Store.live) return; let t;
  const reset = () => { clearTimeout(t); t = setTimeout(() => { try { localStorage.setItem(DKEY, JSON.stringify(draft)); } catch (e) {} Store.logout(); location.reload(); }, 30 * 60 * 1000); };
  ["pointerdown", "keydown", "scroll", "touchstart"].forEach(ev => addEventListener(ev, reset, { passive: true })); reset();
}

/* =============== Boot =============== */
async function startApp() {
  $("#login").hidden = true; $("#app").hidden = false;
  $("#mode-label").textContent = Store.live ? "Live · connected" : "Local mode · exports files";
  const res = await Store.loadPublished();
  published = res.data; pubJSON = JSON.stringify(published);
  let saved = null; try { saved = JSON.parse(localStorage.getItem(DKEY) || "null"); } catch (e) {}
  draft = saved ? Store.merge(window.SO_DEFAULT, saved) : clone(published);
  if (saved && JSON.stringify(draft) !== pubJSON) { const b = $("#banner"); b.hidden = false; b.textContent = "Restored your unpublished draft from this browser."; setTimeout(() => b.hidden = true, 4500); }
  if (!Store.live) { const b = $("#banner"); b.hidden = false; b.innerHTML = "Local mode: edits are previewed here. Press <b>Publish</b> to download a ready-to-upload update. Connect Supabase (see SETUP.md) for one-click live publishing."; $("#b-publish").textContent = "Download update"; }
  show("settings"); status(); snap(); idleGuard();
  if (innerWidth > 1400) togglePreview(true);
}
function showLogin() { $("#login").hidden = false; $("#l-email").value = CFG.adminEmail || ""; }
$("#login-form").addEventListener("submit", async e => {
  e.preventDefault(); const err = $("#l-err"), b = $("button", e.target); err.textContent = ""; b.disabled = true;
  try { await Store.login($("#l-email").value.trim(), $("#l-pass").value); await startApp(); } catch (er) { err.textContent = er.message; } finally { b.disabled = false; }
});
(async () => {
  try { if (Store.live && !(await Store.token())) return showLogin(); await startApp(); }
  catch (e) { console.error(e); document.body.innerHTML = '<p style="padding:40px;font-family:sans-serif;color:#fff">Admin failed to start: ' + e.message + "</p>"; }
})();
})();
