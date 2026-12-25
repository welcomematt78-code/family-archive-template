/* The archive itself: tree, people, stories, timeline and profiles.
   It draws whatever family it is given. No names live in this file.  */

const $ = (selector, root = document) => root.querySelector(selector);
const esc = value => String(value ?? "").replace(/[&<>"']/g, c =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const MONTHS = "January February March April May June July August September October November December".split(" ");
export function niceDate(value) {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(value || "");
  return m ? `${MONTHS[m[2] - 1]} ${+m[3]}, ${m[1]}` : value || "";
}
export const yearOf = value => +(/\d{4}/.exec(value || "")?.[0] || 0);

/* "Ada's great-grandparent" for anyone straight up the tree from the start. */
export function ancestorWord(steps) {
  if (steps === 1) return "parent";
  return "great-".repeat(Math.max(0, steps - 2)) + "grandparent";
}

export function startArchive(family, openMedia) {
  const people = new Map(family.people.map(p => [p.id, p]));
  const lines = new Map((family.lines || []).map(l => [l.id, l]));
  const start = people.get(family.start);
  const parentsOf = p => (p.parents || []).map(id => people.get(id));
  const childrenOf = p => family.people.filter(c => c.parents?.includes(p.id));
  const siblingsOf = p => family.people.filter(s => s !== p && s.parents?.some(id => p.parents?.includes(id)));
  const partnersOf = p => family.people.filter(q => q !== p && (p.partners?.includes(q.id) || q.partners?.includes(p.id)));
  const colour = p => lines.get(p.line)?.color || "#5b6f6c";
  const firstName = p => p.name.split(" ")[0];
  const years = p => {
    const from = p.born?.date, to = p.died?.date;
    if (p.living) return yearOf(from) ? `Born ${yearOf(from)}` : "Living";
    const show = d => /^about/i.test(d || "") ? `about ${yearOf(d)}` : yearOf(d) || "?";
    return from || to ? `${show(from)} – ${show(to)}` : "Dates unknown";
  };

  const steps = new Map([[start.id, 0]]);
  for (const id of steps.keys())
    for (const parent of parentsOf(people.get(id)))
      if (!steps.has(parent.id)) steps.set(parent.id, steps.get(id) + 1);
  const relation = p => steps.get(p.id) ? `${firstName(start)}’s ${ancestorWord(steps.get(p.id))}` : "";

  /* ---- pictures: opened when they are about to scroll into view ---- */
  const picture = (file, alt, className = "") =>
    `<img class="${className}" data-file="${esc(file)}" alt="${esc(alt)}">`;
  const face = p => p.photo
    ? picture(p.photo, "", "face")
    : `<span class="face initials" aria-hidden="true">${esc(p.name.split(" ").map(w => w[0]).slice(0, 2).join(""))}</span>`;
  const fill = img => openMedia(img.dataset.file)
    .then(url => { img.src = url; })
    .catch(() => { img.alt = "This picture couldn’t be opened."; img.classList.add("broken"); });
  const watcher = new IntersectionObserver(entries => {
    for (const { isIntersecting, target } of entries)
      if (isIntersecting) { watcher.unobserve(target); fill(target); }
  }, { rootMargin: "300px" });
  const draw = (element, html) => {
    element.querySelectorAll("img[data-file]").forEach(img => watcher.unobserve(img));
    element.innerHTML = html;
    element.querySelectorAll("img[data-file]").forEach(img => watcher.observe(img));
  };

  const card = p => `<a class="card" href="#person/${esc(p.id)}" style="--line:${esc(colour(p))}">
    ${face(p)}<span><b>${esc(p.name)}</b><small>${esc(years(p))}</small></span></a>`;

  /* ---- views ---- */
  const view = $("#view");

  function tree(rootId) {
    const root = people.get(rootId) || start;
    const branch = p => {
      const parents = parentsOf(p);
      return `<li><div class="node">${card(p)}</div>${parents.length ? `<ul>${parents.map(branch).join("")}</ul>` : ""}</li>`;
    };
    draw(view, `<div class="intro"><h1>${root === start ? esc(family.title) : `${esc(firstName(root))}’s ancestors`}</h1>
      <p>${root === start ? esc(family.intro) : `<a href="#tree">Back to ${esc(firstName(start))}’s tree</a>`}</p>
      <ul class="legend">${[...lines.values()].map(l => `<li style="--line:${esc(l.color)}">${esc(l.name)}</li>`).join("")}</ul></div>
      <div class="tree" tabindex="0" role="region" aria-label="Family tree"><ul>${branch(root)}</ul></div>`);
  }

  function everyone() {
    draw(view, `<div class="intro"><h1>People</h1></div>
      <div class="filters"><label>Search<input id="find" type="search" placeholder="Name, place or work"></label>
      <label>Family line<select id="line"><option value="">All lines</option>${[...lines.values()].map(l =>
        `<option value="${esc(l.id)}">${esc(l.name)}</option>`).join("")}</select></label></div>
      <p id="count" role="status"></p><div id="results" class="grid"></div>`);
    const list = () => {
      const words = $("#find").value.toLowerCase().split(/\s+/).filter(Boolean), line = $("#line").value;
      const found = family.people.filter(p => {
        const all = [p.name, p.bornName, p.work, p.born?.place, p.died?.place].join(" ").toLowerCase();
        return (!line || p.line === line) && words.every(w => all.includes(w));
      }).sort((a, b) => a.name.localeCompare(b.name));
      $("#count").textContent = found.length ? `${found.length} ${found.length === 1 ? "person" : "people"}`
        : "Nobody matches. Try fewer words or another family line.";
      draw($("#results"), found.map(card).join(""));
    };
    $("#find").addEventListener("input", list);
    $("#line").addEventListener("change", list);
    list();
  }

  function stories() {
    draw(view, `<div class="intro"><h1>Stories</h1></div>${(family.stories || []).map(s => `
      <article class="story" id="story-${esc(s.id)}">${s.image ? picture(s.image, "") : ""}<div>
        <small>${esc(niceDate(s.date))}</small><h2>${esc(s.title)}</h2>
        ${(s.text || []).map(t => `<p>${esc(t)}</p>`).join("")}
        <div class="people">${(s.people || []).map(id => card(people.get(id))).join("")}</div></div></article>`).join("")
      || "<p>No stories have been added yet.</p>"}`);
  }

  function timeline() {
    const events = [];
    for (const p of family.people) {
      const link = `<a href="#person/${esc(p.id)}">${esc(p.name)}</a>`;
      const add = (what, word) => what?.date && yearOf(what.date) && events.push({
        date: what.date, line: colour(p), html: `${link} ${word}${what.place ? ` in ${esc(what.place)}` : ""}` });
      add(p.born, "was born");
      add(p.died, "died");
    }
    for (const s of family.stories || [])
      if (yearOf(s.date)) events.push({ date: s.date, line: "#f0b429", html: `<a href="#stories">${esc(s.title)}</a>` });
    const sortable = d => /^\d{4}-/.test(d) ? d : `${yearOf(d)}`;
    events.sort((a, b) => sortable(a.date) < sortable(b.date) ? -1 : 1);
    draw(view, `<div class="intro"><h1>Timeline</h1></div><ol class="timeline">${events.map(e =>
      `<li style="--line:${esc(e.line)}"><time>${/^about/i.test(e.date) ? "about " : ""}${yearOf(e.date)}</time><span>${e.html}</span></li>`).join("")}</ol>`);
  }

  /* ---- profile ---- */
  const profile = $("#profile"), viewer = $("#viewer");
  const STATUS = { "documented": "Documented", "family story": "Family story", "unconfirmed": "Not yet confirmed" };

  /* A film from YouTube. YouTube hears nothing until Play is pressed. */
  const filmCard = f => f ? `<section class="film"><button type="button" class="play" data-film="${esc(f.youtube)}" data-title="${esc(f.title)}">
      <i aria-hidden="true"></i><span>Play the film</span></button>
      <div><h3>${esc(f.title)}</h3><small>${[f.length, f.year].filter(Boolean).map(esc).join(" · ")}</small>
      ${f.note ? `<p>${esc(f.note)}</p>` : ""}<a href="https://www.youtube.com/watch?v=${esc(f.youtube)}" target="_blank" rel="noopener">Watch on YouTube</a></div></section>` : "";

  function openProfile(p) {
    const fact = (name, value) => value ? `<div><dt>${name}</dt><dd>${esc(value)}</dd></div>` : "";
    const event = e => [niceDate(e?.date), e?.place].filter(Boolean).join(", ");
    const kin = (title, list) => list.length ? `<h4>${title}</h4><div class="people">${list.map(card).join("")}</div>` : "";
    const family_ = kin("Parents", parentsOf(p)) + kin("Partner", partnersOf(p)) + kin("Children", childrenOf(p)) + kin("Brothers and sisters", siblingsOf(p));
    draw(profile, `<button type="button" class="close" aria-label="Close profile">×</button>
      <div class="hero" style="--line:${esc(colour(p))}">${face(p)}<div><small>${esc(relation(p) || lines.get(p.line)?.name || "")}</small>
        <h2 id="profile-name">${esc(p.name)}</h2><p>${esc(p.summary || years(p))}</p></div></div>
      <div class="body"><dl>${fact("Born", event(p.born))}${fact("Died", event(p.died))}${fact("Name at birth", p.bornName)}${fact("Work", p.work)}${fact("This entry", STATUS[p.status])}</dl>
      ${filmCard(p.film)}
      <section class="life">${(p.story || []).map(t => `<p>${esc(t)}</p>`).join("") || "<p>Nobody has written this story yet.</p>"}</section>
      ${p.media?.length ? `<section><h3>Photos and papers</h3><div class="media">${p.media.map(m =>
        `<button type="button" data-view="${esc(m.file)}" data-caption="${esc(m.caption)}">${picture(m.file, "")}<span>${esc(m.caption)}</span>${m.date ? `<small>${esc(niceDate(m.date))}</small>` : ""}</button>`).join("")}</div></section>` : ""}
      ${family_ ? `<section><h3>Family</h3>${family_}</section>` : ""}
      ${p.sources?.length ? `<section><h3>Sources</h3><ul>${p.sources.map(s => `<li>${esc(s)}</li>`).join("")}</ul></section>` : ""}
      ${p.parents?.length ? `<a class="branch" href="#tree/${esc(p.id)}">See ${esc(firstName(p))}’s ancestors</a>` : ""}</div>`);
    if (!profile.open) profile.showModal();
    profile.scrollTop = 0;
  }

  let behind = "#tree";
  profile.addEventListener("close", () => {
    draw(profile, "");                                   // also stops a playing film
    if (location.hash.startsWith("#person/")) history.replaceState(null, "", behind);
  });
  profile.addEventListener("click", event => {
    if (event.target === profile || event.target.closest(".close")) return profile.close();
    const play = event.target.closest(".play"), look = event.target.closest("[data-view]");
    if (play) {
      const frame = document.createElement("iframe");
      frame.title = play.dataset.title;
      frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      frame.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(play.dataset.film)}?autoplay=1&rel=0`;
      play.replaceWith(frame);
      frame.focus();
    }
    if (look) {
      draw(viewer, `<button type="button" class="close" aria-label="Close photo">×</button>
        <figure>${picture(look.dataset.view, look.dataset.caption)}<figcaption>${esc(look.dataset.caption)}</figcaption></figure>`);
      viewer.showModal();
    }
  });
  viewer.addEventListener("click", event => { if (!event.target.closest("figcaption")) viewer.close(); });
  viewer.addEventListener("close", () => draw(viewer, ""));

  /* ---- addresses: #tree, #tree/id, #people, #stories, #timeline, #person/id ---- */
  const views = { tree, people: everyone, stories, timeline };
  let shown = "";
  function show(page, id) {
    const hash = `#${page}${id ? `/${id}` : ""}`;
    behind = hash;
    if (shown === hash) return;
    shown = hash;
    views[page](id);
    document.querySelectorAll(".top nav a").forEach(a =>
      a.hash === `#${page}` ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
    scrollTo(0, 0);
  }
  function go() {
    const [name, id] = decodeURIComponent(location.hash.slice(1)).split("/");
    if (name === "person" && people.has(id)) {
      if (!shown) show("tree");
      return openProfile(people.get(id));
    }
    if (profile.open) profile.close();
    show(Object.hasOwn(views, name) ? name : "tree", id);
  }

  document.title = family.title;
  $("#site-title").textContent = family.title;
  $("#foot").textContent = family.updated ? `Updated ${niceDate(family.updated)}` : "";
  $("#lock").addEventListener("click", () => { location.hash = ""; location.reload(); });
  $("#site").hidden = false;
  addEventListener("hashchange", go);
  go();
}
