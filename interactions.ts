export {};
const buttons = document.querySelectorAll<HTMLButtonElement>("[data-step]");
buttons.forEach(
  (button) =>
    (button.onclick = () => {
      buttons.forEach((other) =>
        other.setAttribute("aria-pressed", String(other === button)),
      );
      document
        .querySelectorAll<HTMLElement>("[data-file]")
        .forEach(
          (file) => (file.hidden = file.dataset.file !== button.dataset.step),
        );
    }),
);
const form = document.querySelector<HTMLFormElement>("#demo");
if (form) {
  const route = form.querySelector("select")!,
    order = form.querySelector("input")!,
    response = document.querySelector(".answer")!;
  route.onchange = () => {
    order.disabled = route.value === "list";
    order.parentElement!.hidden = order.disabled;
    response.querySelector("strong")!.textContent = "Response";
    response.querySelector("pre")!.textContent =
      "Send a request to see the result.";
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    response.classList.remove("live");
    requestAnimationFrame(() => response.classList.add("live"));
    const row = { id: 1, item: "pen" };
    const found = order.disabled || order.valueAsNumber === 1;
    response.querySelector("strong")!.textContent = found
      ? "200 OK"
      : "404 Not Found";
    response.querySelector("pre")!.textContent = found
      ? JSON.stringify(order.disabled ? [row] : row, null, 2)
      : "there is no order " + order.value;
  };
}
const filter = document.querySelector<HTMLInputElement>("#filter");
if (filter)
  filter.oninput = () => {
    let n = 0;
    document.querySelectorAll<HTMLElement>(".symbols a").forEach((a) => {
      a.hidden = !a.textContent
        ?.toLowerCase()
        .includes(filter.value.toLowerCase().trim());
      if (!a.hidden) n++;
    });
    document.querySelector("#count")!.textContent = n
      ? n + " matching " + (n === 1 ? "symbol" : "symbols")
      : "No matches. Try a shorter term.";
  };
const art = document.querySelector<HTMLElement>(".intro");
if (art) {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  art.onpointermove = (e) => {
    if (motion.matches || e.pointerType === "touch") return;
    const bounds = art.getBoundingClientRect();
    art.style.setProperty(
      "--rx",
      ((e.clientY - bounds.y) / bounds.height - 0.5) * -16 + "deg",
    );
    art.style.setProperty(
      "--ry",
      ((e.clientX - bounds.x) / bounds.width - 0.5) * 21 + "deg",
    );
    art.style.setProperty(
      "--x",
      ((e.clientX - bounds.x) / bounds.width - 0.5) * 17 + "px",
    );
    art.style.setProperty(
      "--y",
      ((e.clientY - bounds.y) / bounds.height - 0.5) * 14 + "px",
    );
  };
  art.onpointerleave = () => {
    art.style.removeProperty("--rx");
    art.style.removeProperty("--ry");
    art.style.removeProperty("--x");
    art.style.removeProperty("--y");
  };
}
const progress = document.querySelector<HTMLElement>(".reading");
if (progress) {
  const update = () =>
    (progress.style.transform =
      "scaleX(" +
      Math.min(
        1,
        scrollY /
          Math.max(1, document.documentElement.scrollHeight - innerHeight),
      ) +
      ")");
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  update();
}
