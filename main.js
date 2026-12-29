// The same rule as hookrelay/retry.py: 50-100% of 5 s * 2^(try - 1), at most 8 tries.
const BASE = 5, MAX_TRIES = 8;
const receivers = {
  ok: () => "200",
  flaky: (attempt) => ["503", "timeout", "200"][attempt - 1],
  down: (attempt) => (attempt % 3 ? "503" : "timeout"),
};
const endings = {
  ok: "Delivered on the first try.",
  flaky: "Delivered on the third try. The receiver sees the same ID each time, so it can ignore repeats.",
  down: "Marked as failed after 8 tries. It is kept, and one click replays it when the receiver is back.",
};
const log = document.getElementById("log"), result = document.getElementById("result");
const buttons = document.querySelectorAll("[data-mode]");
const still = matchMedia("(prefers-reduced-motion: reduce)");
let run = 0;

const part = (tag, text, name = "") => Object.assign(document.createElement(tag), { textContent: text, className: name });
const label = (s) => (s < 60 ? `${Math.round(s)} s` : `${(s / 60).toFixed(1)} min`);

async function play(mode) {
  const mine = ++run;
  buttons.forEach((b) => b.setAttribute("aria-pressed", b.dataset.mode === mode));
  log.replaceChildren();
  result.textContent = "Sending…";
  for (let attempt = 1; attempt <= MAX_TRIES; attempt++) {
    const status = receivers[mode](attempt), ok = status === "200", last = ok || attempt === MAX_TRIES;
    const wait = BASE * 2 ** (attempt - 1) * (0.5 + Math.random() / 2);
    const bar = part("i", "");
    if (!last) bar.style.setProperty("--w", `${Math.max(6, (Math.log2(wait) / 9) * 100)}%`);
    const row = document.createElement("li");
    row.append(part("span", `try ${attempt}`), part("b", status, ok ? "ok" : "bad"), bar,
      part("span", ok ? "delivered" : last ? "failed" : `wait ${label(wait)}`));
    log.append(row);
    if (last) break;
    if (!still.matches) await new Promise((done) => setTimeout(done, 260 + attempt * 60));
    if (mine !== run) return;
  }
  result.textContent = endings[mode];
}
buttons.forEach((b) => b.addEventListener("click", () => play(b.dataset.mode)));
