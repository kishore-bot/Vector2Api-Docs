import { DemoViewModel } from "../viewmodel/demo";

export function bindDemo(demo = new DemoViewModel()) {
  const form = document.querySelector<HTMLFormElement>("#demo");
  if (!form) return;
  const route = form.querySelector("select")!,
    order = form.querySelector("input")!,
    answer = document.querySelector(".answer")!;
  route.onchange = () => demo.choose(route.value);
  form.onsubmit = (e) => {
    e.preventDefault();
    answer.classList.remove("live");
    requestAnimationFrame(() => answer.classList.add("live"));
    demo.send(order.valueAsNumber);
  };
  demo.route.watch((route) => {
    order.disabled = route === "list";
    order.parentElement!.hidden = order.disabled;
  });
  demo.answer.watch((given) => {
    if (!given) return;
    answer.querySelector("strong")!.textContent = given.status;
    answer.querySelector("pre")!.textContent = given.body;
  });
}
