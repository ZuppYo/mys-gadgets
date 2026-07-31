(() => {
  const PAD = (n) => String(n).padStart(2, "0");
  const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const COLOR_THEMES = ["t1", "t2", "t3", "t4", "t5", "t6"];
  const COLOR_LABELS = {
    t1: "T1 Reference invert",
    t2: "T2 Ember digits",
    t3: "T3 Warm Soft Hang",
    t4: "T4 Orange rim",
    t5: "T5 Midnight",
    t6: "T6 Obsidian",
  };
  const STORAGE_KEY = "mys-gadgets.flip-color";
  const DEFAULT_COLOR = "t3";

  function nowParts(hour12) {
    const d = new Date();
    let h = d.getHours();
    let ampm = "AM";
    if (hour12) {
      ampm = h >= 12 ? "PM" : "AM";
      h = h % 12;
      if (h === 0) h = 12;
    }
    const wd = WEEKDAYS[d.getDay()].toUpperCase();
    const mo = MONTHS[d.getMonth()].toUpperCase();
    const day = d.getDate();
    return {
      h: PAD(h),
      m: PAD(d.getMinutes()),
      s: PAD(d.getSeconds()),
      ampm,
      date: `${wd} · ${mo} ${day}`,
    };
  }

  function readStoredColor() {
    try {
      const v = localStorage.getItem(STORAGE_KEY);
      if (COLOR_THEMES.includes(v)) return v;
    } catch {
      /* ignore */
    }
    return DEFAULT_COLOR;
  }

  function writeStoredColor(id) {
    try {
      localStorage.setItem(STORAGE_KEY, id);
    } catch {
      /* ignore */
    }
  }

  function applyColorTheme(id) {
    const color = COLOR_THEMES.includes(id) ? id : DEFAULT_COLOR;
    const stage = document.querySelector(".stage-ref");
    const clock = document.querySelector(".clock");
    if (stage) stage.dataset.color = color;
    if (clock) clock.dataset.color = color;
    const meta = document.querySelector(".clock-meta");
    if (meta) meta.title = `Theme: ${COLOR_LABELS[color]} — click to cycle`;
    writeStoredColor(color);
    return color;
  }

  function cycleColorTheme() {
    const current = document.querySelector(".clock")?.dataset.color || readStoredColor();
    const i = COLOR_THEMES.indexOf(current);
    const next = COLOR_THEMES[(i + 1) % COLOR_THEMES.length];
    applyColorTheme(next);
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
      <div class="flap top"><span class="face" data-role="flap-top">${initial}</span></div>
      <div class="flap bottom"><span class="face" data-role="flap-bottom">${initial}</span></div>
      <span class="crease" aria-hidden="true"></span>
      <span class="hinge-pin left" aria-hidden="true"></span>
      <span class="hinge-pin right" aria-hidden="true"></span>
    `;
    return root;
  }

  function makeGroup(chars, sizeClass) {
    const group = document.createElement("div");
    group.className = sizeClass ? `group ${sizeClass}` : "group";
    for (const ch of chars) group.appendChild(makeDigit(ch));
    return group;
  }

  function makeMeta() {
    const meta = document.createElement("div");
    meta.className = "clock-meta meta-b";
    meta.innerHTML = `
      <span class="ampm" data-role="ampm">AM</span>
      <span class="date" data-role="date"></span>
    `;
    meta.addEventListener("click", (e) => {
      e.stopPropagation();
      e.preventDefault();
      cycleColorTheme();
    });
    meta.addEventListener("pointerdown", (e) => {
      /* keep theme click from starting a window drag */
      e.stopPropagation();
    });
    return meta;
  }

  function makeSecondsCluster(chars, withMeta) {
    const cluster = document.createElement("div");
    cluster.className = "seconds-cluster";
    cluster.appendChild(makeGroup(chars, "group-seconds"));
    if (withMeta) cluster.appendChild(makeMeta());
    return cluster;
  }

  function makeSecondsWheel(sec) {
    const root = document.createElement("div");
    root.className = "seconds-wheel";
    root.setAttribute("aria-hidden", "true");
    root.innerHTML = `
      <div class="wheel-window">
        <span class="wheel-marker" aria-hidden="true"></span>
        <span class="wheel-center-line" aria-hidden="true"></span>
        <div class="wheel-track">
          <div class="wheel-strip" data-role="wheel-strip">
            <div class="wheel-scale-rail" data-role="wheel-scale"></div>
            <div class="wheel-num-rail" data-role="wheel-nums"></div>
          </div>
        </div>
      </div>
    `;
    const strip = root.querySelector('[data-role="wheel-strip"]');
    const scaleRail = root.querySelector('[data-role="wheel-scale"]');
    const numRail = root.querySelector('[data-role="wheel-nums"]');

    const LOOP = 60;
    const COPIES = 3;
    const ticksPerSec = 4;
    /* Triple strip so 59→00 stays continuous (peek below/above always filled) */
    for (let copy = 0; copy < COPIES; copy += 1) {
      for (let i = 0; i < LOOP * ticksPerSec; i += 1) {
        const tick = document.createElement("span");
        const isMajor = i % ticksPerSec === 0;
        tick.className = isMajor ? "tick tick-major" : "tick tick-minor";
        if (isMajor) tick.dataset.sec = String(i / ticksPerSec);
        scaleRail.appendChild(tick);
      }
      for (let i = 0; i < LOOP; i += 1) {
        const item = document.createElement("div");
        item.className = "wheel-item";
        item.dataset.sec = String(i);
        item.textContent = PAD(i);
        numRail.appendChild(item);
      }
    }

    root._strip = strip;
    root._items = [...numRail.children];
    root._majors = [...scaleRail.querySelectorAll(".tick-major")];
    root._loop = LOOP;
    root._base = LOOP; /* middle copy */
    root._sec = -1;
    root._index = root._base;
    setWheelSecond(root, sec, true);
    return root;
  }

  function wheelMetrics(wheel) {
    const sample = wheel._items?.[0];
    const itemH = sample?.getBoundingClientRect().height || wheel.clientHeight / 7 || 24;
    const viewH = wheel.clientHeight || itemH * 7;
    return { itemH, viewH };
  }

  function setWheelActive(wheel, index) {
    if (wheel._items) {
      wheel._items.forEach((el, i) => {
        el.classList.toggle("is-active", i === index);
      });
    }
    if (wheel._majors) {
      wheel._majors.forEach((el, i) => {
        el.classList.toggle("is-active", i === index);
      });
    }
  }

  function applyWheelTransform(wheel, index, instant) {
    const strip = wheel._strip;
    const { itemH, viewH } = wheelMetrics(wheel);
    const y = viewH / 2 - index * itemH;
    if (instant) {
      strip.classList.add("is-jumping");
      strip.style.transform = `translate3d(0, ${y}px, 0)`;
      void strip.offsetWidth;
      strip.classList.remove("is-jumping");
    } else {
      strip.classList.remove("is-jumping");
      strip.style.transform = `translate3d(0, ${y}px, 0)`;
    }
    wheel._index = index;
  }

  function setWheelSecond(wheel, sec, instant) {
    const s = ((Number(sec) % 60) + 60) % 60;
    const strip = wheel._strip;
    if (!strip) return;

    const LOOP = wheel._loop || 60;
    const BASE = wheel._base || LOOP;
    const prev = wheel._sec;
    const wrappedFwd = prev === 59 && s === 0 && !instant;

    if (wheel._onWrapEnd) {
      strip.removeEventListener("transitionend", wheel._onWrapEnd);
      wheel._onWrapEnd = null;
    }

    if (wrappedFwd) {
      /* Animate into the copy of 00 that sits just below 59, then snap to middle 00 */
      const animIndex = BASE + LOOP;
      applyWheelTransform(wheel, animIndex, false);
      setWheelActive(wheel, animIndex);
      const onEnd = (e) => {
        if (e.target !== strip || e.propertyName !== "transform") return;
        strip.removeEventListener("transitionend", onEnd);
        wheel._onWrapEnd = null;
        applyWheelTransform(wheel, BASE, true);
        setWheelActive(wheel, BASE);
      };
      wheel._onWrapEnd = onEnd;
      strip.addEventListener("transitionend", onEnd);
    } else {
      applyWheelTransform(wheel, BASE + s, instant);
      setWheelActive(wheel, BASE + s);
    }

    wheel._sec = s;
  }

  function buildClock(el) {
    const hour12 = el.dataset.hour12 === "true";
    const showMeta = el.dataset.meta === "true";
    const t = nowParts(hour12);
    const secNum = parseInt(t.s, 10);
    const row = document.createElement("div");
    row.className = "clock-row";

    const primary = document.createElement("div");
    primary.className = "clock-primary";
    const majors = document.createElement("div");
    majors.className = "clock-majors";
    majors.append(makeGroup(t.h, "group-major"), makeGroup(t.m, "group-major"));
    const focusSlot = document.createElement("div");
    focusSlot.className = "focus-slot";
    focusSlot.dataset.role = "focus-slot";
    primary.append(majors, focusSlot);

    row.append(primary, makeSecondsCluster(t.s, showMeta), makeSecondsWheel(secNum));
    el.replaceChildren(row);
    el._hour12 = hour12;
    el._digits = [...el.querySelectorAll(".digit")];
    el._ampm = el.querySelector('[data-role="ampm"]');
    el._date = el.querySelector('[data-role="date"]');
    el._wheel = el.querySelector(".seconds-wheel");
  }

  function flipMs(digit) {
    const n = parseFloat(getComputedStyle(digit).getPropertyValue("--flip-ms"));
    return Number.isFinite(n) ? n : 780;
  }

  function flipDual(digit, next) {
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
        flipDual(digit, queued);
      } else delete digit.dataset.queued;
    }, flipMs(digit) + 20);
  }

  function setClock(el, parts) {
    const text = `${parts.h}${parts.m}${parts.s}`;
    el._digits.forEach((digit, i) => flipDual(digit, text[i]));
    if (el._ampm) el._ampm.textContent = parts.ampm;
    if (el._date) el._date.textContent = parts.date;
    if (el._wheel) setWheelSecond(el._wheel, parseInt(parts.s, 10), false);
  }

  function tick() {
    document.querySelectorAll(".clock").forEach((el) => {
      setClock(el, nowParts(el._hour12));
    });
  }

  const clock = document.querySelector(".clock");
  buildClock(clock);
  applyColorTheme(readStoredColor());
  tick();
  /* Re-measure wheel after layout/fonts settle */
  requestAnimationFrame(() => {
    if (clock._wheel) setWheelSecond(clock._wheel, parseInt(nowParts(clock._hour12).s, 10), true);
  });
  window.addEventListener("resize", () => {
    if (clock._wheel) setWheelSecond(clock._wheel, clock._wheel._sec, true);
  });
  const delay = 1000 - (Date.now() % 1000);
  window.setTimeout(() => {
    tick();
    window.setInterval(tick, 1000);
  }, delay);
})();
