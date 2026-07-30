(() => {
  const PAD = (n) => String(n).padStart(2, "0");
  const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const FLIP_COPY = {
    f1: {
      title: "F1 — Classic sync",
      body: "Dual half-flaps move together (FlipClock-style baseline). Simple; less “mechanical weight.”",
    },
    f2: {
      title: "F2 — Tock Gravity",
      body: "Solari dual-flap with real Tock timings: top falls 300ms ease-in, bottom lands after 130ms with tiny bounce. Usually the most believable.",
    },
    f3: {
      title: "F3 — Single 180°",
      body: "One hinged card rotates a full −180° (front = old top, back = new bottom). Continuous cardboard fold.",
    },
    f4: {
      title: "F4 — Soft Hang",
      body: "Staggered dual-flap with longer edge-on hang so the mid-flip fold reads clearly (closer to freeze-frame photos).",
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

  function makeDualDigit(initial) {
    const root = document.createElement("div");
    root.className = "digit";
    root.dataset.value = initial;
    root.innerHTML = `
      <div class="card top"><span class="face" data-role="static-top">${initial}</span></div>
      <div class="card bottom">
        <div class="cast" aria-hidden="true"></div>
        <span class="face" data-role="static-bottom">${initial}</span>
      </div>
      <div class="flap top"><span class="face" data-role="flap-top">${initial}</span></div>
      <div class="flap bottom"><span class="face" data-role="flap-bottom">${initial}</span></div>
      <span class="crease" aria-hidden="true"></span>
      <span class="hinge-pin left" aria-hidden="true"></span>
      <span class="hinge-pin right" aria-hidden="true"></span>
    `;
    return root;
  }

  function makeSingle180Digit(initial) {
    const root = document.createElement("div");
    root.className = "digit";
    root.dataset.value = initial;
    root.innerHTML = `
      <div class="card top"><span class="face" data-role="static-top">${initial}</span></div>
      <div class="card bottom">
        <div class="cast" aria-hidden="true"></div>
        <span class="face" data-role="static-bottom">${initial}</span>
      </div>
      <div class="flap180">
        <div class="flap180-face front">
          <span class="face" data-role="flap-front">${initial}</span>
        </div>
        <div class="flap180-face back">
          <span class="face" data-role="flap-back">${initial}</span>
        </div>
      </div>
      <span class="crease" aria-hidden="true"></span>
      <span class="hinge-pin left" aria-hidden="true"></span>
      <span class="hinge-pin right" aria-hidden="true"></span>
    `;
    return root;
  }

  function makeDigit(initial, flip) {
    return flip === "f3" ? makeSingle180Digit(initial) : makeDualDigit(initial);
  }

  function makeSep() {
    const sep = document.createElement("div");
    sep.className = "sep";
    sep.setAttribute("aria-hidden", "true");
    sep.innerHTML = "<span></span><span></span>";
    return sep;
  }

  function makeGroup(chars, flip) {
    const group = document.createElement("div");
    group.className = "group";
    for (const ch of chars) group.appendChild(makeDigit(ch, flip));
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
    const flip = el.dataset.flip || "f1";
    const hour12 = el.dataset.hour12 === "true";
    const showMeta = el.dataset.meta === "true";
    const t = nowParts(hour12);

    const row = document.createElement("div");
    row.className = "clock-row";
    row.append(
      makeGroup(t.h, flip),
      makeSep(),
      makeGroup(t.m, flip),
      makeSep(),
      makeGroup(t.s, flip)
    );

    el.replaceChildren(row);
    if (showMeta) el.appendChild(makeMeta());

    el._flip = flip;
    el._hour12 = hour12;
    el._digits = [...el.querySelectorAll(".digit")];
    el._ampm = el.querySelector('[data-role="ampm"]');
    el._date = el.querySelector('[data-role="date"]');
  }

  function flipMs(digit, clock) {
    const fromDigit = parseFloat(getComputedStyle(digit).getPropertyValue("--flip-ms"));
    if (Number.isFinite(fromDigit)) return fromDigit;
    const map = { f1: 520, f2: 430, f3: 640, f4: 780 };
    return map[clock._flip] || 520;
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

  function flip180(digit, next, clock) {
    const prev = digit.dataset.value;
    if (prev === next) return;
    if (digit.classList.contains("is-flipping")) {
      digit.dataset.queued = next;
      return;
    }

    digit.querySelector('[data-role="flap-front"]').textContent = prev;
    digit.querySelector('[data-role="static-top"]').textContent = next;
    digit.querySelector('[data-role="flap-back"]').textContent = next;
    digit.querySelector('[data-role="static-bottom"]').textContent = prev;

    digit.classList.remove("is-flipping");
    void digit.offsetWidth;
    digit.classList.add("is-flipping");

    window.setTimeout(() => {
      digit.querySelector('[data-role="static-bottom"]').textContent = next;
      digit.querySelector('[data-role="flap-front"]').textContent = next;
      digit.querySelector('[data-role="flap-back"]').textContent = next;
      digit.dataset.value = next;
      digit.classList.remove("is-flipping");
      const queued = digit.dataset.queued;
      if (queued && queued !== next) {
        delete digit.dataset.queued;
        flip180(digit, queued, clock);
      } else delete digit.dataset.queued;
    }, flipMs(digit, clock) + 20);
  }

  function setClock(el, parts) {
    const text = `${parts.h}${parts.m}${parts.s}`;
    el._digits.forEach((digit, i) => {
      const next = text[i];
      if (el._flip === "f3") flip180(digit, next, el);
      else flipDual(digit, next, el);
    });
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
    const copy = FLIP_COPY[id] || FLIP_COPY.f1;

    document.querySelectorAll(".tab").forEach((tab) => {
      const on = tab.dataset.flip === id;
      tab.classList.toggle("is-active", on);
      tab.setAttribute("aria-selected", on ? "true" : "false");
    });

    if (desc) {
      desc.innerHTML = `<h1>${copy.title}</h1><p>${copy.body}</p>`;
    }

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
    if (e.key >= "1" && e.key <= "4") selectFlip(`f${e.key}`);
  });

  const fromHash = (location.hash || "").replace("#", "").toLowerCase();
  if (/^f[1-4]$/.test(fromHash)) selectFlip(fromHash);
  else selectFlip("f2");

  tick();
  const delay = 1000 - (Date.now() % 1000);
  window.setTimeout(() => {
    tick();
    window.setInterval(tick, 1000);
  }, delay);
})();
