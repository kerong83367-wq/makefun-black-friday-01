// A real Black Friday deal finder: search, filter by category / store / minimum
// discount, sort, and a page per deal. Deals live in data.js, so the site needs
// no network to show them; each deal links out to its store.
//
//   #/            the finder, with search and filters
//   #/deal/<id>   one deal, with its verdict and source
//
// window.__shotReady is false while a page renders and true once it is on
// screen, so a screenshot script knows when to capture.

import { CHECKED, deals } from "./data.js";
import { dealPage, list, missing } from "./views.js";

const app = document.getElementById("app");
const categories = [...new Set(deals.map((d) => d.category))].sort();
const stores = [...new Set(deals.map((d) => d.store))].sort();

const filters = { q: "", category: "All", store: "All", minOff: 0, sort: "pct" };

function render() {
  window.__shotReady = false;
  const match = location.hash.match(/^#\/deal\/([^/?]+)/);
  if (match) {
    const found = deals.find((d) => d.id === decodeURIComponent(match[1]));
    document.title = `${found ? found.title : "Not found"} | Black Friday Deal Finder`;
    app.innerHTML = found ? dealPage(found, deals) : missing();
  } else {
    document.title = "Black Friday Deal Finder — real deals, checked Nov 27, 2026";
    app.innerHTML = list(deals, filters, categories, stores, deals);
    const q = app.querySelector("#q");
    const store = app.querySelector("#store");
    const minoff = app.querySelector("#minoff");
    const sort = app.querySelector("#sort");
    const rerender = () => render();
    q.addEventListener("input", () => {
      filters.q = q.value;
      render();
      const next = app.querySelector("#q");
      next.focus();
      next.setSelectionRange(next.value.length, next.value.length);
    });
    store.addEventListener("change", () => { filters.store = store.value; rerender(); });
    minoff.addEventListener("change", () => { filters.minOff = Number(minoff.value); rerender(); });
    sort.addEventListener("change", () => { filters.sort = sort.value; rerender(); });
    app.querySelectorAll(".chip").forEach((chip) => {
      chip.addEventListener("click", () => { filters.category = chip.dataset.cat; rerender(); });
    });
  }
  const foot = document.getElementById("checked-note");
  if (foot) foot.textContent = `All ${deals.length} prices checked ${new Date(CHECKED).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" })} UTC, Nov 27, 2026 (Black Friday). Prices change — confirm at checkout.`;
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener("hashchange", render);
render();
