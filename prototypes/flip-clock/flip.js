(() => {
  const PAD = (n) => String(n).padStart(2, "0");

  const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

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

  /**
   * Four-layer split-flap cell:
   * static top/bottom + hinged top/bottom flaps with 3D edge.
   * Flip uses staggered gravity fall (research: Tock / Solari-style).
   */
  function makeFlapDigit(initial) {
    const root = document.createElement("div");
    root.className = "digit";
    root.dataset.value = initial;

    root.innerHTML = `
      <div class="card top">
        <div class="face-clip"><span class="face" data-role="static-top">${initial}</span></div>
      </div>
      <div class="card bottom">
        <div class="face-clip"><span class="face" data-role="static-bottom">${initial}</span></div>
      </div>
      <div class="flap top">
        <div class="face-clip"><span class="face" data-role="flap-top">${initial}</span></div>
        <div class="edge" aria-hidden="true"></div>
        <div class="flap-shade" aria-hidden="true"></div>
      </div>
      <div class="flap bottom">
        <div class="face-clip"><span class="face" data-role="flap-bottom">${initial}</span></div>
        <div class="edge" aria-hidden="true"></div>
        <div class="flap-shade" aria-hidden="true"></div>
      </div>
      <span class="hinge-pin left" aria-hidden="true"></span>
      <span class="hinge-pin right" aria-hidden="true"></span>
      <span class="crease" aria-hidden="true"></span>
    `;
    return root;
  }

  function makeMorphDigit(initial) {
    const root = document.createElement("div");
    root.className = "morph-digit";
    root.dataset.value = initial;
    root.innerHTML = `
      <div class="layer in" data-role="current">${initial}</div>
      <div class="layer out" data-role="prev" aria-hidden="true"></div>
      <div class="shine"></div>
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

  function makeGroup(mode, chars) {
    const group = document.createElement("div");
    group.className = "group";
    for (const ch of chars) {
      group.appendChild(mode === "morph" ? makeMorphDigit(ch) : makeFlapDigit(ch));
    }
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
    const mode = el.dataset.mode || "flap";
    const hour12 = el.dataset.hour12 === "true";
    const showMeta = el.dataset.meta === "true";
    const t = nowParts(hour12);

    const row = document.createElement("div");
    row.className = "clock-row";
    row.append(
      makeGroup(mode, t.h),
      makeSep(),
      makeGroup(mode, t.m),
      makeSep(),
      makeGroup(mode, t.s)
    );

    el.replaceChildren(row);
    if (showMeta) el.appendChild(makeMeta());

    el._mode = mode;
    el._hour12 = hour12;
    el._digits = [...el.querySelectorAll(".digit, .morph-digit")];
    el._ampm = el.querySelector('[data-role="ampm"]');
    el._date = el.querySelector('[data-role="date"]');
  }

  function flipDurationMs(digit) {
    const raw = getComputedStyle(digit).getPropertyValue("--flip-ms").trim();
    const n = parseFloat(raw);
    return Number.isFinite(n) ? n : 800;
  }

  function flipDigit(digit, next) {
    const prev = digit.dataset.value;
    if (prev === next) return;
    if (digit.classList.contains("is-flipping")) {
      digit.dataset.queued = next;
      return;
    }

    const staticTop = digit.querySelector('[data-role="static-top"]');
    const staticBottom = digit.querySelector('[data-role="static-bottom"]');
    const flapTop = digit.querySelector('[data-role="flap-top"]');
    const flapBottom = digit.querySelector('[data-role="flap-bottom"]');

    // Prepare layers: top static already shows next; bottom static holds prev until land
    flapTop.textContent = prev;
    staticTop.textContent = next;
    flapBottom.textContent = next;
    staticBottom.textContent = prev;

    digit.classList.remove("is-flipping");
    void digit.offsetWidth;
    digit.classList.add("is-flipping");

    const ms = flipDurationMs(digit);

    window.setTimeout(() => {
      staticBottom.textContent = next;
      flapTop.textContent = next;
      flapBottom.textContent = next;
      digit.dataset.value = next;
      digit.classList.remove("is-flipping");
      const queued = digit.dataset.queued;
      if (queued && queued !== next) {
        delete digit.dataset.queued;
        flipDigit(digit, queued);
      } else {
        delete digit.dataset.queued;
      }
    }, ms + 30);
  }

  function morphDigit(digit, next) {
    const prev = digit.dataset.value;
    if (prev === next) return;

    const current = digit.querySelector('[data-role="current"]');
    const prevLayer = digit.querySelector('[data-role="prev"]');

    prevLayer.textContent = prev;
    current.textContent = next;

    prevLayer.classList.remove("out");
    current.classList.remove("in");
    void digit.offsetWidth;
    prevLayer.classList.add("out");
    current.classList.add("in");

    digit.dataset.value = next;
  }

  function setClock(el, parts) {
    const text = `${parts.h}${parts.m}${parts.s}`;
    el._digits.forEach((digit, i) => {
      const next = text[i];
      if (el._mode === "morph") morphDigit(digit, next);
      else flipDigit(digit, next);
    });
    if (el._ampm) el._ampm.textContent = parts.ampm;
    if (el._date) el._date.textContent = parts.date;
  }

  function tick() {
    document.querySelectorAll(".clock").forEach((el) => {
      setClock(el, nowParts(el._hour12));
    });
  }

  function selectProto(id) {
    document.querySelectorAll(".tab").forEach((tab) => {
      const on = tab.dataset.proto === id;
      tab.classList.toggle("is-active", on);
      tab.setAttribute("aria-selected", on ? "true" : "false");
    });
    document.querySelectorAll(".proto-panel").forEach((panel) => {
      const on = panel.dataset.proto === id;
      panel.classList.toggle("is-active", on);
      panel.hidden = !on;
    });
    history.replaceState(null, "", `#${id}`);
  }

  document.querySelectorAll(".clock").forEach(buildClock);

  document.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", () => selectProto(tab.dataset.proto));
  });

  window.addEventListener("keydown", (e) => {
    if (e.key >= "1" && e.key <= "4") selectProto(`p${e.key}`);
  });

  const fromHash = (location.hash || "").replace("#", "").toLowerCase();
  if (/^p[1-4]$/.test(fromHash)) selectProto(fromHash);
  else selectProto("p2");

  tick();
  const delay = 1000 - (Date.now() % 1000);
  window.setTimeout(() => {
    tick();
    window.setInterval(tick, 1000);
  }, delay);
})();
