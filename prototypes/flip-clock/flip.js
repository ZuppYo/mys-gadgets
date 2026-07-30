(() => {
  const PAD = (n) => String(n).padStart(2, "0");
  const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const FLIP_COPY = {
    s1: {
      title: "S1 — Soft Hang",
      body: "F4 baseline: top falls to edge-on, hangs, then bottom settles with light overshoot.",
    },
    s2: {
      title: "S2 — Heavy Edge",
      body: "Same Soft Hang timing + visible 3D card thickness mid-flip (closer to freeze-frame photos).",
    },
    s3: {
      title: "S3 — Slam Bounce",
      body: "Soft Hang entry, then harder landing: double bounce + impact shadow on the cell.",
    },
    s4: {
      title: "S4 — Long Drift",
      body: "Longer edge-on dwell before the bottom flap rises — easiest to “read” the fold.",
    },
  };

  function nowParts(hour12) {
    const d = new Date();
    let h = d.getHours();
    let ampm = "AM";
    if (hour12) {
      ampm = h >= 12 ? "PM" : "AM";
      h = h % 12;
      if (h === 0) h = 12;
    }
    return {
      h: PAD(h),
      m: PAD(d.getMinutes()),
      s: PAD(d.getSeconds()),
      ampm,
      date: `${WEEKDAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()} ${d.getFullYear()}`.toUpperCase(),
    };
  }

  function makeDigit(initial) {
    const root = document.createElement("div");
    root.className = "digit";
    root.dataset.value = initial;
    root.innerHTML = `
      <div class="card top"><span class="face" data-role="static-top">${initial}</span></div>
      <div class="card bottom">
        <div class="cast" aria-hidden="true"></div>
        <span class="face" data-role="static-bottom">${initial}</span>
      </div>
      <div class="flap top">
        <span class="face" data-role="flap-top">${initial}</span>
        <div class="edge" aria-hidden="true"></div>
      </div>
      <div class="flap bottom">
        <span class="face" data-role="flap-bottom">${initial}</span>
        <div class="edge" aria-hidden="true"></div>
      </div>
      <span class="crease" aria-hidden="true"></span>
      <span class="hinge-pin left" aria-hidden="true"></span>
      <span class="hinge-pin right" aria-hidden="true"></span>
    `;
    return root;
  }

  function makeSep() {
    const sep = document.createElement("div");
    sep.className = "sep";
    sep.setAttribute("aria-hidden", "true");
    sep.innerHTML = "<span></span><span></span>";
    return sep;
  }

  function makeGroup(chars) {
    const group = document.createElement("div");
    group.className = "group";
    for (const ch of chars) group.appendChild(makeDigit(ch));
    return group;
  }

  function makeMeta() {
    const meta = document.createElement("div");
    meta.className = "clock-meta";
    meta.innerHTML = `
      <span class="ampm" data-role="ampm">AM</span>
      <span class="meta-dot" aria-hidden="true"></span>
      <span class="date" data-role="date"></span>
    `;
    return meta;
  }

  function buildClock(el) {
    const hour12 = el.dataset.hour12 === "true";
    const showMeta = el.dataset.meta === "true";
    const t = nowParts(hour12);

    const row = document.createElement("div");
    row.className = "clock-row";
    row.append(
      makeGroup(t.h),
      makeSep(),
      makeGroup(t.m),
      makeSep(),
      makeGroup(t.s)
    );

    el.replaceChildren(row);
    if (showMeta) el.appendChild(makeMeta());

    el._flip = el.dataset.flip || "s1";
    el._hour12 = hour12;
    el._digits = [...el.querySelectorAll(".digit")];
    el._ampm = el.querySelector('[data-role="ampm"]');
    el._date = el.querySelector('[data-role="date"]');
  }

  function flipMs(digit, clock) {
    const n = parseFloat(getComputedStyle(digit).getPropertyValue("--flip-ms"));
    if (Number.isFinite(n)) return n;
    return { s1: 780, s2: 820, s3: 860, s4: 980 }[clock._flip] || 780;
  }

  function flipDual(digit, next, clock) {
    const prev = digit.dataset.value;
    if (prev === next) return;
    if (digit.classList.contains("is-flipping")) {
      digit.dataset.queued = next;
      return;
    }

    digit.querySelector('[data-role="flap-top"]').textContent = prev;
    digit.querySelector('[data-role="static-top"]').textContent = next;
    digit.querySelector('[data-role="flap-bottom"]').textContent = next;
    digit.querySelector('[data-role="static-bottom"]').textContent = prev;

    digit.classList.remove("is-flipping");
    void digit.offsetWidth;
    digit.classList.add("is-flipping");

    window.setTimeout(() => {
      digit.querySelector('[data-role="static-bottom"]').textContent = next;
      digit.querySelector('[data-role="flap-top"]').textContent = next;
      digit.querySelector('[data-role="flap-bottom"]').textContent = next;
      digit.dataset.value = next;
      digit.classList.remove("is-flipping");
      const queued = digit.dataset.queued;
      if (queued && queued !== next) {
        delete digit.dataset.queued;
        flipDual(digit, queued, clock);
      } else delete digit.dataset.queued;
    }, flipMs(digit, clock) + 20);
  }

  function setClock(el, parts) {
    const text = `${parts.h}${parts.m}${parts.s}`;
    el._digits.forEach((digit, i) => flipDual(digit, text[i], el));
    if (el._ampm) el._ampm.textContent = parts.ampm;
    if (el._date) el._date.textContent = parts.date;
  }

  function tick() {
    document.querySelectorAll(".clock").forEach((el) => {
      setClock(el, nowParts(el._hour12));
    });
  }

  function selectFlip(id) {
    const clock = document.querySelector(".clock");
    const desc = document.getElementById("flip-desc");
    const copy = FLIP_COPY[id] || FLIP_COPY.s1;

    document.querySelectorAll(".tab").forEach((tab) => {
      const on = tab.dataset.flip === id;
      tab.classList.toggle("is-active", on);
      tab.setAttribute("aria-selected", on ? "true" : "false");
    });

    if (desc) desc.innerHTML = `<h1>${copy.title}</h1><p>${copy.body}</p>`;

    clock.dataset.flip = id;
    buildClock(clock);
    setClock(clock, nowParts(clock._hour12));
    history.replaceState(null, "", `#${id}`);
  }

  const clock = document.querySelector(".clock");
  buildClock(clock);

  document.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", () => selectFlip(tab.dataset.flip));
  });

  window.addEventListener("keydown", (e) => {
    if (e.key >= "1" && e.key <= "4") selectFlip(`s${e.key}`);
  });

  const fromHash = (location.hash || "").replace("#", "").toLowerCase();
  if (/^s[1-4]$/.test(fromHash)) selectFlip(fromHash);
  else selectFlip("s1");

  tick();
  const delay = 1000 - (Date.now() % 1000);
  window.setTimeout(() => {
    tick();
    window.setInterval(tick, 1000);
  }, delay);
})();
