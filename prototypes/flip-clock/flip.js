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
    meta.className = "clock-meta";
    meta.innerHTML = `
      <span class="ampm" data-role="ampm">AM</span>
      <span class="meta-dot" aria-hidden="true"></span>
      <span class="date" data-role="date"></span>
    `;
    return meta;
  }

  function makeSecondsCluster(chars, withMeta) {
    const cluster = document.createElement("div");
    cluster.className = "seconds-cluster";
    cluster.appendChild(makeGroup(chars, "group-seconds"));
    if (withMeta) cluster.appendChild(makeMeta());
    return cluster;
  }

  function buildClock(el) {
    const hour12 = el.dataset.hour12 === "true";
    const showMeta = el.dataset.meta === "true";
    const t = nowParts(hour12);
    const row = document.createElement("div");
    row.className = "clock-row";
    row.append(
      makeGroup(t.h, "group-major"),
      makeGroup(t.m, "group-major"),
      makeSecondsCluster(t.s, showMeta)
    );
    el.replaceChildren(row);
    el._hour12 = hour12;
    el._digits = [...el.querySelectorAll(".digit")];
    el._ampm = el.querySelector('[data-role="ampm"]');
    el._date = el.querySelector('[data-role="date"]');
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
  }

  function tick() {
    document.querySelectorAll(".clock").forEach((el) => {
      setClock(el, nowParts(el._hour12));
    });
  }

  const clock = document.querySelector(".clock");
  buildClock(clock);
  tick();
  const delay = 1000 - (Date.now() % 1000);
  window.setTimeout(() => {
    tick();
    window.setInterval(tick, 1000);
  }, delay);
})();
