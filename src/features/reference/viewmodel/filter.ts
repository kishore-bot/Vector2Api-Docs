/** Which symbols fit the text, and the line that says how many. */
export function filterSymbols(symbols: string[], text: string) {
  const wanted = text.toLowerCase().trim();
  const shown = symbols.map((one) => one.toLowerCase().includes(wanted));
  const n = shown.filter(Boolean).length;
  const count = n
    ? n + " matching " + (n === 1 ? "symbol" : "symbols")
    : "No matches. Try a shorter term.";
  return { shown, count };
}
