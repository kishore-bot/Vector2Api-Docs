/** The data of the simulation. Nothing is sent anywhere. */
const orders = [{ id: 1, item: "pen" }];
export type Answer = { status: string; body: string };
export function call(route: "get" | "list", id: number): Answer {
  const found = route === "list" ? orders : orders.find((one) => one.id === id);
  return found
    ? { status: "200 OK", body: JSON.stringify(found, null, 2) }
    : { status: "404 Not Found", body: "there is no order " + id };
}
