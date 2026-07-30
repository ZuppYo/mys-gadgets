(() => {
  const PAD = (n) => String(n).padStart(2, "0");

  function nowParts() {
    const d = new Date();
    return {
      h: PAD(d.getHours()),
      m: PAD(d.getMinutes()),
      s: PAD(d.getSeconds()),
    };
  }

  function makeFlapDigit(initial) {
    const root = document.createElement("div");
    root.className = "digit";
    root.dataset.value = initial;

    root.innerHTML = `
      <div class="card top"><div class="face" data-role="static-top">${initial}</div></div>
      <div class="card bottom"><div class="face" data-role="static-bottom">${initial}</div></div>
      <div class="flap top"><div class="face" data-role="flap-top">${initial}</div></div>
      <div class="flap bottom"><div class="face" data-role="flap-bottom">${initial}</div></div>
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

  function buildClock(el) {
    const mode = el.dataset.mode || "flap";
    const t = nowParts();
    el.replaceChildren(
      makeGroup(mode, t.h),
      makeSep(),
      makeGroup(mode, t.m),
      makeSep(),
      makeGroup(mode, t.s)
    );
    el._mode = mode;
    el._digits = [...el.querySelectorAll(".digit, .morph-digit")];
  }

  function flipDigit(digit, next) {
    const prev = digit.dataset.value;
    if (prev === next || digit.classList.contains("is-flipping")) {
      if (prev !== next) {
        // queue latest value after current animation
        digit.dataset.queued = next;
      }
      return;
    }

    const staticTop = digit.querySelector('[data-role="static-top"]');
    const staticBottom = digit.querySelector('[data-role="static-bottom"]');
    const flapTop = digit.querySelector('[data-role="flap-top"]');
    const flapBottom = digit.querySelector('[data-role="flap-bottom"]');

    flapTop.textContent = prev;
    staticTop.textContent = next;
    flapBottom.textContent = next;
    staticBottom.textContent = prev;

    digit.classList.remove("is-flipping");
    // force reflow so animation restarts
    void digit.offsetWidth;
    digit.classList.add("is-flipping");

    const ms = parseFloat(getComputedStyle(digit).getPropertyValue("--flip-ms")) || 550;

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
    }, ms + 20);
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
  }

  function tick() {
    const parts = nowParts();
    document.querySelectorAll(".clock").forEach((el) => setClock(el, parts));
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

  tick();
  // Align to next second boundary for cleaner flips
  const delay = 1000 - (Date.now() % 1000);
  window.setTimeout(() => {
    tick();
    window.setInterval(tick, 1000);
  }, delay);
})();
