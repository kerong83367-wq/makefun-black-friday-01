// HTML for the deal finder. Every value is escaped before it goes into the page.
// The "really a deal?" verdict is computed from the discount alone, so it can
// never be gamed by editing a label: >=50% REAL DEAL, 40-49% STRONG, 25-39%
// GOOD, under 25% MODEST. A deal also shows its dollar saving and its source.

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const usd = (n) => `$${Number(n).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
export const percentOff = (d) => Math.round((1 - d.price / d.was) * 100);
export const saved = (d) => d.was - d.price;
export const day = (iso) => new Date(iso).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }) + " UTC";

export function verdict(d) {
  const p = percentOff(d);
  if (p >= 50) return { label: "REAL DEAL", cls: "v-real", why: `${p}% off — at least half price. This is the kind of cut Black Friday is for.` };
  if (p >= 40) return { label: "STRONG DEAL", cls: "v-strong", why: `${p}% off — a deep cut, well above a routine sale.` };
  if (p >= 25) return { label: "GOOD DEAL", cls: "v-good", why: `${p}% off — a solid saving, worth it if you already wanted it.` };
  return { label: "MODEST", cls: "v-modest", why: `Only ${p}% off — a small cut. Buy it for the product, not the discount.` };
}

export function card(d) {
  const v = verdict(d);
  return `<article class="card">
  <div class="card-top"><span class="badge ${v.cls}">${v.label}</span><span class="pct">−${percentOff(d)}%</span></div>
  <h3><a href="#/deal/${encodeURIComponent(d.id)}">${escape(d.title)}</a></h3>
  <p class="meta">${escape(d.store)} · ${escape(d.category)}</p>
  <p class="price">${usd(d.price)} <s>${usd(d.was)}</s></p>
  <p class="save">You save ${usd(saved(d))}</p>
  <p class="note">${escape(d.note)}</p>
  <p class="links"><a class="store-btn" href="${escape(d.url)}" target="_blank" rel="noopener">View at ${escape(d.store)} ↗</a>
  <a class="detail-link" href="#/deal/${encodeURIComponent(d.id)}">Details</a></p>
</article>`;
}

export function applyFilters(deals, f) {
  const q = f.q.trim().toLowerCase();
  let out = deals.filter((d) => {
    if (q && !`${d.title} ${d.store} ${d.category}`.toLowerCase().includes(q)) return false;
    if (f.category !== "All" && d.category !== f.category) return false;
    if (f.store !== "All" && d.store !== f.store) return false;
    if (percentOff(d) < f.minOff) return false;
    return true;
  });
  const by = {
    pct: (a, b) => percentOff(b) - percentOff(a),
    saved: (a, b) => saved(b) - saved(a),
    price: (a, b) => a.price - b.price,
    az: (a, b) => a.title.localeCompare(b.title),
  }[f.sort] || ((a, b) => percentOff(b) - percentOff(a));
  return [...out].sort(by);
}

export function list(deals, f, categories, stores, total) {
  const shown = applyFilters(deals, f);
  const avg = total.length ? Math.round(total.reduce((s, d) => s + percentOff(d), 0) / total.length) : 0;
  const biggest = total.length ? Math.max(...total.map(saved)) : 0;
  const chips = ["All", ...categories].map(
    (c) => `<button type="button" class="chip${f.category === c ? " on" : ""}" data-cat="${escape(c)}">${escape(c)}</button>`,
  ).join("");
  const storeOpts = ["All", ...stores].map((s) => `<option${f.store === s ? " selected" : ""}>${escape(s)}</option>`).join("");
  return `<section class="hero">
  <p class="kicker">BLACK FRIDAY · NOV 27, 2026 · PRICES CHECKED TODAY</p>
  <h1>Real Black Friday deals, checked — not just “on sale”.</h1>
  <p class="lede">Every deal below was read from a published Black Friday roundup or retailer
  listing on Black Friday itself, with its store link, sale price, usual price and check
  time. The badge on each card is earned from the discount alone: half price or better
  is a <strong>Real Deal</strong>. Prices move fast today — confirm at checkout.</p>
  <div class="stats">
    <div><strong>${total.length}</strong><span>verified deals</span></div>
    <div><strong>${avg}%</strong><span>average discount</span></div>
    <div><strong>${usd(biggest)}</strong><span>biggest single saving</span></div>
    <div><strong>${stores.length}</strong><span>stores</span></div>
  </div>
</section>
<section class="controls" aria-label="Find a deal">
  <label class="search">Search <input id="q" type="search" placeholder="Try “AirPods”, “TV”, “LEGO”…" value="${escape(f.q)}"></label>
  <label>Store <select id="store">${storeOpts}</select></label>
  <label>Min. discount <select id="minoff">
    <option value="0"${f.minOff === 0 ? " selected" : ""}>Any discount</option>
    <option value="25"${f.minOff === 25 ? " selected" : ""}>25% off or more</option>
    <option value="40"${f.minOff === 40 ? " selected" : ""}>40% off or more</option>
    <option value="50"${f.minOff === 50 ? " selected" : ""}>50% off or more</option>
  </select></label>
  <label>Sort <select id="sort">
    <option value="pct"${f.sort === "pct" ? " selected" : ""}>Biggest % off</option>
    <option value="saved"${f.sort === "saved" ? " selected" : ""}>Biggest $ saving</option>
    <option value="price"${f.sort === "price" ? " selected" : ""}>Lowest price</option>
    <option value="az"${f.sort === "az" ? " selected" : ""}>A to Z</option>
  </select></label>
</section>
<div class="chips" role="group" aria-label="Category">${chips}</div>
<p class="count" aria-live="polite">Showing <strong>${shown.length}</strong> of ${total.length} deals.</p>
${shown.length === 0 ? '<p class="empty">No deal matches that search. Try a shorter word, or clear a filter.</p>' : `<div class="grid">${shown.map(card).join("")}</div>`}
<section class="how">
  <h2>How to tell if a deal is really a deal</h2>
  <ol>
    <li><strong>Half price or better (50%+)</strong> — a Real Deal. Only buy it if you would want it at full price too.</li>
    <li><strong>40–49% off</strong> — a strong cut, well above a routine sale.</li>
    <li><strong>25–39% off</strong> — a good saving, but check the price history before you rush.</li>
    <li><strong>Under 25%</strong> — modest. The product may still be worth it, but the discount is not the reason.</li>
  </ol>
  <p>Watch out for inflated “was” prices: a deal is only real if the usual price is what the
  item actually sold for. Every price here was checked on Nov 27, 2026 and is sourced on the
  deal’s own page. Prices can change or sell out during Black Friday — the store page is the
  final word.</p>
</section>`;
}

export function dealPage(d, deals) {
  const v = verdict(d);
  const same = deals.filter((x) => x.category === d.category && x.id !== d.id).slice(0, 3);
  return `<p class="back"><a href="#/">&larr; All deals</a></p>
<h1>${escape(d.title)}</h1>
<p class="meta big">${escape(d.store)} · ${escape(d.category)}</p>
<div class="detail">
  <div class="detail-price">
    <p class="price big">${usd(d.price)} <s>${usd(d.was)}</s></p>
    <p><span class="badge ${v.cls}">${v.label} · −${percentOff(d)}%</span></p>
    <p class="save">You save ${usd(saved(d))} off the usual price.</p>
    <p><a class="store-btn big-btn" href="${escape(d.url)}" target="_blank" rel="noopener">View it at ${escape(d.store)} ↗</a></p>
  </div>
  <dl>
    <dt>Is it really a deal?</dt><dd>${v.why}</dd>
    <dt>Why this one</dt><dd>${escape(d.note)}</dd>
    <dt>Price checked</dt><dd>${day(d.checked)}</dd>
    <dt>Read in</dt><dd>${escape(d.source)}</dd>
    <dt>Store link</dt><dd><a href="${escape(d.url)}" target="_blank" rel="noopener">${escape(d.store)} search for this product</a></dd>
  </dl>
</div>
${same.length ? `<h2>More ${escape(d.category)}</h2><div class="grid">${same.map(card).join("")}</div>` : ""}`;
}

export function missing() {
  return `<h1>Not found</h1><p>There is no deal at this address. <a href="#/">See all deals</a>.</p>`;
}
