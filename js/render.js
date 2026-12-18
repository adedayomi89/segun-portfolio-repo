/* Turns the content object into HTML. Pure functions: content in, strings out. */
window.SORender = (() => {
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  /* *word* = accent style, newline = line break */
  const fmt = s => esc(s).replace(/\*([^*\n]+)\*/g, "<em>$1</em>").replace(/\n/g, "<br>");
  const ARROW = '<svg width="18" height="18"><use href="#i-arrow"/></svg>';
  const url = u => { u = String(u || "").trim(); return /^(https?:|mailto:|tel:|#|\/|assets\/|\.\/)/i.test(u) || !u ? esc(u) : "https://" + esc(u); };
  const img = (src, base) => { src = String(src || ""); return /^(https?:|data:|\/)/.test(src) ? src : (base || "") + src; };
  const head = (h, extra) => `<div class="wrap page-head"><p class="eyebrow rv">${esc(h.eyebrow)}</p><h1 class="h1 rv" style="--d:.06s">${fmt(h.title)}</h1>${h.lede ? `<p class="lede rv" style="--d:.12s">${esc(h.lede)}</p>` : ""}</div>`;
  const sechead = h => `<div class="sec-head rv"><p class="eyebrow">${esc(h.eyebrow)}</p><h2 class="h2">${fmt(h.title)}</h2></div>`;

  function mock(kind) {
    if (kind === "ring") return '<i class="h"></i><i class="r"></i><i class="l a"></i><i class="l"></i><i class="l"></i>';
    if (kind === "grid") return '<i class="h"></i><div class="row"><i></i><i></i></div><div class="row"><i></i><i></i></div><i class="l a"></i>';
    return '<i class="h"></i><i class="l a"></i><i class="l"></i><i class="l"></i><i class="l"></i>';
  }
  function card(p, i, base) {
    const first = String(p.desc || "").split(/(?<=\.)\s/)[0];
    const art = p.image ? `<img class="cover" src="${esc(img(p.image, base))}" alt="${esc(p.name)} screenshot" loading="lazy">` : `<div class="mock">${mock(p.kind)}</div>`;
    return `<button class="pc rv" data-pid="${i}" data-cat="${esc(p.cat)}" data-cursor="Open" style="--c1:${esc(p.c1)};--c2:${esc(p.c2)};--d:${(i % 3) * .06}s">
      <div class="art"><span class="num">${String(i + 1).padStart(2, "0")}</span><span class="tag">${esc(p.tag)}</span>${art}</div>
      <div class="body"><h3>${esc(p.name)}</h3><p>${esc(first)}</p></div></button>`;
  }

  function home(c, base) {
    const h = c.home, hero = h.hero;
    const words = hero.words && hero.words.length ? hero.words : [""];
    const headline = fmt(hero.headline).replace("{swap}", `<em class="swap"><span id="swap">${esc(words[0])}</span></em>`);
    const feat = c.work.projects.map((p, i) => [p, i]).filter(x => x[0].featured).slice(0, 8);
    const cap = h.capabilities;
    const deco = d => d === "bars" ? '<div class="mini-bars"><i></i><i></i><i></i><i></i><i></i></div>' : d === "avatars" ? '<div class="avatars"><i></i><i></i><i></i><i></i><b>+</b></div>' : "";
    const mq = h.marquee.map(t => `<span>${esc(t)}</span>`).join("");
    return `
    <div class="hero">
      <p class="eyebrow rv"><span class="live"></span>${esc(hero.eyebrow)}</p>
      <h1 class="display rv" style="--d:.08s">${headline}</h1>
      <p class="lede rv" style="--d:.2s">${esc(hero.lede)}</p>
      <div class="btns rv" style="--d:.3s"><a class="btn primary mag" href="#/work">${esc(hero.cta1)} ${ARROW}</a><a class="btn ghost mag" href="#/contact">${esc(hero.cta2)}</a></div>
      <div class="scrollcue" aria-hidden="true"><i></i></div>
    </div>
    <div class="wrap"><div class="stats">${h.stats.map((s, i) => `<div class="stat rv" style="--d:${i * .06}s"><b data-count="${+s.n || 0}" data-suffix="${esc(s.suffix || "")}">0</b><span>${esc(s.label)}</span></div>`).join("")}</div></div>
    <div class="marquee" aria-hidden="true"><div class="mq">${mq}${mq}</div></div>
    <div class="wrap statement"><p class="eyebrow rv">${esc(h.statement.eyebrow)}</p><p id="say" class="big-say">${esc(h.statement.text)}</p></div>
    <div class="wrap">${sechead({ eyebrow: cap.eyebrow, title: cap.title })}
      <div class="bento">${cap.items.map((t, i) => `<article class="tile t${esc(t.size || 2)} spot rv" style="--d:${(i % 2) * .06}s"><svg class="ti"><use href="#i-${esc(t.icon || "compass")}"/></svg><h3>${esc(t.title)}</h3><p>${esc(t.text)}</p>${deco(t.deco)}</article>`).join("")}</div></div>
    <div class="wrap">${sechead(h.featured)}
      <div class="rail" id="home-rail" tabindex="0" aria-label="Featured projects">${feat.map((x, k) => card(x[0], x[1], base)).join("")}</div>
      <div class="center rv"><a class="btn ghost mag" href="#/work">${esc(h.featured.button)} ${c.work.projects.length} ${ARROW}</a></div></div>
    ${watch(c)}
    ${testimonials(c, base)}
    ${insightsTeaser(c, base)}
    <div class="wrap"><div class="cta-card rv spot"><p class="eyebrow">${esc(h.cta.eyebrow)}</p><h2 class="h2">${fmt(h.cta.title)}</h2><p class="lede">${esc(h.cta.text)}</p><div class="btns" style="justify-content:center"><a class="btn primary mag" href="#/contact">${esc(h.cta.button)} ${ARROW}</a>${c.guide && c.guide.enabled ? `<button class="btn ghost mag" type="button" data-guide>${esc(c.guide.button)}</button>` : ""}</div></div></div>`;
  }

  function about(c, base) {
    const a = c.about, p = a.portrait;
    return `${head(a.head)}
    <div class="wrap about-grid">
      <figure class="portrait rv"><div class="p-frame tilt"><img src="${esc(img(p.image, base))}" alt="${esc(p.alt)}"><i class="p-glow"></i></div>
        <figcaption><b>${esc(p.name)}</b><span>${esc(p.role)}</span></figcaption></figure>
      <div class="about-copy"><p class="lead rv">${esc(a.lead)}</p>${a.paragraphs.map(t => `<p class="rv">${esc(t)}</p>`).join("")}
        <div class="facts rv">${a.facts.map(f => `<div><span>${esc(f.label)}</span><b>${esc(f.value)}</b></div>`).join("")}</div></div>
    </div>
    <div class="wrap">${sechead(a.rolesHead)}<ol class="timeline">${a.roles.map(r => `<li class="rv spot"><span class="dot"></span><h3>${esc(r.name)}</h3><small>${esc(r.role)}</small><p>${esc(r.text)}</p></li>`).join("")}</ol></div>
    <div class="wrap">${sechead(a.principlesHead)}<div class="principles">${a.principles.map((r, i) => `<div class="pr rv spot" style="--d:${(i % 3) * .05}s"><b>${String(i + 1).padStart(2, "0")}</b><h3>${esc(r.title)}</h3><p>${esc(r.text)}</p></div>`).join("")}</div></div>`;
  }

  function work(c, base) {
    return `${head(c.work.head)}<div class="wrap">
      <div class="seg rv" id="filters" role="tablist" aria-label="Filter projects"><i class="ind"></i><button role="tab" class="on" data-f="all">All</button><button role="tab" data-f="learning">Learning products</button><button role="tab" data-f="client">Client work</button><button role="tab" data-f="tools">Everyday tools</button></div>
      <div class="grid" id="work-grid">${c.work.projects.map((p, i) => card(p, i, base)).join("")}</div></div>`;
  }

  function studies(c, base) {
    const s = c.studies;
    const items = s.items.map((st, si) => {
      const header = `<header class="rv"><span class="chip">${esc(st.chip)}</span><h2 class="h2">${fmt(st.title)}</h2><p class="lede">${esc(st.lede)}</p></header>`;
      const cols = `<div class="cols3">${(st.columns || []).map((k, i) => `<div class="col rv spot" style="--d:${i * .06}s"><h4>${esc(k.title)}</h4><p>${esc(k.text)}</p></div>`).join("")}</div>`;
      if (st.kind === "readiness") {
        return `<article class="study readiness" data-si="${si}">${header}
        <div class="lab rv"><div class="radar-wrap"><svg id="radar" viewBox="-170 -170 340 340" role="img" aria-label="Radar chart of readiness dimensions"></svg></div>
        <div class="lab-side"><div class="score"><span>Overall</span><b id="r-total">0</b><small id="r-max">/ 240</small><em id="r-band"></em></div><div id="r-sliders"></div>
        <div class="presets"><button data-p="bal">Balanced</button><button data-p="think">Strong thinker</button><button data-p="calm">Resilient, needs structure</button></div></div></div>
        <div class="read-out rv"><div class="ro spot"><h4>Strengths to build on</h4><p id="r-str"></p></div><div class="ro spot"><h4>Development priorities</h4><p id="r-pri"></p></div></div>
        ${cols}${st.note ? `<p class="note rv">${esc(st.note)}</p>` : ""}</article>`;
      }
      const shots = st.shots || [], f = shots[0] || { image: "", url: "", caption: "" };
      const tabs = shots.length > 1 ? `<div class="seg inner lms-tabs" role="tablist"><i class="ind"></i>${shots.map((x, i) => `<button role="tab" class="${i ? "" : "on"}" data-s="${i}">${esc(x.tab || "Screen " + (i + 1))}</button>`).join("")}</div>` : "";
      const dev = shots.length ? `<div class="device rv">${tabs}<div class="browser tilt"><div class="bar"><i></i><i></i><i></i><span class="lms-url">${esc(f.url)}</span></div><div class="shots"><img class="lms-img" src="${esc(img(f.image, base))}" alt="${esc(f.tab || st.title)}" loading="lazy"></div></div><p class="cap lms-cap">${esc(f.caption)}</p></div>` : "";
      const path = (st.pathway && st.pathway.length) ? `<h3 class="sub rv">${esc(st.pathwayTitle || "")}</h3><div class="path rv">${st.pathway.map(p => `<div><b>${esc(p.label)}</b><span>${esc(p.title)}</span></div>`).join("")}</div>` : "";
      return `<article class="study gallery" data-si="${si}">${header}${dev}${cols}${path}${st.note ? `<p class="note rv">${esc(st.note)}</p>` : ""}</article>`;
    }).join("");
    return `${head(s.head)}<div class="wrap">${items}</div>`;
  }

  function services(c) {
    const s = c.services;
    return `${head(s.head)}
    <div class="wrap"><div class="svc-grid">${s.items.map((x, i) => `<article class="svc rv spot" style="--d:${(i % 2) * .06}s"><span class="n">${String(i + 1).padStart(2, "0")}</span><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p><ul>${(x.tags || []).map(t => `<li>${esc(t)}</li>`).join("")}</ul></article>`).join("")}</div></div>
    <div class="wrap">${sechead(s.topicsHead)}<div class="chips rv">${s.topics.map(t => `<span>${esc(t)}</span>`).join("")}</div></div>
    <div class="wrap">${sechead(s.processHead)}<div class="steps">${s.steps.map((x, i) => `<div class="step rv spot" style="--d:${i * .06}s"><b>${i + 1}</b><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p></div>`).join("")}</div></div>
    <div class="wrap"><div class="cta-card rv spot"><h2 class="h2">${fmt(s.cta.title)}</h2><a class="btn primary mag" href="#/contact">${esc(s.cta.button)} ${ARROW}</a></div></div>`;
  }

  function writing(c, base) {
    const w = c.writing, bs = w.bookstore || {};
    const books = w.books.map((b, i) => {
      const parts = String(b.title).split(" "), last = parts.pop();
      const inner = b.image ? `<img src="${esc(img(b.image, base))}" alt="${esc(b.title)}" loading="lazy">` : `<small>${esc(c.profile.name)}</small><h3>${esc(parts.join(" "))} <em>${esc(last)}</em></h3><span class="au">${String(i + 1).padStart(2, "0")}</span>`;
      const st = `--c1:${esc(b.c1)};--c2:${esc(b.c2)};--d:${(i % 5) * .05}s`;
      return b.url
        ? `<button class="book rv ${b.image ? "has-img" : ""}" data-bid="${i}" data-cursor="Preview" style="${st}" aria-label="${esc(b.title)}">${inner}</button>`
        : `<div class="book rv ${b.image ? "has-img" : ""}" style="${st}" role="img" aria-label="${esc(b.title)}">${inner}</div>`;
    }).join("");
    const store = bs.url ? `<div class="store rv spot"><div><h3>${esc(bs.title)}</h3><p>${esc(bs.text)}</p></div><div class="btns"><a class="btn primary mag" href="${url(bs.url)}" target="_blank" rel="noopener">${esc(bs.label)} ${ARROW}</a><button class="btn ghost" data-store="1">Preview</button></div></div>` : "";
    return `${head(w.head)}<div class="wrap"><div class="shelf">${books}</div></div>
    ${store ? `<div class="wrap">${store}</div>` : ""}
    <div class="wrap"><div class="two">${w.panels.map((p, i) => `<div class="panel rv spot" style="--d:${i * .06}s"><p class="eyebrow">${esc(p.eyebrow)}</p><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p></div>`).join("")}</div></div>`;
  }

  function credentials(c) {
    const k = c.credentials;
    return `${head(k.head)}
    <div class="wrap"><div class="edu">${k.education.map((e, i) => `<div class="ed rv spot" style="--d:${(i % 3) * .05}s"><span>${esc(e.type)}</span><h3>${esc(e.title)}</h3><small>${esc(e.place)}</small></div>`).join("")}</div></div>
    <div class="wrap">${sechead(k.certsHead)}<div class="chips rv">${k.certs.map(t => `<span>${esc(t)}</span>`).join("")}</div></div>
    <div class="wrap"><div class="two">
      <div class="panel rv spot"><p class="eyebrow">${esc(k.memberships.title)}</p><ul class="ticks">${k.memberships.items.map(t => `<li>${esc(t)}</li>`).join("")}</ul></div>
      <div class="panel rv spot" style="--d:.06s"><p class="eyebrow">${esc(k.curricula.title)}</p><ul class="ticks">${k.curricula.items.map(t => `<li>${esc(t)}</li>`).join("")}</ul></div></div></div>`;
  }

  function contact(c) {
    const p = c.profile, k = c.contact;
    const bookingCard = c2 => {
      const b = (c2.contact && c2.contact.booking) || {}, wa = c2.profile.whatsapp;
      const href = b.url ? (/^https?:/i.test(b.url) ? b.url : "https://" + b.url) : (wa ? "https://wa.me/" + wa + "?text=" + encodeURIComponent("Hello Segun, I'd like to book a conversation.") : "");
      const g = c2.guide && c2.guide.enabled ? `<button class="dc guide-card rv spot" type="button" data-guide><svg width="24" height="24"><use href="#i-compass"/></svg><div><span>${esc(c2.guide.button)}</span><b>${esc((c2.contact && c2.contact.guideNote) || "Find your starting point")}</b></div></button>` : "";
      const bk = href ? `<a class="dc rv spot" href="${esc(href)}" target="_blank" rel="noopener" data-track="book_call"><svg width="24" height="24"><use href="#i-arrow"/></svg><div><span>${esc(b.title || "Book a call")}</span><b>${esc(b.url ? (b.label || "Book a call") : "Book on WhatsApp")}</b></div></a>` : "";
      return g + bk;
    };
    const dc = (ic, label, val, href, ext) => `<a class="dc rv spot" href="${href}" ${ext ? 'target="_blank" rel="noopener"' : ""}><svg width="24" height="24"><use href="#i-${ic}"/></svg><div><span>${esc(label)}</span><b>${esc(val)}</b></div></a>`;
    const li = String(p.linkedin || "").replace(/^https?:\/\/(www\.)?linkedin\.com/, "");
    return `${head(k.head)}
    <div class="wrap contact-grid">
      <form class="form rv spot" name="contact" method="POST" action="/?thanks=1" data-netlify="true" netlify-honeypot="bot-field" id="cform" data-success="${esc(k.success)}">
        <input type="hidden" name="form-name" value="contact"><p class="hp"><label>Don't fill this out: <input name="bot-field"></label></p>
        <div class="f"><input id="f-name" name="name" required placeholder=" " autocomplete="name"><label for="f-name">Your name</label></div>
        <div class="f"><input id="f-email" name="email" type="email" required placeholder=" " autocomplete="email"><label for="f-email">Email</label></div>
        <div class="f"><select id="f-topic" name="topic">${k.topics.map(t => `<option>${esc(t)}</option>`).join("")}</select><label for="f-topic" class="up">I'm interested in</label></div>
        <div class="f"><textarea id="f-msg" name="message" rows="5" required placeholder=" "></textarea><label for="f-msg">What are you trying to change?</label></div>
        <button class="btn primary mag" type="submit"><span>Send message</span>${ARROW}</button><p class="fstate" id="fstate" role="status"></p>
      </form>
      <div class="direct">
        ${p.email ? dc("mail", "Email", p.email, "mailto:" + esc(p.email)) : ""}
        ${(p.phones || []).map(ph => dc("phone", ph.label || "Phone", ph.display || ph.number, "tel:" + esc(ph.number))).join("")}
        ${p.whatsapp ? dc("arrow", "WhatsApp", "Message directly", "https://wa.me/" + esc(p.whatsapp), 1) : ""}
        ${p.linkedin ? dc("in", "LinkedIn", li || p.linkedin, esc(p.linkedin), 1) : ""}
        ${p.youtube ? dc("play", "YouTube", (c.watch && c.watch.channelName) || "Watch my channel", esc(p.youtube), 1) : ""}
        ${bookingCard(c)}
        <button class="btn ghost mag rv" id="btn-vcard" type="button">Save to contacts (.vcf)</button>
      </div>
    </div>`;
  }

  function footer(c) {
    return `© <span id="yr">${new Date().getFullYear()}</span> ${esc(c.profile.name)} · ${esc(c.settings.footerText)}`;
  }


  /* ===== slugs, markdown, dates ===== */
  const slugify = s => String(s || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "item";
  function uniq(list, name, slug) { const seen = {}; return list.map(x => { let s = slugify(slug(x) || name(x)); if (seen[s]) s += "-" + (++seen[s]); else seen[s] = 1; return s; }); }
  const projSlugs = c => uniq(c.work.projects, p => p.name, p => p.slug);
  const allArticles = c => (c.insights && c.insights.items) || [];
  const artSlugs = c => uniq(allArticles(c), a => a.title, a => a.slug);
  const pubArticles = c => { const sl = artSlugs(c); return allArticles(c).map((a, i) => ({ a, i, slug: sl[i] })).filter(x => x.a.published !== false && x.a.title).sort((x, y) => String(y.a.date || "").localeCompare(String(x.a.date || ""))); };
  const fdate = d => { const t = new Date(d); return d && !isNaN(t) ? t.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : ""; };
  const mins = t => Math.max(1, Math.round(String(t || "").trim().split(/\s+/).length / 200));
  const initials = n => String(n || "?").split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0].toUpperCase()).join("");

  function md(src, base) {
    const abs = u => (/^(https?:|\/|data:)/i.test(u) ? u : (base || "") + u);
    const inline = t => esc(t)
      .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (m, a, u) => /^(https?:|\/|assets\/|data:image\/)/i.test(u) ? `<img src="${abs(u)}" alt="${a}" loading="lazy">` : "")
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, a, u) => /^(https?:|mailto:|tel:|#|\/)/i.test(u) ? `<a href="${u}" target="_blank" rel="noopener">${a}</a>` : a)
      .replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>").replace(/(^|[\s(])\*([^*\n]+)\*/g, "$1<em>$2</em>").replace(/`([^`\n]+)`/g, "<code>$1</code>");
    const out = []; let para = [], list = null;
    const flushP = () => { if (!para.length) return; const p = inline(para.join(" ")); out.push(/^<img [^>]+>$/.test(p) ? `<figure>${p}</figure>` : `<p>${p}</p>`); para = []; };
    const flushL = () => { if (list) { out.push(`<${list.t}>${list.items.map(i => `<li>${inline(i)}</li>`).join("")}</${list.t}>`); list = null; } };
    String(src || "").replace(/\r/g, "").split("\n").forEach(line => {
      let m;
      if (!line.trim()) { flushP(); flushL(); }
      else if ((m = line.match(/^(#{2,3})\s+(.*)/))) { flushP(); flushL(); out.push(`<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`); }
      else if ((m = line.match(/^>\s?(.*)/))) { flushP(); flushL(); out.push(`<blockquote>${inline(m[1])}</blockquote>`); }
      else if (/^-{3,}\s*$/.test(line)) { flushP(); flushL(); out.push("<hr>"); }
      else if ((m = line.match(/^\s*[-*]\s+(.*)/))) { flushP(); if (!list || list.t !== "ul") { flushL(); list = { t: "ul", items: [] }; } list.items.push(m[1]); }
      else if ((m = line.match(/^\s*\d+[.)]\s+(.*)/))) { flushP(); if (!list || list.t !== "ol") { flushL(); list = { t: "ol", items: [] }; } list.items.push(m[1]); }
      else { flushL(); para.push(line.trim()); }
    });
    flushP(); flushL(); return out.join("\n");
  }
  const notFound = (t, href, label) => `<div class="wrap page-head"><h1 class="h1">${esc(t)}</h1><p class="lede"><a class="btn ghost" href="${href}">${esc(label)}</a></p></div>`;

  /* ===== project page ===== */
  function project(c, sub, base) {
    const slugs = projSlugs(c), i = slugs.indexOf(sub), n = c.work.projects.length, p = c.work.projects[i];
    if (!p) return notFound("That project isn't here", "#/work", "Back to all work");
    const prev = (i - 1 + n) % n, next = (i + 1) % n, cats = { learning: "Learning product", client: "Client work", tools: "Everyday tool" };
    const href = String(p.url || ""), full = /^https?:/i.test(href) ? href : "https://" + href;
    const paras = String(p.story || "").split(/\n\s*\n/).filter(x => x.trim()).map(x => `<p>${esc(x.trim())}</p>`).join("");
    const gal = (p.gallery || []).filter(g => g && g.image);
    const meta = [["Type", p.tag], ["Role", p.role], ["Year", p.year], ["Group", cats[p.cat] || ""]].filter(x => x[1]);
    const pc = k => { const q = c.work.projects[k]; return `<a class="pn-card spot rv" href="#/work/${slugs[k]}" style="--c1:${esc(q.c1)};--c2:${esc(q.c2)}"><small>${k === prev ? "Previous" : "Next"}</small><b>${esc(q.name)}</b><span>${esc(q.tag)}</span></a>`; };
    return `<div class="wrap page-head proj-head" style="--c1:${esc(p.c1)};--c2:${esc(p.c2)}">
      <a class="back rv" href="#/work">← All work</a>
      <span class="chip rv">${esc(p.tag)}</span>
      <h1 class="h1 rv" style="--d:.06s">${esc(p.name)}</h1>
      <p class="lede rv" style="--d:.12s">${esc(p.desc)}</p>
      <div class="btns rv" style="--d:.18s"><a class="btn primary mag" href="${esc(full)}" target="_blank" rel="noopener" data-track="${esc(p.name)}">Open live ${ARROW}</a><button class="btn ghost" id="pp-prev" data-url="${esc(full)}">Preview here</button><button class="btn ghost" data-copy>Copy link</button></div>
    </div>
    ${p.image ? `<div class="wrap"><div class="browser rv"><div class="bar"><i></i><i></i><i></i><span>${esc(full.replace(/^https?:\/\//, ""))}</span></div><div class="shots"><img class="zoom" src="${esc(img(p.image, base))}" alt="${esc(p.name)} screenshot" loading="lazy"></div></div></div>` : ""}
    <div class="wrap proj-grid">
      <div class="proj-visual rv" style="--c1:${esc(p.c1)};--c2:${esc(p.c2)}"><div class="phone"><div class="notch"></div><div class="screen" id="pp-screen"><div><div class="big-i">▶</div>Tap “Preview here” to run it inside this phone.</div></div></div></div>
      <div class="proj-info">
        ${paras ? `<div class="story rv">${paras}</div>` : ""}
        ${(p.feats || []).length ? `<h3 class="sub rv">Highlights</h3><ul class="ticks rv">${p.feats.map(f => `<li>${esc(f)}</li>`).join("")}</ul>` : ""}
        ${meta.length ? `<div class="facts rv">${meta.map(m => `<div><span>${esc(m[0])}</span><b>${esc(m[1])}</b></div>`).join("")}</div>` : ""}
      </div>
    </div>
    ${gal.length ? `<div class="wrap"><h3 class="sub rv">Screens</h3><div class="gal">${gal.map(g => `<figure class="rv"><img class="zoom" src="${esc(img(g.image, base))}" alt="${esc(g.caption || p.name)}" loading="lazy">${g.caption ? `<figcaption>${esc(g.caption)}</figcaption>` : ""}</figure>`).join("")}</div></div>` : ""}
    ${n > 1 ? `<div class="wrap"><div class="pn">${pc(prev)}${pc(next)}</div></div>` : ""}`;
  }

  /* ===== insights ===== */
  function artCard(x, base) {
    const a = x.a, m = [a.tag, fdate(a.date)].filter(Boolean).join(" · ");
    return `<a class="ac rv spot" href="#/insights/${x.slug}">${a.cover ? `<div class="ac-img"><img src="${esc(img(a.cover, base))}" alt="" loading="lazy"></div>` : `<div class="ac-img ph"></div>`}<div class="ac-b"><span class="ac-meta">${esc(m)}</span><h3>${esc(a.title)}</h3><p>${esc(a.excerpt || "")}</p><span class="ac-more">${mins(a.body)} min read →</span></div></a>`;
  }
  function insights(c, base) { const l = pubArticles(c); return `${head(c.insights.head)}<div class="wrap"><div class="ac-grid">${l.map(x => artCard(x, base)).join("")}</div></div>`; }
  function article(c, sub, base) {
    const l = pubArticles(c), k = l.findIndex(x => x.slug === sub), x = l[k];
    if (!x) return notFound("That article isn't here", "#/insights", "Back to insights");
    const a = x.a, url = encodeURIComponent(location.href), ttl = encodeURIComponent(a.title), p = c.about.portrait;
    const nb = (y, lab) => y ? `<a class="pn-card spot rv" href="#/insights/${y.slug}"><small>${lab}</small><b>${esc(y.a.title)}</b><span>${mins(y.a.body)} min read</span></a>` : "";
    return `<article class="wrap art">
      <a class="back rv" href="#/insights">← All insights</a>
      <p class="ac-meta rv">${esc([a.tag, fdate(a.date), mins(a.body) + " min read"].filter(Boolean).join(" · "))}</p>
      <h1 class="h1 rv" style="--d:.06s">${esc(a.title)}</h1>
      ${a.excerpt ? `<p class="lede rv" style="--d:.1s">${esc(a.excerpt)}</p>` : ""}
      ${a.cover ? `<figure class="art-cover rv"><img class="zoom" src="${esc(img(a.cover, base))}" alt=""></figure>` : ""}
      <div class="art-body rv">${md(a.body, base)}</div>
      <div class="share rv"><span>Share</span><button class="btn ghost sm" data-copy>Copy link</button><a class="btn ghost sm" target="_blank" rel="noopener" href="https://wa.me/?text=${ttl}%20${url}">WhatsApp</a><a class="btn ghost sm" target="_blank" rel="noopener" href="https://www.linkedin.com/sharing/share-offsite/?url=${url}">LinkedIn</a></div>
      <div class="author rv spot"><img src="${esc(img(p.image, base))}" alt=""><div><b>${esc(c.profile.name)}</b><span>${esc(p.role)}</span><a class="btn primary sm mag" href="#/contact">Work with me</a></div></div>
      <div class="pn">${nb(l[k + 1], "Older")}${nb(l[k - 1], "Newer")}</div>
    </article>`;
  }


  /* ===== YouTube "Watch" section ===== */
  function ytEmbed(w) {
    const v = String(w.video || "").trim(), u = String(w.url || "");
    let id = (v.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/) || (/^[\w-]{11}$/.test(v) ? [0, v] : []))[1];
    if (id) return `https://www.youtube-nocookie.com/embed/${id}?rel=0`;
    const ch = (u.match(/channel\/(UC[\w-]{20,})/) || [])[1];
    return ch ? `https://www.youtube-nocookie.com/embed/videoseries?list=UU${ch.slice(2)}&rel=0` : "";
  }
  function watch(c) {
    const w = c.watch; if (!w || !w.enabled || !w.url) return "";
    const src = ytEmbed(w), href = /^https?:/i.test(w.url) ? w.url : "https://" + w.url;
    return `<div class="wrap">${sechead({ eyebrow: w.eyebrow, title: w.title })}
      <div class="watch">
        ${src ? `<div class="yt rv"><iframe src="${esc(src)}" title="${esc(w.channelName)} on YouTube" loading="lazy" allow="accelerometer; encrypted-media; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>` : ""}
        <div class="watch-card rv spot" style="--d:.08s"><span class="yt-badge"><svg width="18" height="18" viewBox="0 0 24 24"><path d="M9 7.5v9l7.5-4.5L9 7.5Z" fill="currentColor"/></svg>YouTube</span><h3>${esc(w.channelName)}</h3><p>${esc(w.text)}</p><a class="btn primary mag" href="${esc(href)}" target="_blank" rel="noopener" data-track="youtube">${esc(w.button)} ${ARROW}</a></div>
      </div></div>`;
  }


  /* ===== Get the app page ===== */
  function appPage(c) {
    const a = c.apps; if (!a || !a.enabled) return notFound("This page isn't available", "#/home", "Back home");
    const dl = (ic, label, url, kind) => url
      ? `<a class="app-card spot rv" href="${esc(url)}" target="_blank" rel="noopener" data-track="download_${kind}"><svg><use href="#i-${ic}"/></svg><h3>${esc(label)}</h3><span class="btn primary">Download</span></a>`
      : `<div class="app-card soon rv"><svg><use href="#i-${ic}"/></svg><h3>${esc(label)}</h3><span class="chip">Coming soon</span></div>`;
    return `${head({ eyebrow: a.eyebrow, title: a.title, lede: a.lede })}
    <div class="wrap"><div class="app-grid">
      <div class="app-card spot rv"><svg><use href="#i-layers"/></svg><h3>Install from your browser</h3><button class="btn primary mag" type="button" data-install>${esc(a.installLabel)}</button><small>${esc(a.iosNote)}</small></div>
      ${dl("phone", a.androidLabel, a.androidUrl, "android")}
      ${dl("grid", a.windowsLabel, a.windowsUrl, "windows")}
    </div>
    <ul class="ticks app-ticks rv"><li>Works offline after the first visit</li><li>Always the latest content</li><li>Opens in its own window with no browser bars</li><li>Light, fast and private</li></ul>
    <p class="note rv">${esc(a.note)}</p></div>`;
  }

  /* ===== testimonials & home insights teaser ===== */
  function testimonials(c, base) {
    const t = c.testimonials; if (!t || !(t.items || []).length) return "";
    return `<div class="wrap">${sechead(t.head)}<div class="rail tq-rail" tabindex="0" aria-label="Testimonials">${t.items.map((q, i) => `<figure class="tq spot rv" style="--d:${(i % 3) * .06}s"><blockquote>“${esc(q.quote)}”</blockquote><figcaption>${q.photo ? `<img src="${esc(img(q.photo, base))}" alt="">` : `<span class="av">${esc(initials(q.name))}</span>`}<div><b>${esc(q.name)}</b><small>${esc([q.role, q.org].filter(Boolean).join(" · "))}</small></div></figcaption></figure>`).join("")}</div></div>`;
  }
  function insightsTeaser(c, base) {
    const l = pubArticles(c).slice(0, 3); if (!l.length) return "";
    return `<div class="wrap">${sechead(c.insights.teaser)}<div class="ac-grid">${l.map(x => artCard(x, base)).join("")}</div><div class="center rv"><a class="btn ghost mag" href="#/insights">${esc(c.insights.teaser.button)} ${ARROW}</a></div></div>`;
  }

  /* ===== media kit (print-friendly one-pager) ===== */
  function kit(c, sub, base) {
    const k = c.kit, p = c.profile, a = c.about, site = /^https?:/.test(location.origin) ? location.origin : "";
    const featured = c.work.projects.filter(x => x.featured).slice(0, 6), pr = projSlugs(c);
    const list = (c.work.projects.filter(x => x.featured).length ? featured : c.work.projects.slice(0, 6));
    return `<div class="wrap kit-wrap"><div class="kit-bar"><a class="back" href="#/contact">← Back</a><div class="btns"><button class="btn primary mag" data-print>Download as PDF</button></div></div>
    <p class="kit-help">Choose “Save as PDF” in the print window.</p>
    <article class="kit-paper">
      <header><img src="${esc(img(a.portrait.image, base))}" alt=""><div><p class="k-eyebrow">${esc(k.title)}</p><h1>${esc(p.name)}</h1><p class="k-role">${esc(p.jobTitle)}</p></div></header>
      <p class="k-bio">${esc(k.shortBio)}</p>
      <div class="k-stats">${c.home.stats.map(s => `<div><b>${esc(s.n)}${esc(s.suffix || "")}</b><span>${esc(s.label)}</span></div>`).join("")}</div>
      <div class="k-cols">
        <section><h2>Speaks and trains on</h2><ul>${(k.topics || []).map(t => `<li>${esc(t)}</li>`).join("")}</ul><h2>Credentials</h2><ul>${c.credentials.education.map(e => `<li>${esc(e.type)}, ${esc(e.title)}<small>${esc(e.place)}</small></li>`).join("")}</ul></section>
        <section><h2>Services</h2><ul>${c.services.items.map(s => `<li>${esc(s.title)}</li>`).join("")}</ul><h2>Selected work</h2><ul>${list.map(x => `<li>${esc(x.name)}<small>${esc(String(x.url).replace(/^https?:\/\//, ""))}</small></li>`).join("")}</ul></section>
      </div>
      <footer><div><b>Contact</b>${esc(p.email)}<br>${(p.phones || []).map(x => esc(x.display || x.number)).join(" · ")}</div><div>${esc(String(p.linkedin || "").replace(/^https?:\/\/(www\.)?/, ""))}${site ? "<br>" + esc(site.replace(/^https?:\/\//, "")) : ""}</div></footer>
    </article></div>`;
  }

  const footerLinks = c => [
    c.kit && c.kit.enabled ? `<a href="#/kit">${esc(c.kit.title)}</a>` : "",
    c.guide && c.guide.enabled ? `<button type="button" data-guide>${esc(c.guide.button)}</button>` : "",
    c.apps && c.apps.enabled ? `<a class="foot-app" href="#/app">${esc(c.apps.eyebrow)}</a>` : "",
    c.settings.analytics !== false ? `<span class="priv">Anonymous visit stats · no cookies</span>` : ""
  ].filter(Boolean).join("");

  return { esc, fmt, img, card, md, slugify, projSlugs, artSlugs, pubArticles, views: { home, about, work, studies, services, writing, insights, credentials, contact }, dyn: { project, article, kit, app: appPage }, footer, footerLinks };
})();
