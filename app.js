/* ============================================================
   Year in Mahi 2026 — Interactive Stories Engine
   ============================================================ */
(function () {
  const DATA = window.YIA_DATA;
  const SLIDES = DATA.slides;
  const total = SLIDES.length;

  const shell = document.getElementById("yiaShell");
  const story = document.getElementById("yiaStory");
  const slidesContainer = document.getElementById("slidesContainer");
  const progressBars = document.getElementById("progressBars");
  const slideCounter = document.getElementById("slideCounter");
  const prevBtn = document.getElementById("prevBtn");
  const nextBtn = document.getElementById("nextBtn");
  const tapPrev = document.getElementById("tapPrev");
  const tapNext = document.getElementById("tapNext");
  const themeToggle = document.getElementById("themeToggle");
  const playToggle = document.getElementById("playToggle");
  const soundToggle = document.getElementById("soundToggle");
  const exploreBtn = document.getElementById("exploreBtn");
  const brandHomeBtn = document.getElementById("brandHomeBtn");

  const exploreModal = document.getElementById("exploreModal");
  const exploreClose = document.getElementById("exploreClose");
  const exploreFilters = document.getElementById("exploreFilters");
  const exploreGrid = document.getElementById("exploreGrid");

  const lightboxModal = document.getElementById("lightboxModal");
  const lightboxClose = document.getElementById("lightboxClose");
  const lightboxContent = document.getElementById("lightboxContent");

  let activeIndex = 0;
  let paused = false;
  let holdPaused = false;
  let elapsed = 0;
  let lastTick = performance.now();
  let rafId = null;
  let terminalSceneIdx = 0;
  let activeCraftId = DATA.craftPillars[0].id;
  let strategyConverged = false;
  let soundEnabled = false;
  let audioCtx = null;

  /* ============================================================
     Web Audio Subtle Sound Engine
     ============================================================ */
  function playTone(freq, duration = 0.09, gainAmt = 0.04, type = "sine") {
    if (!soundEnabled) return;
    try {
      if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (audioCtx.state === "suspended") audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(gainAmt, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch (_) {
      /* ignore audio restrictions */
    }
  }

  /* ============================================================
     Render Progress Bars
     ============================================================ */
  function buildProgressBars() {
    progressBars.innerHTML = SLIDES.map(
      (s, i) =>
        `<button class="yia-bar" type="button" role="tab" aria-label="Go to slide ${i + 1}: ${s.id}" data-idx="${i}"></button>`
    ).join("");
    progressBars.querySelectorAll(".yia-bar").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        goTo(Number(btn.dataset.idx));
      });
    });
  }

  /* ============================================================
     Render All 9 Slides
     ============================================================ */
  function renderSlides() {
    const maxPct = Math.max(...DATA.languages.map((l) => l.pct));

    const slideHTML = [
      /* 1. INTRO */
      `<article class="yia-slide s-intro" data-slide="0" id="slide-intro">
        <div class="intro-medallion r1">
          <div class="intro-orbit" aria-hidden="true"></div>
          <svg class="intro-monogram" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3.5 19L8.2 5l3.8 7.5L15.8 5l4.7 14" fill="none" stroke="#2767c8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </div>
        <h1 class="yia-year r2" aria-label="2026">
          <span>2</span><span>0</span><span>2</span><span>6</span>
        </h1>
        <p class="intro-sub r3">A year of systems, made legible.</p>
        <p class="intro-meta r4">
          Mahi Nigam · B.Tech CSE, Galgotias University<br/>
          Applied ML, distributed backends &amp; strategic systems
        </p>
        <button class="yia-btn-primary intro-cta r5" type="button" data-action="next">
          <span>Lift off</span>
          <span aria-hidden="true">↑</span>
        </button>
      </article>`,

      /* 2. SHIPPING & LANGUAGES */
      `<article class="yia-slide" data-slide="1" id="slide-shipping">
        <p class="yia-kicker r1">SHIPPING &amp; STACK · 2026</p>
        <h2 class="yia-big r2">44</h2>
        <p class="yia-body r2" style="margin-top: calc(1.2 * var(--u)); font-weight: 600;">
          public repositories across TypeScript, Python &amp; systems tooling.
        </p>

        <div class="chip-row r3">
          <div class="metric-chip">
            <span class="k">LeetCode</span>
            <span class="v">2069</span>
          </div>
          <div class="metric-chip">
            <span class="k">Paper ID</span>
            <span class="v">#1265</span>
          </div>
          <div class="metric-chip">
            <span class="k">Solved</span>
            <span class="v">300+</span>
          </div>
        </div>

        <div class="chart-card r4 interactive">
          <div class="chart-head">
            <span>GitHub Language Mix</span>
            <span class="chart-tooltip" id="langTooltip">TS · 55.5%</span>
          </div>
          <div class="bar-chart" id="langChart">
            ${DATA.languages
              .map((l, i) => {
                const h = Math.max(8, Math.round((l.pct / maxPct) * 100));
                return `<button class="bar-col ${l.peak ? "peak selected" : ""}" type="button" data-idx="${i}" style="--h: ${h}%;" aria-label="${l.name}: ${l.pct}%">
                  <span class="bar-val">${l.pct}%</span>
                  <span class="bar-track"><span class="bar-fill"></span></span>
                  <span class="bar-label">${l.key}</span>
                </button>`;
              })
              .join("")}
          </div>
        </div>

        <div class="pill-grid r5">
          ${DATA.surfaces
            .map((s) =>
              s.isNew
                ? `<span class="surface-pill">${s.label} <span class="badge-new">${s.value}</span></span>`
                : `<span class="surface-pill">${s.label} <strong>${s.value}</strong></span>`
            )
            .join("")}
        </div>
      </article>`,

      /* 3. TIMELINE */
      `<article class="yia-slide" data-slide="2" id="slide-timeline">
        <p class="yia-kicker r1">KEY MILESTONES</p>
        <h2 class="yia-h1 r2">From research<br/>to production</h2>
        <div class="tl-panel r3">
          <div class="tl-spine" aria-hidden="true"></div>
          ${DATA.milestones
            .map(
              (m) => `<div class="tl-row ${m.latest ? "latest" : ""}">
                <div class="tl-dot" aria-hidden="true"></div>
                <div>
                  <div class="tl-date">
                    <span>${m.date}</span>
                    ${m.latest ? `<span class="tl-badge">LATEST</span>` : ""}
                  </div>
                  <p class="tl-title">${m.title}</p>
                  <p class="tl-sub">${m.sub}</p>
                </div>
              </div>`
            )
            .join("")}
        </div>
      </article>`,

      /* 4. FLAGSHIPS */
      `<article class="yia-slide" data-slide="3" id="slide-flagships">
        <p class="yia-kicker r1">LANDMARK BUILDS</p>
        <h2 class="yia-h1 r2">5 flagship<br/>systems</h2>
        <div class="flagship-list r3">
          ${DATA.flagships
            .map(
              (f) => `<button class="flag-row ${f.highlight ? "highlight" : ""}" type="button" data-open-id="${f.highlightId}">
                <span class="flag-num">${f.num}</span>
                <span>
                  <span class="flag-title" style="display:block">${f.title}</span>
                  <span class="flag-desc" style="display:block">${f.desc}</span>
                </span>
                <span class="flag-stat">${f.stat}</span>
              </button>`
            )
            .join("")}
        </div>
        <p class="yia-body r4" style="font-size: calc(3.1 * var(--u)); opacity: 0.68;">
          Tap any system row to inspect full architecture &amp; benchmarks.
        </p>
      </article>`,

      /* 5. TERMINAL SCENES */
      `<article class="yia-slide" data-slide="4" id="slide-terminal">
        <p class="yia-kicker r1">THEMES &amp; DAEMONS</p>
        <h2 class="yia-h1 r2">Even the CLI<br/>had lore</h2>
        <div class="term-window r3 interactive" id="termWindow" data-scene="0">
          <div class="term-bar">
            <div class="term-dots" aria-hidden="true"><span></span><span></span><span></span></div>
            <span class="term-title" id="termTitle">${DATA.terminalScenes[0].title}</span>
            <span style="width:24px"></span>
          </div>
          <canvas class="term-canvas" id="termCanvas" width="320" height="120" title="Click to cycle scene"></canvas>
          <div class="term-body" id="termBody">${DATA.terminalScenes[0].body}</div>
        </div>
        <div class="scene-meta r4">
          <span class="scene-pill" id="termTag">${DATA.terminalScenes[0].tag}</span>
          <button class="yia-btn-secondary" id="nextSceneBtn" type="button" style="height: calc(8.6 * var(--u)); padding: 0 calc(3.8 * var(--u)); font-size: calc(2.85 * var(--u));">
            Next scene ↻
          </button>
        </div>
      </article>`,

      /* 6. STRATEGY ORBIT */
      `<article class="yia-slide" data-slide="5" id="slide-strategy">
        <p class="yia-kicker r1">APPLIED GAME THEORY</p>
        <h2 class="yia-h2 r2">From one-shot<br/>to repeated games</h2>
        <div class="orbit-stage r3 interactive" id="orbitStage">
          <div class="orbit-ring orbit-ring-1" aria-hidden="true"></div>
          <div class="orbit-ring orbit-ring-2" aria-hidden="true"></div>
          <span class="orbit-node n1">NASH</span>
          <span class="orbit-node n2">PARETO</span>
          <span class="orbit-node n3">SPNE</span>
          <span class="orbit-node n4">TFT</span>
          <button class="orbit-core" id="simTriggerBtn" type="button">@mahi</button>
        </div>
        <div class="sim-readout r4">
          <div>
            <div class="sim-label" id="simLabel">One-shot horizon · T = 1</div>
            <div class="sim-state" id="simState">Nash Stable ≠ Optimal</div>
          </div>
          <div class="sim-payoff" id="simPayoff">(1, 1)</div>
        </div>
        <div class="cta-row r5 yia-cta-row" style="margin-top: calc(3.4 * var(--u));">
          <button class="yia-btn-primary" id="simToggleBtn" type="button" style="background:#f7ce5b; color:#0f173a;">
            Iterate horizon →
          </button>
          <a class="yia-btn-secondary" href="https://docs.google.com/document/d/1oJlAewulyUkZepPSwP2tYrbRsZ0Q_mKb7IttkvPqgCo/edit" target="_blank" rel="noopener noreferrer">
            22/47 lessons
          </a>
        </div>
      </article>`,

      /* 7. CRAFT PILLARS */
      `<article class="yia-slide" data-slide="6" id="slide-craft">
        <p class="yia-kicker r1">FIVE CORE PILLARS</p>
        <h2 class="yia-h2 r2">Models, theory<br/>&amp; production</h2>
        <div class="wave-bars r3" aria-hidden="true">
          ${Array.from({ length: 18 }, () => `<span></span>`).join("")}
        </div>
        <div class="craft-card r4 interactive">
          <div class="craft-cmd">
            <span id="craftLabel">${DATA.craftPillars[0].label}</span>
            <span class="craft-metric" id="craftMetric">${DATA.craftPillars[0].metric}</span>
          </div>
          <p class="craft-quote" id="craftQuote">${DATA.craftPillars[0].quote}</p>
          <p class="craft-detail" id="craftDetail">${DATA.craftPillars[0].detail}</p>
        </div>
        <div class="craft-pills r5" id="craftPills">
          ${DATA.craftPillars
            .map(
              (p, i) =>
                `<button class="craft-pill ${i === 0 ? "active" : ""}" type="button" data-craft-id="${p.id}">${p.label}</button>`
            )
            .join("")}
        </div>
      </article>`,

      /* 8. GALLERY WALL */
      `<article class="yia-slide s-gallery" data-slide="7" id="slide-gallery">
        <div class="gallery-wall-wrap">
          <div class="gallery-wall" id="galleryWall"></div>
        </div>
        <div class="gallery-scrim" aria-hidden="true"></div>
        <div class="gallery-copy">
          <p class="yia-kicker r1">VISUAL HIGHLIGHT REEL</p>
          <h2 class="yia-h1 r2">A year of<br/>builds</h2>
          <p class="yia-body r3">
            Tap any frame to inspect, or browse all ${DATA.highlights.length} projects, papers, and milestones.
          </p>
          <div class="yia-cta-row r4" style="margin-top: calc(3.8 * var(--u));">
            <button class="yia-btn-primary" id="galleryExploreBtn" type="button" style="background:#fff; color:#0b0f1c;">
              Explore all highlights →
            </button>
          </div>
        </div>
      </article>`,

      /* 9. SUMMARY */
      `<article class="yia-slide s-summary" data-slide="8" id="slide-summary">
        <div class="summary-card r1">
          <div class="summary-head">
            <span>YEAR IN REVIEW · 2026</span>
            <span>JAN – DEC 2026</span>
          </div>
          <h2 class="summary-title">2026 in Mahi</h2>
          <div class="bento-grid">
            ${DATA.summaryStats
              .map(
                (st) => `<div class="bento-cell">
                  <div class="bento-val">${st.val}</div>
                  <div class="bento-lbl">${st.lbl}</div>
                </div>`
              )
              .join("")}
          </div>
          <div class="summary-foot">
            <div>
              <span>Top language</span>
              <strong>TypeScript (55.5%)</strong>
            </div>
            <div>
              <span>Latest paper</span>
              <strong>IEEE ICCSAI #1265</strong>
            </div>
          </div>
        </div>
        <div class="yia-cta-row summary-actions r2" style="margin-top: calc(4.2 * var(--u));">
          <button class="yia-btn-primary" id="summaryExploreBtn" type="button">
            Explore highlights
          </button>
          <button class="yia-btn-secondary" id="replayBtn" type="button">
            Replay ↺
          </button>
        </div>
      </article>`
    ];

    slidesContainer.innerHTML = slideHTML.join("");
    buildGalleryWall();
    wireSlideInteractions();
    drawTerminalCanvas(terminalSceneIdx);
  }

  /* ============================================================
     Gallery Wall Builder (3 scrolling tilted columns)
     ============================================================ */
  function buildGalleryWall() {
    const wall = document.getElementById("galleryWall");
    if (!wall) return;
    const cols = [[], [], []];
    DATA.highlights.forEach((h, i) => cols[i % 3].push(h));
    wall.innerHTML = cols
      .map((items, ci) => {
        const doubled = items.concat(items.slice(0, 2));
        return `<div class="gallery-col ${ci === 1 ? "rev" : ""}">
          ${doubled
            .map(
              (item) => `<button class="gal-tile" type="button" data-open-id="${item.id}" style="background:${item.gradient};">
                <span class="gal-cat">${item.category}</span>
                <span class="gal-title">${item.title}</span>
                <span class="gal-metric">${item.metric}</span>
              </button>`
            )
            .join("")}
        </div>`;
      })
      .join("");
  }

  /* ============================================================
     Terminal Pixel-Art Canvas Banner
     ============================================================ */
  function drawTerminalCanvas(idx) {
    const canvas = document.getElementById("termCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const scene = DATA.terminalScenes[idx];
    const [bg, c1, c2, c3] = scene.palette;
    const w = canvas.width;
    const h = canvas.height;

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle pixel grid
    ctx.fillStyle = "rgba(255,255,255,0.04)";
    for (let x = 0; x < w; x += 8) {
      for (let y = 0; y < h; y += 8) {
        if ((x + y) % 16 === 0) ctx.fillRect(x, y, 2, 2);
      }
    }

    if (scene.pattern === "cosmic") {
      // Kirby crackle pixel clusters
      const dots = [
        [40, 32, 6, c1], [52, 26, 4, c1], [62, 40, 3, c2],
        [248, 38, 7, c2], [262, 28, 4, c3], [276, 48, 3, c1],
        [152, 22, 4, c3], [168, 86, 5, c1], [96, 80, 4, c3]
      ];
      dots.forEach(([x, y, s, col]) => {
        ctx.fillStyle = col;
        ctx.fillRect(x, y, s, s);
      });
      // Center emblem
      ctx.fillStyle = c1;
      ctx.fillRect(112, 46, 96, 4);
      ctx.fillStyle = c2;
      ctx.fillRect(112, 54, 96, 4);
      ctx.fillStyle = c3;
      ctx.fillRect(112, 62, 96, 4);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 18px monospace";
      ctx.textAlign = "center";
      ctx.fillText("DEEP SPACE v1.1", w / 2, 88);
    } else if (scene.pattern === "matrix") {
      // Payoff matrix pixel blocks
      const cells = [
        [88, 22, 66, 32, "rgba(52,211,153,0.28)", "(3, 3)"],
        [166, 22, 66, 32, "rgba(255,255,255,0.08)", "(0, 5)"],
        [88, 62, 66, 32, "rgba(255,255,255,0.08)", "(5, 0)"],
        [166, 62, 66, 32, "rgba(251,188,4,0.34)", "(1, 1)"]
      ];
      ctx.font = "bold 14px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      cells.forEach(([x, y, cw, ch, fill, label]) => {
        ctx.fillStyle = fill;
        ctx.fillRect(x, y, cw, ch);
        ctx.strokeStyle = c1;
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, cw, ch);
        ctx.fillStyle = "#fff";
        ctx.fillText(label, x + cw / 2, y + ch / 2);
      });
      ctx.fillStyle = c1;
      ctx.font = "bold 11px monospace";
      ctx.fillText("C", 121, 13);
      ctx.fillText("D", 199, 13);
      ctx.fillText("NASH != PARETO", w / 2, 108);
    } else {
      // Streaming bar wave
      const heights = [18, 30, 44, 28, 56, 68, 42, 62, 50, 74, 46, 58, 36, 48, 26];
      heights.forEach((bh, i) => {
        ctx.fillStyle = i % 3 === 0 ? c3 : i % 2 === 0 ? c2 : c1;
        ctx.fillRect(28 + i * 18, 92 - bh, 12, bh);
      });
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "bold 12px monospace";
      ctx.textAlign = "center";
      ctx.fillText("AVRO STREAM · 2,500 TX/SEC", w / 2, 108);
    }
  }

  /* ============================================================
     Wire Interactive Controls inside Slides
     ============================================================ */
  function wireSlideInteractions() {
    // Intro next button
    slidesContainer.querySelectorAll('[data-action="next"]').forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        next();
      });
    });

    // Language chart bars
    const langTooltip = document.getElementById("langTooltip");
    slidesContainer.querySelectorAll("#langChart .bar-col").forEach((col) => {
      const updateBar = () => {
        const idx = Number(col.dataset.idx);
        const l = DATA.languages[idx];
        slidesContainer.querySelectorAll("#langChart .bar-col").forEach((c) => c.classList.remove("selected"));
        col.classList.add("selected");
        if (langTooltip) langTooltip.textContent = l.note;
        playTone(340 + idx * 55, 0.06, 0.03);
      };
      col.addEventListener("click", (e) => {
        e.stopPropagation();
        updateBar();
      });
      col.addEventListener("mouseenter", updateBar);
    });

    // Terminal scene cycler
    const cycleScene = (e) => {
      if (e) e.stopPropagation();
      terminalSceneIdx = (terminalSceneIdx + 1) % DATA.terminalScenes.length;
      const sc = DATA.terminalScenes[terminalSceneIdx];
      document.getElementById("termWindow").dataset.scene = String(terminalSceneIdx);
      document.getElementById("termTitle").textContent = sc.title;
      document.getElementById("termBody").innerHTML = sc.body;
      document.getElementById("termTag").textContent = sc.tag;
      drawTerminalCanvas(terminalSceneIdx);
      playTone(420 + terminalSceneIdx * 90, 0.08, 0.035, "triangle");
    };
    document.getElementById("nextSceneBtn")?.addEventListener("click", cycleScene);
    document.getElementById("termCanvas")?.addEventListener("click", cycleScene);

    // Strategy orbit simulation toggle
    const toggleStrategy = (e) => {
      if (e) e.stopPropagation();
      strategyConverged = !strategyConverged;
      const stage = document.getElementById("orbitStage");
      const label = document.getElementById("simLabel");
      const state = document.getElementById("simState");
      const payoff = document.getElementById("simPayoff");
      const btn = document.getElementById("simToggleBtn");
      stage.classList.toggle("converged", strategyConverged);
      if (strategyConverged) {
        label.textContent = "Repeated horizon · δ = 0.95 (TFT)";
        state.textContent = "Pareto Optimal Cooperation";
        state.classList.add("optimal");
        payoff.textContent = "(3, 3)";
        btn.textContent = "Reset one-shot ↺";
        playTone(587.33, 0.14, 0.045);
      } else {
        label.textContent = "One-shot horizon · T = 1";
        state.textContent = "Nash Stable ≠ Optimal";
        state.classList.remove("optimal");
        payoff.textContent = "(1, 1)";
        btn.textContent = "Iterate horizon →";
        playTone(293.66, 0.12, 0.04);
      }
    };
    document.getElementById("simToggleBtn")?.addEventListener("click", toggleStrategy);
    document.getElementById("simTriggerBtn")?.addEventListener("click", toggleStrategy);

    // Craft pillar pills
    slidesContainer.querySelectorAll("#craftPills .craft-pill").forEach((pill) => {
      pill.addEventListener("click", (e) => {
        e.stopPropagation();
        activeCraftId = pill.dataset.craftId;
        const p = DATA.craftPillars.find((x) => x.id === activeCraftId);
        if (!p) return;
        slidesContainer.querySelectorAll("#craftPills .craft-pill").forEach((x) =>
          x.classList.toggle("active", x.dataset.craftId === activeCraftId)
        );
        document.getElementById("craftLabel").textContent = p.label;
        document.getElementById("craftMetric").textContent = p.metric;
        document.getElementById("craftQuote").textContent = p.quote;
        document.getElementById("craftDetail").textContent = p.detail;
        playTone(520, 0.07, 0.03);
      });
    });

    // Open Lightbox from Flagships or Gallery
    slidesContainer.querySelectorAll("[data-open-id]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        openLightbox(btn.dataset.openId);
      });
    });

    // Explore & Replay CTAs
    document.getElementById("galleryExploreBtn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      openExplore();
    });
    document.getElementById("summaryExploreBtn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      openExplore();
    });
    document.getElementById("replayBtn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      goTo(0);
    });
  }

  /* ============================================================
     Slide Navigation & Auto-Advance Loop
     ============================================================ */
  function applySlideTheme(idx) {
    const s = SLIDES[idx];
    const root = document.documentElement;
    root.style.setProperty("--yia-c1", s.c1);
    root.style.setProperty("--yia-c2", s.c2);
    root.style.setProperty("--yia-c3", s.c3);
    root.style.setProperty("--yia-ink", s.ink);
    root.style.setProperty("--yia-accent", s.accent);
    shell.dataset.slide = String(idx);
  }

  function updateUI() {
    slidesContainer.querySelectorAll(".yia-slide").forEach((el, i) => {
      el.classList.toggle("active", i === activeIndex);
    });
    progressBars.querySelectorAll(".yia-bar").forEach((bar, i) => {
      bar.classList.toggle("done", i < activeIndex);
      if (i !== activeIndex) bar.style.setProperty("--p", i < activeIndex ? "1" : "0");
    });
    slideCounter.textContent = `${String(activeIndex + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
    prevBtn.disabled = activeIndex === 0;
    nextBtn.disabled = activeIndex === total - 1;
    applySlideTheme(activeIndex);

    if (activeIndex === total - 1) {
      burstConfetti();
    }

    const hash = `#${SLIDES[activeIndex].id}`;
    if (window.location.hash !== hash) {
      history.replaceState(null, "", hash);
    }
  }

  function goTo(idx) {
    const clamped = Math.max(0, Math.min(total - 1, idx));
    if (clamped !== activeIndex) {
      playTone(clamped > activeIndex ? 440 : 330, 0.06, 0.025);
    }
    activeIndex = clamped;
    elapsed = 0;
    lastTick = performance.now();
    updateUI();
  }

  function next() {
    if (activeIndex < total - 1) goTo(activeIndex + 1);
  }

  function prev() {
    if (activeIndex > 0) goTo(activeIndex - 1);
  }

  function tick(now) {
    const dt = now - lastTick;
    lastTick = now;

    const modalOpen = !exploreModal.hidden || !lightboxModal.hidden;
    if (!paused && !holdPaused && !modalOpen) {
      elapsed += dt;
      const dur = SLIDES[activeIndex].duration;
      const p = Math.min(1, elapsed / dur);
      const activeBar = progressBars.children[activeIndex];
      if (activeBar) activeBar.style.setProperty("--p", String(p));

      if (elapsed >= dur) {
        if (activeIndex < total - 1) {
          goTo(activeIndex + 1);
        } else {
          paused = true;
          playToggle.setAttribute("aria-pressed", "true");
        }
      }
    }
    rafId = requestAnimationFrame(tick);
  }

  /* ============================================================
     Explore Modal & Lightbox
     ============================================================ */
  function buildExplore(filter = "All") {
    const cats = ["All", ...new Set(DATA.highlights.map((h) => h.category))];
    exploreFilters.innerHTML = cats
      .map(
        (c) =>
          `<button class="filter-chip ${c === filter ? "active" : ""}" type="button" data-cat="${c}">${c}</button>`
      )
      .join("");
    exploreFilters.querySelectorAll(".filter-chip").forEach((chip) => {
      chip.addEventListener("click", () => buildExplore(chip.dataset.cat));
    });

    const items = filter === "All" ? DATA.highlights : DATA.highlights.filter((h) => h.category === filter);
    exploreGrid.innerHTML = items
      .map(
        (item) => `<button class="exp-card" type="button" data-open-id="${item.id}">
          <div class="exp-thumb" style="background:${item.gradient};">
            <span class="exp-thumb-tag">${item.category}</span>
            <span class="exp-thumb-metric">${item.metric}</span>
          </div>
          <div class="exp-body">
            <div class="exp-meta">${item.date} · ${item.category}</div>
            <h3 class="exp-title">${item.title}</h3>
            <p class="exp-desc">${item.desc}</p>
          </div>
        </button>`
      )
      .join("");

    exploreGrid.querySelectorAll("[data-open-id]").forEach((card) => {
      card.addEventListener("click", () => openLightbox(card.dataset.openId));
    });
  }

  function openExplore() {
    buildExplore("All");
    exploreModal.hidden = false;
    holdPaused = true;
  }

  function closeExplore() {
    exploreModal.hidden = true;
    holdPaused = false;
  }

  function openLightbox(id) {
    const item = DATA.highlights.find((h) => h.id === id);
    if (!item) return;
    lightboxContent.innerHTML = `
      <div class="lb-hero" style="background:${item.gradient};">
        <div class="lb-kicker">${item.date} · ${item.category}</div>
        <h3 class="lb-title" id="lightboxTitle">${item.title}</h3>
        <span class="lb-metric">${item.metric}</span>
      </div>
      <div class="lb-body">
        <p class="lb-desc">${item.desc}</p>
        <div class="lb-stack">
          ${item.stack.map((s) => `<span>${s}</span>`).join("")}
        </div>
        <a class="lb-link" href="${item.url}" target="_blank" rel="noopener noreferrer">
          Open link <span aria-hidden="true">→</span>
        </a>
      </div>
    `;
    lightboxModal.hidden = false;
    holdPaused = true;
  }

  function closeLightbox() {
    lightboxModal.hidden = true;
    if (exploreModal.hidden) holdPaused = false;
  }

  /* ============================================================
     Ambient Particles & Confetti Canvases
     ============================================================ */
  function initParticles() {
    const canvas = document.getElementById("particlesCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const dots = Array.from({ length: 28 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.9 + Math.random() * 1.9,
      vx: (Math.random() - 0.5) * 0.00022,
      vy: -0.00018 - Math.random() * 0.00028,
      a: 0.14 + Math.random() * 0.25
    }));

    function draw() {
      const rect = story.getBoundingClientRect();
      if (canvas.width !== Math.round(rect.width) || canvas.height !== Math.round(rect.height)) {
        canvas.width = Math.max(1, Math.round(rect.width));
        canvas.height = Math.max(1, Math.round(rect.height));
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const isDark = SLIDES[activeIndex].ink === "#ffffff";
      ctx.fillStyle = isDark ? "#ffffff" : "#2767c8";
      dots.forEach((d) => {
        d.x += d.vx;
        d.y += d.vy;
        if (d.y < -0.02) d.y = 1.02;
        if (d.x < -0.02) d.x = 1.02;
        if (d.x > 1.02) d.x = -0.02;
        ctx.globalAlpha = d.a;
        ctx.beginPath();
        ctx.arc(d.x * canvas.width, d.y * canvas.height, d.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      requestAnimationFrame(draw);
    }
    draw();
  }

  let confettiPieces = [];
  let confettiRunning = false;
  function burstConfetti() {
    const canvas = document.getElementById("confettiCanvas");
    if (!canvas) return;
    const rect = story.getBoundingClientRect();
    canvas.width = Math.max(1, Math.round(rect.width));
    canvas.height = Math.max(1, Math.round(rect.height));
    const colors = ["#3186ff", "#5cc6fc", "#34d399", "#fbbc04", "#ea4335", "#a78bfa"];
    confettiPieces = Array.from({ length: 68 }, () => ({
      x: canvas.width * (0.2 + Math.random() * 0.6),
      y: canvas.height * 0.16,
      vx: (Math.random() - 0.5) * 6.5,
      vy: -3.5 - Math.random() * 5.2,
      s: 4 + Math.random() * 5,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.22,
      col: colors[Math.floor(Math.random() * colors.length)],
      life: 1
    }));
    if (confettiRunning) return;
    confettiRunning = true;
    const ctx = canvas.getContext("2d");
    function step() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      confettiPieces = confettiPieces.filter((p) => p.life > 0 && p.y < canvas.height + 20);
      confettiPieces.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.14;
        p.rot += p.vr;
        p.life -= 0.008;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.col;
        ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.6);
        ctx.restore();
      });
      if (confettiPieces.length > 0) {
        requestAnimationFrame(step);
      } else {
        confettiRunning = false;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    step();
  }

  /* ============================================================
     Event Listeners
     ============================================================ */
  prevBtn.addEventListener("click", prev);
  nextBtn.addEventListener("click", next);
  brandHomeBtn.addEventListener("click", () => goTo(0));

  tapPrev.addEventListener("click", prev);
  tapNext.addEventListener("click", next);

  // Hold to pause
  const startHold = () => { holdPaused = true; };
  const endHold = () => { holdPaused = false; };
  [tapPrev, tapNext].forEach((zone) => {
    zone.addEventListener("pointerdown", startHold);
    zone.addEventListener("pointerup", endHold);
    zone.addEventListener("pointerleave", endHold);
    zone.addEventListener("pointercancel", endHold);
  });

  themeToggle.addEventListener("click", () => {
    shell.dataset.stageTheme = shell.dataset.stageTheme === "light" ? "dark" : "light";
  });

  playToggle.addEventListener("click", () => {
    paused = !paused;
    playToggle.setAttribute("aria-pressed", String(paused));
    playToggle.setAttribute("aria-label", paused ? "Resume auto-advance" : "Pause auto-advance");
  });

  soundToggle.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    soundToggle.setAttribute("aria-pressed", String(soundEnabled));
    if (soundEnabled) playTone(523.25, 0.1, 0.04);
  });

  exploreBtn.addEventListener("click", openExplore);
  exploreClose.addEventListener("click", closeExplore);
  exploreModal.addEventListener("click", (e) => {
    if (e.target === exploreModal) closeExplore();
  });

  lightboxClose.addEventListener("click", closeLightbox);
  lightboxModal.addEventListener("click", (e) => {
    if (e.target === lightboxModal) closeLightbox();
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!lightboxModal.hidden) return closeLightbox();
      if (!exploreModal.hidden) return closeExplore();
    }
    if (!exploreModal.hidden || !lightboxModal.hidden) return;
    if (e.key === "ArrowRight") next();
    else if (e.key === "ArrowLeft") prev();
    else if (e.key === " ") {
      e.preventDefault();
      playToggle.click();
    } else if (e.key.toLowerCase() === "m") {
      soundToggle.click();
    }
  });

  /* ============================================================
     Boot
     ============================================================ */
  buildProgressBars();
  renderSlides();

  const initialHash = window.location.hash.replace("#", "");
  const foundIdx = SLIDES.findIndex((s) => s.id === initialHash);
  if (foundIdx >= 0) activeIndex = foundIdx;

  updateUI();
  initParticles();
  rafId = requestAnimationFrame(tick);
})();
