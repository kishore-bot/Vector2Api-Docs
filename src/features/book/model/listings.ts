/** The code of a chapter as numbered listings. The number and the file come from the build, never from the text. */
export type Listing = { file: string; mark?: "does not start" | "refused"; changed?: number[] };

/** The numbers of the lines of `after` that are new since `before`, counted from 0. Nothing when there is no `before`,
 *  or when so much is new that marking it would say nothing. */
export function changed(before: string | undefined, after: string) {
  if (before === undefined) return [];
  const [a, b] = [before.split("\n"), after.replace(/\n$/, "").split("\n")];
  // The longest run of lines that both have, in order: what is not in it is new.
  const long = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--) long[i][j] = a[i] === b[j] ? long[i + 1][j + 1] + 1 : Math.max(long[i + 1][j], long[i][j + 1]);
  const fresh: number[] = [];
  for (let i = 0, j = 0; j < b.length; ) {
    if (i < a.length && a[i] === b[j]) (i++, j++);
    else if (i < a.length && long[i + 1][j] >= long[i][j + 1]) i++;
    else (b[j].trim() && fresh.push(j), j++);
  }
  return fresh.length > 0.7 * b.filter((line) => line.trim()).length ? [] : fresh;
}

/** A file in a chapter is a line with its name, followed by its code: both become one figure with a caption. */
export function captions(article: string, chapter: string, listings: Listing[]) {
  let at = 0;
  const made = article.replace(
    /<p><code>([^<]+)<\/code>(, lines \d+ to \d+)?<\/p>\s*(<div class="code[\s\S]*?<\/pre><\/div>)/g,
    (all, file: string, lines = "", code: string) => {
      const listing = listings[at];
      if (listing?.file !== file) return all;
      at++;
      const mark = listing.mark ? `<em>${listing.mark}</em>` : "";
      const name = `Listing ${chapter}-${at}: <code>${file}</code>${lines}`;
      const lit = (listing.changed ?? []).map((n) => `<i class="lit" style="--n:${n}" aria-hidden="true"></i>`).join("");
      return `<figure class="listing${listing.mark ? " wrong" : ""}"><figcaption><span>${name}</span>${mark}</figcaption>${code.replace(/<pre[^>]*>/, "$&" + lit)}</figure>`;
    },
  );
  if (at !== listings.length) throw Error(`chapter ${chapter}: no code was found for the listing of ${listings[at].file}`);
  return made;
}
