/* Editorial look for the v4 dashboard (Bekaiym, 2026-11-30).
   Adds a masthead and a "By the numbers" lede on the start page. Every number in the lede is
   computed in the browser from data/foia.json (agency-level rows, latest fiscal year), the same
   file the charts use, so nothing here is typed in by hand. The storyline cards are untouched. */
(function () {
  const fmt = n => n >= 1e9 ? (n / 1e9).toFixed(2) + "B" : n >= 1e6 ? (n / 1e6).toFixed(2) + "M" : Math.round(n).toLocaleString("en-US");
  const pct = (a, b) => (b ? ((a - b) / b) * 100 : 0);
  const sign = x => (x >= 0 ? "+" : "−") + Math.abs(x).toFixed(1) + "%";

  let stats = null;
  fetch("data/foia.json").then(r => r.json()).then(d => {
    const I = d.ids, V = d.values, n = I.FY.length;
    const years = [...new Set(I.FY)].sort((a, b) => a - b);
    const total = (key, fy) => { let s = 0, any = false; const col = V[key]; if (!col) return null;
      for (let i = 0; i < n; i++) if (I.FY[i] === fy && I.level[i] === "agency" && col[i] != null) { s += +col[i]; any = true; }
      return any ? s : null; };
    const K = { rec: "01_Requests__ProcessingStatisticsReceivedQuantity", proc: "01_Requests__ProcessingStatisticsProcessedQuantity",
      back: "26_Backlog__BackloggedRequestQuantity", staff: "22_Personnel__TotalFullTimeStaffQuantity", cost: "23_Costs__TotalCostAmount" };
    const series = {}; Object.entries(K).forEach(([k, key]) => series[k] = years.map(y => total(key, y)));
    const L = years.length - 1;
    stats = { years, series, L, fy: years[L] };
    scan();
  }).catch(() => {});

  function spark(vals, color) {
    const v = vals.map(x => x ?? 0), w = 220, h = 46, max = Math.max(...v), min = Math.min(...v);
    const pts = v.map((x, i) => `${(i / (v.length - 1)) * w},${h - 4 - ((x - min) / (max - min || 1)) * (h - 8)}`).join(" ");
    const [lx, ly] = pts.split(" ").pop().split(",");
    return `<svg class="ed-spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
      <polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2.2"/><circle cx="${lx}" cy="${ly}" r="3.5" fill="${color}"/></svg>`;
  }

  function lede() {
    const { series: s, L, fy, years } = stats;
    const rec = s.rec[L], recP = s.rec[L - 1], proc = s.proc[L], back = s.back[L], backP = s.back[L - 1];
    const staff = s.staff[L], staffP = s.staff[L - 1], cost = s.cost[L], costP = s.cost[L - 1];
    const recordYear = rec === Math.max(...s.rec.map(x => x ?? 0));
    const head = recordYear
      ? `${(rec / 1e6).toFixed(1)} million FOIA requests in FY${fy}, the most since FY${years[0]}`
      : `${(rec / 1e6).toFixed(1)} million FOIA requests in FY${fy}`;
    const cell = (label, value, note, vals, color) => `<div class="ed-stat"><div class="ed-label">${label}</div>
      <div class="ed-num">${value}</div><div class="ed-note">${note}</div>${spark(vals, color)}</div>`;
    return `<section class="ed-lede" aria-label="By the numbers">
      <div class="ed-kicker">By the numbers · FY${fy}, all reporting agencies</div>
      <h2 class="ed-head">${head}.</h2>
      <p class="ed-dek">Received requests grew ${sign(pct(rec, recP))} on FY${fy - 1}; agencies closed the equivalent of ${Math.round((proc / rec) * 100)}% of them.
        Pick a question on the left to see how each agency got there.</p>
      <div class="ed-stats">
        ${cell("Requests received", fmt(rec), `${sign(pct(rec, recP))} vs FY${fy - 1}`, s.rec, "#4582cc")}
        ${cell("Requests processed", fmt(proc), `${Math.round((proc / rec) * 100)}% of received`, s.proc, "#a849b0")}
        ${cell("Backlogged requests", fmt(back), `${sign(pct(back, backP))} vs FY${fy - 1}`, s.back, "#bc5046")}
        ${cell("Full-time FOIA staff", fmt(staff), `${sign(pct(staff, staffP))} vs FY${fy - 1}`, s.staff, "#0d8e50")}
        ${cell("Total FOIA cost", "$" + fmt(cost), `${sign(pct(cost, costP))} vs FY${fy - 1}`, s.cost, "#d4a92c")}
      </div>
      <div class="ed-source">Source: agencies' annual FOIA reports on foia.gov, FY${years[0]}–FY${fy}. Sums of agency-level totals.</div>
    </section>`;
  }

  function scan() {
    if (!stats) return;
    document.querySelectorAll(".stories[data-stories]:not([data-ed])").forEach(es => {
      es.dataset.ed = "1";
      es.insertAdjacentHTML("afterbegin", lede());
      const h = es.querySelector(".stories-head h2"); if (h) h.textContent = "Storylines in the next edition";
    });
  }
  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
})();
