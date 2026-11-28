(() => {
  const steps = Array.from(document.querySelectorAll(".step"));
  if (steps.length === 0) return;

  const progressTrack = document.querySelector(".progress-track");
  const progressBar = document.getElementById("progress-bar");
  const counterEl = document.getElementById("slide-counter");
  const btnPrev = document.getElementById("btn-prev");
  const btnNext = document.getElementById("btn-next");
  const btnNotes = document.getElementById("btn-notes");
  const deckEl = document.getElementById("deck");

  const params = new URLSearchParams(window.location.search);
  const isPrint = params.get("print") === "1" || window.location.hash === "#print";

  if (isPrint) {
    document.body.classList.add("print-mode");
    steps.forEach((step) => step.classList.add("active"));
    if (progressBar) progressBar.style.width = "100%";
    return;
  }

  let currentIndex = 0;

  function parseHashIndex() {
    const match = window.location.hash.match(/^#s(\d+)$/i);
    if (!match) return 0;
    const num = Number.parseInt(match[1], 10);
    if (!Number.isFinite(num) || num < 1) return 0;
    return Math.min(num - 1, steps.length - 1);
  }

  function render() {
    steps.forEach((step, idx) => {
      step.classList.toggle("active", idx === currentIndex);
    });
    const pct = ((currentIndex + 1) / steps.length) * 100;
    if (progressBar) progressBar.style.width = `${pct}%`;
    if (progressTrack) progressTrack.setAttribute("aria-valuenow", String(currentIndex + 1));
    if (counterEl) counterEl.textContent = `${currentIndex + 1} / ${steps.length}`;
  }

  function goTo(index, syncHash = true) {
    const clamped = Math.max(0, Math.min(steps.length - 1, index));
    currentIndex = clamped;
    render();
    window.scrollTo(0, 0);
    if (syncHash) {
      const targetHash = `#s${clamped + 1}`;
      if (window.location.hash !== targetHash) {
        window.history.replaceState(null, "", targetHash);
      }
    }
  }

  function next() {
    if (currentIndex < steps.length - 1) goTo(currentIndex + 1);
  }

  function prev() {
    if (currentIndex > 0) goTo(currentIndex - 1);
  }

  function toggleNotes() {
    const enabled = document.body.classList.toggle("show-notes");
    if (btnNotes) btnNotes.setAttribute("aria-pressed", enabled ? "true" : "false");
  }

  goTo(parseHashIndex(), true);

  window.addEventListener("hashchange", () => {
    goTo(parseHashIndex(), false);
  });

  document.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = e.target instanceof Element ? e.target.tagName : "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

    if (e.key === "ArrowRight" || e.key === "PageDown") {
      e.preventDefault();
      next();
    } else if (e.key === " ") {
      if (tag === "BUTTON" || tag === "A") return;
      e.preventDefault();
      next();
    } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
      e.preventDefault();
      prev();
    } else if (e.key === "Home") {
      e.preventDefault();
      goTo(0);
    } else if (e.key === "End") {
      e.preventDefault();
      goTo(steps.length - 1);
    } else if (e.key === "n" || e.key === "N") {
      e.preventDefault();
      toggleNotes();
    }
  });

  if (deckEl) {
    deckEl.addEventListener("click", (e) => {
      const target = e.target;
      if (target instanceof Element) {
        if (target.closest("a, button, .notes, code, .hash-mono")) return;
      }
      const selection = window.getSelection();
      if (selection && selection.toString().length > 0) return;

      if (e.clientX < window.innerWidth * 0.25) prev();
      else next();
    });

    let touchStartX = 0;
    let touchStartY = 0;

    deckEl.addEventListener(
      "touchstart",
      (e) => {
        if (e.changedTouches.length !== 1) return;
        touchStartX = e.changedTouches[0].clientX;
        touchStartY = e.changedTouches[0].clientY;
      },
      { passive: true },
    );

    deckEl.addEventListener(
      "touchend",
      (e) => {
        if (e.changedTouches.length !== 1) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          if (dx < 0) next();
          else prev();
        }
      },
      { passive: true },
    );
  }

  if (btnPrev) btnPrev.addEventListener("click", prev);
  if (btnNext) btnNext.addEventListener("click", next);
  if (btnNotes) btnNotes.addEventListener("click", toggleNotes);
})();
