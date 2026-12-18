(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const Store = window.SOStore, R = window.SORender;
const root = document.documentElement;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fine = matchMedia("(pointer: fine)").matches;
const PREVIEW = new URLSearchParams(location.search).has("preview");
/* True inside the Windows / Android apps (their build adds app-config.js). */
const NATIVE = !!window.APP_CONFIG;
if (NATIVE) document.documentElement.classList.add("is-native");
let C = null;               // current content
let dragMoved = 0, lastFocus = null;

/* ---------- Toast ---------- */
let toastT;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 2200); }

/* ---------- Routes ---------- */
const ROUTES = [["home", "Home"], ["about", "About"], ["work", "Work"], ["studies", "Case studies"], ["services", "Services"], ["writing", "Writing"], ["insights", "Insights"], ["credentials", "Credentials"], ["contact", "Contact"]];
const DYN = ["project", "article", "kit", "app"];
let current = null, curNav = null, curKey = "";
const routeVisible = n => n !== "insights" || !C || R.pubArticles(C).length > 0;
const visibleRoutes = () => ROUTES.filter(([n]) => routeVisible(n));
function parseHash() {
  const parts = location.hash.replace(/^#\/?/, "").split("/"), r = parts[0] || "home";
  let sub = parts[1] || ""; try { sub = decodeURIComponent(sub); } catch (e) {}
  if (r === "work" && sub) return { view: "project", nav: "work", sub };
  if (r === "insights" && sub) return { view: "article", nav: "insights", sub };
  if (r === "kit") return { view: "kit", nav: "", sub: "" };
  if (r === "app") return { view: "app", nav: "", sub: "" };
  if (ROUTES.some(x => x[0] === r) && routeVisible(r)) return { view: r, nav: r, sub: "" };
  return { view: "home", nav: "home", sub: "" };
}
function placeInd(container, active) {
  const ind = container && $(".ind", container);
  if (!ind || !active || !active.offsetWidth) return;
  ind.style.width = active.offsetWidth + "px"; ind.style.transform = `translateX(${active.offsetLeft}px)`;
}
function syncNav() {
  const showIns = routeVisible("insights");
  $$('[data-nav="insights"]').forEach(a => a.style.display = showIns ? "" : "none");
  ["#tabs", "#dock"].forEach(sel => {
    const c = $(sel); if (!c) return; let act = null;
    $$("a", c).forEach(a => { const on = a.dataset.nav === curNav; a.classList.toggle("on", on); if (on) { a.setAttribute("aria-current", "page"); act = a; } else a.removeAttribute("aria-current"); });
    const more = $("button.more", c); if (more) { const hidden = !act; more.classList.toggle("on", hidden); if (hidden) act = more; }
    const ind = $(".ind", c); if (ind) ind.style.opacity = act ? 1 : 0; placeInd(c, act);
  });
}
function titleFor(t) {
  const s = C.settings;
  if (t.view === "home") return `${s.siteName} — ${s.homeTitleSuffix}`;
  if (t.view === "project") { const p = C.work.projects[R.projSlugs(C).indexOf(t.sub)]; return `${p ? p.name : "Project"} · Work · ${s.siteName}`; }
  if (t.view === "article") { const x = R.pubArticles(C).find(y => y.slug === t.sub); return `${x ? x.a.title : "Article"} · Insights · ${s.siteName}`; }
  if (t.view === "kit") return `${C.kit.title} · ${s.siteName}`;
  if (t.view === "app") return `${(C.apps && C.apps.eyebrow) || "Get the app"} · ${s.siteName}`;
  return `${$("#v-" + t.view).dataset.title} · ${s.siteName}`;
}
function setMeta(t) {
  let d = C.settings.metaDescription;
  if (t.view === "article") { const x = R.pubArticles(C).find(y => y.slug === t.sub); if (x && x.a.excerpt) d = x.a.excerpt; }
  if (t.view === "project") { const p = C.work.projects[R.projSlugs(C).indexOf(t.sub)]; if (p && p.desc) d = p.desc; }
  $("#meta-desc").content = d;
}
function go(t, instant) {
  const key = t.view + "|" + t.sub; if (key === curKey) return;
  const main = $("#main");
  const swap = () => {
    $$(".view").forEach(v => v.classList.remove("active"));
    const v = $("#v-" + t.view);
    if (DYN.includes(t.view)) v.innerHTML = R.dyn[t.view](C, t.sub, "");
    v.classList.add("active"); current = t.view; curNav = t.nav; curKey = key;
    document.title = titleFor(t); setMeta(t);
    window.scrollTo({ top: 0, behavior: "instant" });
    syncNav(); armReveals(v); afterRender(); onScroll(); main.classList.remove("out");
    if (t.view === "studies") radarIntro();
    track("pageview", t.view === "project" ? "work/" + t.sub : t.view === "article" ? "insights/" + t.sub : t.view);
  };
  if (instant || reduce || !current) { swap(); return; }
  main.classList.add("out"); setTimeout(swap, 260);
}
addEventListener("hashchange", () => go(parseHash()));
function navigate(name) { if (location.hash !== "#/" + name) location.hash = "#/" + name; }

/* ---------- Reveal, counters, scroll ---------- */
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; e.target.classList.add("in"); io.unobserve(e.target);
  const b = $("[data-count]", e.target); if (b) countUp(b);
}), { threshold: .12, rootMargin: "0px 0px -6% 0px" });
function armReveals(view, instant) {
  $$(".rv", view).forEach(el => { if (instant) { el.classList.add("in"); } else { el.classList.remove("in"); io.observe(el); } });
  $$("[data-count]", view).forEach(b => b.textContent = instant ? b.dataset.count + (b.dataset.suffix || "") : "0" + (b.dataset.suffix || ""));
}
function countUp(el) {
  const to = +el.dataset.count, suf = el.dataset.suffix || "";
  if (reduce) { el.textContent = to + suf; return; }
  const t0 = performance.now();
  (function f(t) { const p = Math.min(1, (t - t0) / 1400), e = 1 - Math.pow(1 - p, 4); el.textContent = Math.round(to * e) + suf; if (p < 1) requestAnimationFrame(f); })(t0);
}
let words = [];
function onScroll() {
  const h = root, max = h.scrollHeight - innerHeight;
  $("#progress").style.transform = `scaleX(${max > 0 ? h.scrollTop / max : 0})`;
  const say = $("#say");
  if (current === "home" && say && words.length) {
    const r = say.getBoundingClientRect(), p = Math.min(1, Math.max(0, (innerHeight * .8 - r.top) / (r.height + innerHeight * .25)));
    words.forEach((w, i) => w.classList.toggle("lit", i / words.length < p));
  }
}
addEventListener("scroll", onScroll, { passive: true });
addEventListener("resize", () => { syncNav(); placeAllInds(); });

/* ---------- Hero word swap ---------- */
let swapI = 0;
setInterval(() => {
  const el = $("#swap"); if (!el || reduce || !C) return;
  const list = C.home.hero.words || []; if (list.length < 2) return;
  el.classList.add("out");
  setTimeout(() => { swapI = (swapI + 1) % list.length; el.textContent = list[swapI]; el.classList.remove("out"); }, 420);
}, 2800);

/* ---------- Theme & accent ---------- */
const store = Store.ls, themeOrder = ["auto", "light", "dark"];
function setAccent(a, silent) { root.dataset.accent = a; store.set("so-accent", a); readColors(); if (!silent) toast("Accent: " + a[0].toUpperCase() + a.slice(1)); }
$("#btn-theme").onclick = () => { const cur = root.dataset.theme || "auto", n = themeOrder[(themeOrder.indexOf(cur) + 1) % 3]; root.dataset.theme = n; store.set("so-theme", n); toast("Theme: " + n[0].toUpperCase() + n.slice(1)); readColors(); };
$$(".accents button").forEach(b => b.onclick = () => setAccent(b.dataset.a));

/* ---------- Placement helpers ---------- */
function placeAllInds() { placeInd($("#filters"), $("#filters .on")); $$(".lms-tabs").forEach(t => placeInd(t, $(".on", t))); }

/* ---------- Content to DOM ---------- */
function renderAll(instant) {
  ROUTES.forEach(([n]) => { $("#v-" + n).innerHTML = R.views[n](C, ""); });
  $("#foot-text").innerHTML = R.footer(C); $("#foot-links").innerHTML = R.footerLinks(C);
  $("#brand-mark").textContent = C.profile.mark || "SO"; $("#brand-name").textContent = C.profile.name;
  $("#meta-desc").content = C.settings.metaDescription;
  const ld = { "@context": "https://schema.org", "@type": "Person", name: C.profile.name, jobTitle: C.profile.jobTitle, email: "mailto:" + C.profile.email, telephone: (C.profile.phones[0] || {}).number, sameAs: [C.profile.linkedin], worksFor: { "@type": "Organization", name: C.profile.org } };
  $("#ldjson").textContent = JSON.stringify(ld);
  if (!store.get("so-accent") && C.settings.defaultAccent) root.dataset.accent = C.settings.defaultAccent;
  buildPalette();
  if (current) { const t = parseHash(), v = $("#v-" + current); if (DYN.includes(current)) v.innerHTML = R.dyn[current](C, t.sub, ""); v.classList.add("active"); armReveals(v, instant); afterRender(); document.title = titleFor(t); setMeta(t); }
}
function afterRender() {
  const say = $("#say");
  if (say && !say.dataset.split) { say.innerHTML = say.textContent.trim().split(/\s+/).map(w => `<span>${w}</span>`).join(" "); say.dataset.split = 1; }
  words = say ? [...say.children] : [];
  swapI = 0; setTimeout(() => { placeAllInds(); }, 60);
  initRadar();
  if (current === "contact") applyPrefill();
}
function applyContent(c, instant) { C = c; trackInit(); renderAll(instant); syncNav(); onScroll(); }

/* ---------- Filters & LMS tabs (delegated) ---------- */
document.addEventListener("click", e => {
  const f = e.target.closest("#filters button");
  if (f) {
    const fl = $("#filters"); $$("button", fl).forEach(x => x.classList.toggle("on", x === f)); placeInd(fl, f);
    $$("#work-grid .pc").forEach(c => { const show = f.dataset.f === "all" || c.dataset.cat === f.dataset.f; c.classList.toggle("hide", !show); });
    return;
  }
  const t = e.target.closest(".lms-tabs button");
  if (t) {
    const study = t.closest(".study"), st = C.studies.items[+study.dataset.si], sh = st.shots[+t.dataset.s], tabs = t.closest(".lms-tabs");
    $$("button", tabs).forEach(b => b.classList.toggle("on", b === t)); placeInd(tabs, t);
    const im = $(".lms-img", study); im.classList.add("sw");
    setTimeout(() => { im.src = R.img(sh.image, ""); im.onload = () => im.classList.remove("sw"); setTimeout(() => im.classList.remove("sw"), 450); }, 160);
    $(".lms-url", study).textContent = sh.url; $(".lms-cap", study).textContent = sh.caption;
  }
});

/* ---------- Item modal (projects, books, bookstore) ---------- */
const pm = $("#pm");
function openItem(o) {
  lastFocus = document.activeElement;
  $("#pm-tag").textContent = o.tag; $("#pm-t").textContent = o.name; $("#pm-d").textContent = o.desc || "";
  $("#pm-d").style.display = o.desc ? "" : "none";
  $("#pm-f").innerHTML = (o.feats || []).map(f => `<li>${R.esc(f)}</li>`).join("");
  $("#pm-note").textContent = o.note || "";
  $("#pm-open").href = /^https?:/i.test(o.url) ? o.url : "https://" + o.url; $("#pm-open-l").textContent = o.openLabel || "Open live";
  const st = $(".pm-stage", pm); st.style.setProperty("--c1", o.c1 || "#333"); st.style.setProperty("--c2", o.c2 || "#111");
  $("#pm-screen").innerHTML = `<div><div class="big-i">▶</div>Tap “Preview here” to run it inside this phone.</div>`;
  const pv = $("#pm-prev"); pv.style.display = ""; pv.dataset.url = $("#pm-open").href;
  openOverlay(pm); $("#pm-x").focus();
}
$("#pm-prev").onclick = e => {
  const url = e.currentTarget.dataset.url, s = $("#pm-screen");
  s.innerHTML = '<div><div class="sp"></div>Loading live preview…</div>';
  const f = document.createElement("iframe"); f.src = url; f.title = "Live preview"; f.loading = "lazy";
  f.setAttribute("sandbox", "allow-scripts allow-same-origin allow-forms allow-popups");
  let ok = false; f.onload = () => { ok = true; s.firstElementChild && s.firstElementChild.remove(); };
  s.appendChild(f); setTimeout(() => { if (!ok) toast("Slow to load. You can always open the live site."); }, 9000);
  e.currentTarget.style.display = "none";
};
document.addEventListener("click", e => {
  const moved = dragMoved; dragMoved = 0; if (moved) return;
  const c = e.target.closest(".pc[data-pid]");
  if (c) { const i = +c.dataset.pid; track("project_open", C.work.projects[i].name); navigate("work/" + R.projSlugs(C)[i]); return; }
  const b = e.target.closest(".book[data-bid]");
  if (b) { const k = C.writing.books[+b.dataset.bid]; track("book_open", k.title); openItem({ tag: "Book", name: k.title, desc: k.desc, url: k.url, c1: k.c1, c2: k.c2, openLabel: "Open book page", note: "Some stores don't allow previews inside other sites. If the phone stays blank, use “Open book page”." }); return; }
  if (e.target.closest("[data-store]")) { const s = C.writing.bookstore; openItem({ tag: "Bookstore", name: s.title, desc: s.text, url: s.url, c1: "#2563eb", c2: "#1e1b4b", openLabel: "Visit the bookstore", note: "Some stores don't allow previews inside other sites. If the phone stays blank, use “Visit the bookstore”." }); }
});

/* ---------- Overlays ---------- */
function openOverlay(o) { const rg = $("#ring"); if (rg) rg.classList.remove("big", "link"); o.hidden = false; requestAnimationFrame(() => o.classList.add("show")); document.body.style.overflow = "hidden"; }
function closeOverlay(o) {
  if (o.hidden) return; o.classList.remove("show");
  setTimeout(() => { o.hidden = true; if (o === pm) $("#pm-screen").innerHTML = ""; }, 350);
  document.body.style.overflow = ""; if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
}
$$(".overlay").forEach(o => o.addEventListener("pointerdown", e => { if (e.target === o) closeOverlay(o); }));
$("#pm-x").onclick = () => closeOverlay(pm);

/* ---------- Readiness radar ---------- */
const MIN = 8, MAX = 40, RAD = 120;
let vals = [], shown = [], dims = [];
const reduceM = reduce;
const pt = (i, v) => { const a = -Math.PI / 2 + i * 2 * Math.PI / dims.length; const r = RAD * v / MAX; return [Math.cos(a) * r, Math.sin(a) * r]; };
function initRadar() {
  const wrap = $(".study.readiness"); if (!wrap) { dims = []; return; }
  dims = C.studies.items[+wrap.dataset.si].dims || []; const N = dims.length; if (!N) return;
  vals = dims.map(() => 28); shown = vals.slice();
  const radar = $("#radar"); let s = "";
  [.25, .5, .75, 1].forEach(f => s += `<polygon class="ring" points="${dims.map((_, i) => pt(i, MAX * f).join(",")).join(" ")}"/>`);
  dims.forEach((d, i) => {
    const a = -Math.PI / 2 + i * 2 * Math.PI / N, [x, y] = pt(i, MAX), lx = Math.cos(a) * (RAD + 30), ly = Math.sin(a) * (RAD + 30);
    s += `<line class="axis" x1="0" y1="0" x2="${x}" y2="${y}"/>`;
    const ws = d.replace(" & ", " &|").split(/[ |]/).reduce((acc, w) => { const l = acc[acc.length - 1]; if (l && (l + " " + w).length < 14) acc[acc.length - 1] = l + " " + w; else acc.push(w); return acc; }, []);
    s += `<text x="${lx}" y="${ly - (ws.length - 1) * 6}">${ws.map((w, k) => `<tspan x="${lx}" dy="${k ? 12 : 0}">${R.esc(w)}</tspan>`).join("")}</text>`;
  });
  s += `<polygon class="poly" id="poly" points=""/>` + dims.map((_, i) => `<circle class="pt" r="5" id="pt${i}"/>`).join("");
  radar.innerHTML = s;
  $("#r-sliders").innerHTML = dims.map((d, i) => `<div class="sl"><label for="sl${i}">${R.esc(d)}<b id="sv${i}">${vals[i]}</b></label><input type="range" id="sl${i}" data-i="${i}" min="${MIN}" max="${MAX}" value="${vals[i]}"></div>`).join("");
  $("#r-max").textContent = "/ " + N * MAX;
  paint();
}
const band = p => p < .45 ? "Early development" : p < .62 ? "Emerging" : p < .8 ? "Established" : "Strong";
const lc = d => d.replace(" & ", " and ").toLowerCase();
function paint() {
  const N = dims.length; if (!N || !$("#poly")) return;
  $("#poly").setAttribute("points", shown.map((v, i) => pt(i, v).join(",")).join(" "));
  shown.forEach((v, i) => { const [x, y] = pt(i, v), c = $("#pt" + i); c.setAttribute("cx", x); c.setAttribute("cy", y); });
  $$("#r-sliders input").forEach((inp, i) => { inp.value = vals[i]; inp.style.setProperty("--p", ((vals[i] - MIN) / (MAX - MIN)) * 100 + "%"); $("#sv" + i).textContent = vals[i]; });
  const tot = vals.reduce((a, b) => a + b, 0);
  $("#r-total").textContent = tot; $("#r-band").textContent = band(tot / (N * MAX));
  const order = vals.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]);
  if (order[0][0] - order[N - 1][0] < 5) { $("#r-str").textContent = "An evenly balanced profile. No single dimension stands far above the rest, which is a steady base to build from."; $("#r-pri").textContent = "With nothing lagging, the next step is choosing one dimension to stretch deliberately rather than fixing a gap."; }
  else { $("#r-str").textContent = `Strongest in ${lc(dims[order[0][1]])} and ${lc(dims[order[1][1]])}. These are anchors to lean on while other areas develop.`; $("#r-pri").textContent = `Most room to grow in ${lc(dims[order[N - 1][1]])} and ${lc(dims[order[N - 2][1]])}. Small, structured practice here is likely to lift the whole profile.`; }
}
function tween(to) {
  if (reduceM) { vals = to.slice(); shown = to.slice(); paint(); return; }
  const from = shown.slice(), t0 = performance.now(), keep = to.slice();
  (function f(t) {
    const p = Math.min(1, (t - t0) / 650), e = 1 - Math.pow(1 - p, 3);
    shown = from.map((v, i) => v + (keep[i] - v) * e); vals = shown.map(Math.round); paint();
    if (p < 1) requestAnimationFrame(f); else { shown = keep.slice(); vals = keep.slice(); paint(); }
  })(t0);
}
function radarIntro() { if (!dims.length || reduceM) return; const target = vals.slice(); shown = dims.map(() => MIN); paint(); setTimeout(() => tween(target), 400); }
document.addEventListener("input", e => { const inp = e.target.closest("#r-sliders input"); if (inp) { const i = +inp.dataset.i; vals[i] = +inp.value; shown[i] = vals[i]; paint(); } });
document.addEventListener("click", e => {
  const b = e.target.closest(".presets button"); if (!b || !dims.length) return;
  const N = dims.length, P = { bal: dims.map(() => 28), think: dims.map((_, i) => [30, 18, 26, 38, 24, 26][i % 6]), calm: dims.map((_, i) => [14, 12, 32, 22, 38, 26][i % 6]) };
  tween(P[b.dataset.p]);
});

/* ---------- Pointer effects ---------- */
document.addEventListener("pointermove", e => {
  const s = e.target.closest && e.target.closest(".spot,.pc");
  if (s) { const r = s.getBoundingClientRect(); s.style.setProperty("--mx", e.clientX - r.left + "px"); s.style.setProperty("--my", e.clientY - r.top + "px"); }
  if (!fine || reduce) return;
  const t = e.target.closest && e.target.closest(".tilt");
  $$(".tilt").forEach(el => { if (el !== t) el.style.transform = ""; });
  if (t) { const r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; t.style.transform = `perspective(1100px) rotateY(${x * 9}deg) rotateX(${-y * 9}deg) scale(1.01)`; }
  const m = e.target.closest(".mag");
  if (m) { const r = m.getBoundingClientRect(); m.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .2}px,${(e.clientY - r.top - r.height / 2) * .3}px)`; }
  $$(".mag").forEach(b => { if (b !== m) b.style.transform = ""; });
});
if (fine && !reduce) {
  document.body.classList.add("has-cur");
  const cur = $("#cur"), ring = $("#ring"), lab = $("span", ring); let mx = 0, my = 0, rx = 0, ry = 0;
  addEventListener("pointermove", e => { mx = e.clientX; my = e.clientY; cur.style.transform = `translate(${mx}px,${my}px)`;
    const c = e.target.closest && e.target.closest("[data-cursor]"), l = e.target.closest && e.target.closest("a,button,input,textarea,select,.chips span");
    ring.classList.toggle("big", !!c); ring.classList.toggle("link", !c && !!l); if (c) lab.textContent = c.dataset.cursor; });
  (function loop() { rx += (mx - rx) * .18; ry += (my - ry) * .18; ring.style.transform = `translate(${rx}px,${ry}px)`; requestAnimationFrame(loop); })();
}
let rail = null, rdown = false, rsx = 0, rsl = 0;
document.addEventListener("pointerdown", e => { const r = e.target.closest(".rail"); if (!r || e.pointerType !== "mouse") return; rail = r; rdown = true; rsx = e.clientX; rsl = r.scrollLeft; dragMoved = 0; });
addEventListener("pointermove", e => { if (!rdown) return; const d = e.clientX - rsx; if (Math.abs(d) > 5) { dragMoved = 1; rail.classList.add("drag"); } rail.scrollLeft = rsl - d; });
addEventListener("pointerup", () => { if (rdown) { rdown = false; rail.classList.remove("drag"); } });
document.addEventListener("keydown", e => { const r = e.target.closest && e.target.closest(".rail"); if (!r) return; if (e.key === "ArrowRight") r.scrollBy({ left: 380, behavior: "smooth" }); if (e.key === "ArrowLeft") r.scrollBy({ left: -380, behavior: "smooth" }); });

/* ---------- Contact ---------- */
document.addEventListener("click", e => {
  if (!e.target.closest("#btn-vcard")) return;
  const p = C.profile, [first, ...rest] = p.name.split(" ");
  const v = ["BEGIN:VCARD", "VERSION:3.0", `N:${rest.join(" ")};${first};;;`, `FN:${p.name}`, `ORG:${p.org}`, `TITLE:${p.jobTitle}`, ...(p.phones || []).map(x => `TEL;TYPE=CELL:${x.number}`), `EMAIL:${p.email}`, `URL:${p.linkedin}`, "END:VCARD"].join("\r\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([v], { type: "text/vcard" })); a.download = p.name.replace(/\s+/g, "-") + ".vcf";
  document.body.appendChild(a); a.click(); a.remove(); toast("Contact card downloaded");
});
document.addEventListener("submit", async e => {
  const f = e.target.closest("#cform"); if (!f) return; e.preventDefault();
  const st = $("#fstate"), btn = $("button[type=submit]", f), data = new URLSearchParams(new FormData(f));
  btn.disabled = true; st.className = "fstate"; st.textContent = "Sending…";
  try {
    /* In the Windows/Android apps the page is served from the device, so the form must post to the live site's address.
       (That request cannot be read back, so success means "sent"; a network error falls back to email.) */
    const base = (C.settings.siteUrl || "").trim();
    if (NATIVE && !base) throw 0;
    const r = await fetch(NATIVE ? base : "/", { method: "POST", mode: NATIVE ? "no-cors" : "cors", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: data.toString() }); if (!NATIVE && !r.ok) throw 0;
    st.className = "fstate ok"; st.textContent = f.dataset.success; f.reset(); toast("Message sent"); track("contact_submit", String(data.get("topic") || ""));
  } catch (err) {
    st.textContent = "Couldn't send from here. Opening your email app instead.";
    location.href = `mailto:${C.profile.email}?subject=${encodeURIComponent("Portfolio enquiry: " + data.get("topic"))}&body=${encodeURIComponent(data.get("message") + "\n\n" + data.get("name") + " (" + data.get("email") + ")")}`;
  } finally { btn.disabled = false; }
});

/* ---------- Mobile "More" sheet ---------- */
const moreEl = $("#more"), MORE_META = { home: ["home", "Start here"], about: ["user", "Story, roles, principles"], work: ["grid", "Products and platforms"], studies: ["compass", "Deep dives and demos"], services: ["layers", "How I can help"], writing: ["book", "Books and speaking"], insights: ["pen", "Notes and essays"], credentials: ["badge", "Degrees and certifications"], contact: ["mail", "Get in touch"] };
function renderMore() {
  $("#more-grid").innerHTML = visibleRoutes().map(([n, l]) => `<button data-go="${n}" class="${n === curNav ? "on" : ""}"><svg viewBox="0 0 24 24"><use href="#i-${MORE_META[n][0]}"/></svg><span><b>${l}</b><small>${MORE_META[n][1]}</small></span></button>`).join("");
}
$("#dock-more").onclick = () => { lastFocus = document.activeElement; renderMore(); openOverlay(moreEl); };
$("#more-grid").addEventListener("click", e => { const b = e.target.closest("[data-go]"); if (!b) return; closeOverlay(moreEl); navigate(b.dataset.go); });

/* ---------- Command palette ---------- */
const pal = $("#pal"), pq = $("#pal-q"), pl = $("#pal-list"); let items = [], sel = 0, ALL = [];
function buildPalette() {
  const p = C.profile, a = visibleRoutes().map((r, i) => ({ g: "Go to", t: r[1], ic: i + 1, h: "Tab " + (i + 1), run: () => navigate(r[0]) }));
  const sl = R.projSlugs(C);
  C.work.projects.forEach((x, i) => a.push({ g: "Projects", t: x.name, ic: "↗", h: x.tag, run: () => navigate("work/" + sl[i]) }));
  if (C.guide && C.guide.enabled) a.push({ g: "Actions", t: C.guide.button, ic: "✦", h: "", run: () => openGuide() });
  if (C.apps && C.apps.enabled && !NATIVE && !isApp()) { a.push({ g: "Actions", t: "Install the app", ic: "⬇", h: "", run: () => installApp() }); a.push({ g: "Actions", t: C.apps.eyebrow, ic: "▣", h: "Downloads", run: () => navigate("app") }); }
  if (C.kit && C.kit.enabled) a.push({ g: "Actions", t: C.kit.title, ic: "⎙", h: "", run: () => navigate("kit") });
  a.push({ g: "Actions", t: "Copy email address", ic: "✉", h: "", run: () => { (navigator.clipboard ? navigator.clipboard.writeText(p.email) : Promise.reject()).then(() => toast("Email copied"), () => toast(p.email)); } });
  (p.phones || []).slice(0, 1).forEach(ph => a.push({ g: "Actions", t: "Call " + (ph.display || ph.number), ic: "☎", h: "", run: () => location.href = "tel:" + ph.number }));
  if (p.whatsapp) a.push({ g: "Actions", t: "Message on WhatsApp", ic: "✆", h: "", run: () => window.open("https://wa.me/" + p.whatsapp, "_blank", "noopener") });
  if (p.youtube) a.push({ g: "Actions", t: "Watch on YouTube", ic: "▶", h: "", run: () => window.open(p.youtube, "_blank", "noopener") });
  if (p.linkedin) a.push({ g: "Actions", t: "Open LinkedIn", ic: "in", h: "", run: () => window.open(p.linkedin, "_blank", "noopener") });
  if (C.writing.bookstore && C.writing.bookstore.url) a.push({ g: "Actions", t: "Visit the bookstore", ic: "📖", h: "", run: () => window.open(/^https?:/i.test(C.writing.bookstore.url) ? C.writing.bookstore.url : "https://" + C.writing.bookstore.url, "_blank", "noopener") });
  a.push({ g: "Actions", t: "Save contact card (.vcf)", ic: "⇩", h: "", run: () => { const b = $("#btn-vcard"); b ? b.click() : (navigate("contact"), setTimeout(() => $("#btn-vcard") && $("#btn-vcard").click(), 600)); } });
  a.push({ g: "Actions", t: "Change theme", ic: "◐", h: "", run: () => $("#btn-theme").click() });
  ["blue", "violet", "rose", "amber", "green"].forEach(c => a.push({ g: "Accent", t: "Accent: " + c[0].toUpperCase() + c.slice(1), ic: "●", h: "", run: () => setAccent(c) }));
  ALL = a;
}
function renderPal() {
  const q = pq.value.trim().toLowerCase();
  items = ALL.filter(i => !q || (i.t + " " + i.g + " " + i.h).toLowerCase().includes(q)); sel = Math.min(sel, Math.max(0, items.length - 1));
  let g = "", html = ""; items.forEach((it, i) => { if (it.g !== g) { g = it.g; html += `<li class="gh">${g}</li>`; } html += `<li role="option" data-i="${i}" class="${i === sel ? "on" : ""}"><i>${it.ic}</i>${R.esc(it.t)}<small>${R.esc(it.h)}</small></li>`; });
  pl.innerHTML = html || '<li class="gh">No matches</li>'; const on = $(".on", pl); if (on) on.scrollIntoView({ block: "nearest" });
}
function openPal() { lastFocus = document.activeElement; pq.value = ""; sel = 0; renderPal(); openOverlay(pal); pq.focus(); }
function runSel(i) { const it = items[i]; if (!it) return; closeOverlay(pal); setTimeout(it.run, 120); }
pq.addEventListener("input", () => { sel = 0; renderPal(); });
pl.addEventListener("click", e => { const li = e.target.closest("[data-i]"); if (li) runSel(+li.dataset.i); });
pl.addEventListener("pointermove", e => { const li = e.target.closest("[data-i]"); if (li && +li.dataset.i !== sel) { sel = +li.dataset.i; $$("li", pl).forEach(x => x.classList.toggle("on", x === li)); } });
$("#btn-k").onclick = openPal;
addEventListener("keydown", e => {
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); pal.hidden ? openPal() : closeOverlay(pal); return; }
  if (e.key === "Escape") { closeOverlay(pal); closeOverlay(pm); closeOverlay(moreEl); closeOverlay(guideEl); closeOverlay($("#lb")); return; }
  if (!pal.hidden) {
    if (e.key === "ArrowDown") { e.preventDefault(); sel = (sel + 1) % items.length; renderPal(); }
    if (e.key === "ArrowUp") { e.preventDefault(); sel = (sel - 1 + items.length) % items.length; renderPal(); }
    if (e.key === "Enter") { e.preventDefault(); runSel(sel); } return;
  }
  if (typing || e.metaKey || e.ctrlKey || e.altKey || !pm.hidden) return;
  if (e.key === "/") { e.preventDefault(); openPal(); return; }
  { const vr = visibleRoutes(); if (/^[1-9]$/.test(e.key) && vr[+e.key - 1]) navigate(vr[+e.key - 1][0]); }
});

/* ---------- Constellation background ---------- */
(() => {
  const cv = $("#bg"), ctx = cv.getContext("2d"); let w, h, dpr, nodes = [], mouse = { x: -999, y: -999 }, running = false;
  function size() { dpr = Math.min(devicePixelRatio || 1, 2); w = cv.width = innerWidth * dpr; h = cv.height = innerHeight * dpr;
    nodes = Array.from({ length: Math.min(95, Math.round(innerWidth * innerHeight / 17000)) }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - .5) * .25 * dpr, vy: (Math.random() - .5) * .25 * dpr, r: (Math.random() * 1.4 + .8) * dpr })); }
  addEventListener("resize", size); size(); addEventListener("pointermove", e => { mouse.x = e.clientX * dpr; mouse.y = e.clientY * dpr; });
  function frame() {
    ctx.clearRect(0, 0, w, h); const link = 150 * dpr, col = readColors.rgb;
    for (const a of nodes) { a.x += a.vx; a.y += a.vy; if (a.x < 0 || a.x > w) a.vx *= -1; if (a.y < 0 || a.y > h) a.vy *= -1;
      const dx = a.x - mouse.x, dy = a.y - mouse.y, d = Math.hypot(dx, dy); if (d < 160 * dpr) { a.x += dx / d * .6 * dpr; a.y += dy / d * .6 * dpr; }
      ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, 7); ctx.fillStyle = `rgba(${col},.55)`; ctx.fill(); }
    for (let i = 0; i < nodes.length; i++) { for (let j = i + 1; j < nodes.length; j++) { const a = nodes[i], b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < link) { ctx.strokeStyle = `rgba(${col},${(1 - d / link) * .28})`; ctx.lineWidth = dpr * .7; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); } }
      const a = nodes[i], d = Math.hypot(a.x - mouse.x, a.y - mouse.y); if (d < 220 * dpr) { ctx.strokeStyle = `rgba(${col},${(1 - d / (220 * dpr)) * .5})`; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke(); } }
    if (!reduce && !document.hidden) requestAnimationFrame(frame); else running = false;
  }
  function start() { if (!running) { running = true; frame(); } }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && !reduce) start(); });
  window.__bgStart = start;
})();
function readColors() { setTimeout(() => { const c = getComputedStyle(root).getPropertyValue("--acc").trim(), n = parseInt(c.replace("#", ""), 16); readColors.rgb = `${n >> 16},${(n >> 8) & 255},${n & 255}`; if (reduce && window.__bgStart) window.__bgStart(); }, 30); }
readColors.rgb = "10,132,255"; readColors();

/* ---------- Analytics (anonymous, no cookies) ---------- */
const TRK = { q: [], t: null, on: false, sid: "" };
function trackInit() {
  TRK.on = !!(Store.live && C.settings.analytics !== false && !PREVIEW && !Store.hasAdmin() && navigator.doNotTrack !== "1");
  if (TRK.sid) return;
  try { TRK.sid = sessionStorage.getItem("so-sid") || ""; } catch (e) {}
  if (!TRK.sid) { TRK.sid = Math.random().toString(36).slice(2, 11) + Date.now().toString(36).slice(-4); try { sessionStorage.setItem("so-sid", TRK.sid); } catch (e) {} }
}
function track(type, label) {
  if (!TRK.on) return;
  let ref = "";
  try { if (!sessionStorage.getItem("so-ref")) { sessionStorage.setItem("so-ref", "1"); const hn = document.referrer ? new URL(document.referrer).hostname : ""; ref = hn && hn !== location.hostname ? hn.replace(/^www\./, "").slice(0, 80) : ""; } } catch (e) {}
  TRK.q.push({ type: String(type).slice(0, 40), label: String(label || "").slice(0, 120), ref, device: innerWidth < 760 ? "mobile" : "desktop", sid: TRK.sid.slice(0, 24) });
  clearTimeout(TRK.t); TRK.t = setTimeout(flushTrack, 2500);
}
function flushTrack() { if (TRK.q.length) Store.track(TRK.q.splice(0)); }
addEventListener("pagehide", flushTrack);
document.addEventListener("visibilitychange", () => { if (document.hidden) flushTrack(); });

/* ---------- Project page preview, copy link, lightbox, print, outbound ---------- */
document.addEventListener("click", e => {
  const pp = e.target.closest("#pp-prev");
  if (pp) {
    const s = $("#pp-screen"); s.innerHTML = '<div><div class="sp"></div>Loading live preview…</div>';
    const f = document.createElement("iframe"); f.src = pp.dataset.url; f.title = "Live preview"; f.loading = "lazy";
    f.setAttribute("sandbox", "allow-scripts allow-same-origin allow-forms allow-popups");
    f.onload = () => { s.firstElementChild && s.firstElementChild.tagName !== "IFRAME" && s.firstElementChild.remove(); }; s.appendChild(f); pp.style.display = "none"; track("preview_open", pp.dataset.url); return;
  }
  if (e.target.closest("[data-copy]")) { (navigator.clipboard ? navigator.clipboard.writeText(location.href) : Promise.reject()).then(() => toast("Link copied"), () => toast(location.href)); return; }
  const z = e.target.closest("img.zoom"); if (z) { const lb = $("#lb"); $("img", lb).src = z.src; openOverlay(lb); return; }
  if (e.target.closest("[data-print]")) { track("kit_print", ""); window.print(); return; }
  const tr = e.target.closest("[data-track]"); if (tr) track("outbound", tr.dataset.track);
  if (e.target.closest("[data-guide]")) { e.preventDefault(); openGuide(); }
});
$("#lb").addEventListener("click", () => closeOverlay($("#lb")));

/* ---------- Enquiry guide ---------- */
const guideEl = $("#guide"); let G = { step: 0, answers: [] };
function openGuide() { if (!C.guide || !C.guide.enabled) return; G = { step: 0, answers: [] }; renderGuide(); lastFocus = document.activeElement; openOverlay(guideEl); track("guide_start", ""); }
function guideTop() {
  const n = C.services.items.length, score = {};
  G.answers.forEach(o => String((o && o.services) || "").split(",").map(x => parseInt(x, 10)).filter(k => k >= 1 && k <= n).forEach((k, i) => { score[k] = (score[k] || 0) + (i === 0 ? 2 : 1); }));
  const top = Object.keys(score).map(Number).sort((a, b) => score[b] - score[a] || a - b).slice(0, 2);
  return top.length ? top : [1];
}
function renderGuide() {
  const g = C.guide, st = g.steps, n = st.length, body = $("#guide-body"), E = R.esc;
  if (G.step < n) {
    const s = st[G.step];
    body.innerHTML = `<p class="g-step">Step ${G.step + 1} of ${n}</p><div class="g-dots">${st.map((_, i) => `<i class="${i <= G.step ? "on" : ""}"></i>`).join("")}</div>${G.step === 0 && g.intro ? `<p class="g-intro">${E(g.intro)}</p>` : ""}<h2>${E(s.q)}</h2><div class="g-opts">${s.options.map((o, i) => `<button type="button" data-o="${i}">${E(o.label)}</button>`).join("")}</div>${G.step ? '<button type="button" class="g-back" data-back>← Back</button>' : ""}`;
  } else {
    const sv = C.services.items;
    body.innerHTML = `<p class="g-step">Your starting point</p><h2>${E(g.resultTitle)}</h2><div class="g-res">${guideTop().map(k => `<div class="g-card"><b>${E(sv[k - 1].title)}</b><p>${E(sv[k - 1].text)}</p></div>`).join("")}</div><p class="g-note">${E(g.resultNote)}</p><div class="btns"><button type="button" class="btn primary" data-send>${E(g.cta)}</button><button type="button" class="btn ghost" data-restart>Start over</button></div>`;
  }
}
guideEl.addEventListener("click", e => {
  if (e.target.closest("[data-x]")) return closeOverlay(guideEl);
  const o = e.target.closest("[data-o]");
  if (o) { G.answers[G.step] = C.guide.steps[G.step].options[+o.dataset.o]; G.step++; renderGuide(); if (G.step >= C.guide.steps.length) track("guide_done", C.services.items[guideTop()[0] - 1].title); return; }
  if (e.target.closest("[data-back]")) { G.step = Math.max(0, G.step - 1); renderGuide(); return; }
  if (e.target.closest("[data-restart]")) { G = { step: 0, answers: [] }; renderGuide(); return; }
  if (e.target.closest("[data-send]")) {
    const top = guideTop().map(k => C.services.items[k - 1].title), a = G.answers, low = x => x ? x.label.charAt(0).toLowerCase() + x.label.slice(1) : "";
    const topic = [...a].reverse().map(x => x && x.topic).find(Boolean) || "";
    const msg = `Hi Segun,${a[0] ? " I'm reaching out as: " + low(a[0]) + "." : ""}${a[1] ? " Right now the priority is: " + low(a[1]) + "." : ""}${a[2] ? " Timing: " + low(a[2]) + "." : ""}\n\nThe guide suggested: ${top.join(" and ")}.\n\nWhat I'd like to change: `;
    try { sessionStorage.setItem("so-prefill", JSON.stringify({ topic, msg })); } catch (er) {}
    closeOverlay(guideEl); setTimeout(() => { if (parseHash().view === "contact") applyPrefill(); else navigate("contact"); }, 280);
  }
});
function applyPrefill() {
  let p = null; try { p = JSON.parse(sessionStorage.getItem("so-prefill") || "null"); sessionStorage.removeItem("so-prefill"); } catch (e) {}
  if (!p || !$("#f-msg")) return;
  const sel = $("#f-topic"); if (p.topic && sel) { const opt = [...sel.options].find(o => o.value === p.topic); if (opt) sel.value = opt.value; }
  $("#f-msg").value = p.msg; setTimeout(() => { const nm = $("#f-name"); nm && nm.focus({ preventScroll: true }); }, 450);
}

/* ---------- Installable app: install prompt, service worker, update bar, offline notice ---------- */
let deferredInstall = null;
const isApp = () => matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
if (isApp()) root.classList.add("is-app");
addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferredInstall = e; root.classList.add("can-install"); });
addEventListener("appinstalled", () => { deferredInstall = null; toast("App installed"); track("app_installed", ""); });
function installApp() {
  if (deferredInstall) { deferredInstall.prompt(); deferredInstall.userChoice.finally(() => { deferredInstall = null; }); track("install_click", ""); return; }
  if (isApp() || NATIVE) return toast("You're already using the app");
  toast(/iphone|ipad|ipod/i.test(navigator.userAgent) ? "Tap Share, then “Add to Home Screen”" : "Open your browser menu and choose Install app");
}
document.addEventListener("click", e => { if (e.target.closest("[data-install]")) { e.preventDefault(); installApp(); } });
addEventListener("offline", () => toast("You're offline. Showing the saved version."));
addEventListener("online", () => toast("Back online"));
/* The browser version uses a service worker. The Windows/Android apps bundle the files themselves, so they skip it. */
if ("serviceWorker" in navigator && !PREVIEW && !NATIVE && /^https?:$/.test(location.protocol)) {
  const hadController = !!navigator.serviceWorker.controller; let reloading = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (!hadController || reloading) return; reloading = true; location.reload(); });
  addEventListener("load", () => navigator.serviceWorker.register("sw.js").then(reg => {
    const ready = w => { const bar = $("#upd"); bar.hidden = false; $("button", bar).onclick = () => w.postMessage("SKIP_WAITING"); };
    if (reg.waiting && navigator.serviceWorker.controller) ready(reg.waiting);
    reg.addEventListener("updatefound", () => { const w = reg.installing; if (w) w.addEventListener("statechange", () => { if (w.state === "installed" && navigator.serviceWorker.controller) ready(w); }); });
    setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
  }).catch(() => {}));
}

/* ---------- Boot ---------- */
let started = false;
function startSite(withIntro) {
  if (started) return; started = true;
  const L = $("#loader"), done = () => { L.classList.add("done"); go(parseHash(), true); window.__bgStart && window.__bgStart(); setTimeout(syncNav, 100); document.fonts && document.fonts.ready.then(() => { syncNav(); placeAllInds(); }); };
  const seen = store.get("so-seen") === "1" || reduce || PREVIEW || !C.settings.showIntro;
  if (seen || !withIntro) { done(); return; }
  store.set("so-seen", "1");
  const nm = C.profile.name.split(" "); $("#ld1").textContent = nm[0]; $("#ld2").textContent = nm.slice(1).join(" ");
  const bar = $(".ld-bar i", L), n = $(".ld-n", L), t0 = performance.now();
  (function f(t) { const p = Math.min(1, (t - t0) / 1500), e = 1 - Math.pow(1 - p, 2.2); bar.style.width = e * 100 + "%"; n.textContent = Math.round(e * 100); if (p < 1) requestAnimationFrame(f); else done(); })(t0);
}
const CACHE_V = 3;   // bump to discard every visitor's saved copy after a big update
(async function init() {
  /* Failsafe: if anything goes wrong, never leave visitors on the intro screen */
  setTimeout(() => {
    if (started) return;
    try { applyContent(JSON.parse(JSON.stringify(window.SO_DEFAULT))); startSite(false); } catch (e) { $("#loader").classList.add("done"); }
  }, 7000);
  /* Saved copy from the last visit: shown instantly, but only if it is the current format and is merged with the
     latest defaults so an older saved copy can never be missing pieces. */
  let cached = null;
  try { const raw = JSON.parse(store.get("so-cache") || "null"); if (raw && raw.__v === CACHE_V && raw.data) cached = Store.merge(window.SO_DEFAULT, raw.data); } catch (e) {}
  const pub = Store.loadPublished();
  if (cached && !PREVIEW) {
    try { applyContent(cached); startSite(true); } catch (e) { console.warn("Saved copy unusable, loading fresh", e); cached = null; store.set("so-cache", ""); started = false; }
  }
  let res = null; try { res = await pub; } catch (e) { console.error(e); }
  if (!res) { if (!started) $("#loader").classList.add("done"); $("#main").innerHTML = '<p style="padding:140px 24px;text-align:center">Content failed to load. Please refresh.</p>'; return; }
  if (PREVIEW && started) return;
  try {
    if (!started) { applyContent(res.data); startSite(true); }
    else if (JSON.stringify(res.data) !== JSON.stringify(cached)) applyContent(res.data, true);
  } catch (e) { console.error(e); try { applyContent(JSON.parse(JSON.stringify(window.SO_DEFAULT))); startSite(false); } catch (e2) { $("#loader").classList.add("done"); } }
  if (res.source === "live") store.set("so-cache", JSON.stringify({ __v: CACHE_V, data: res.data }));
})();

/* ---------- Live preview from the admin (same origin only) ---------- */
if (PREVIEW) {
  document.documentElement.classList.add("is-preview");
  addEventListener("message", e => {
    if (e.origin !== location.origin || !e.data) return;
    if (e.data.type === "so-draft" && e.data.content) { applyContent(Store.merge(window.SO_DEFAULT, e.data.content), true); startSite(false); }
    if (e.data.type === "so-route" && typeof e.data.route === "string") navigate(e.data.route);
  });
  parent !== window && parent.postMessage({ type: "so-preview-ready" }, location.origin);
}
})();
