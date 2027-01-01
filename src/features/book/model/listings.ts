/** The code of a chapter as numbered listings. The number and the file come from the build, never from the text. */
export type Listing = { file: string; mark?: "does not start" | "refused" };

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
      return `<figure class="listing${listing.mark ? " wrong" : ""}"><figcaption><span>${name}</span>${mark}</figcaption>${code}</figure>`;
    },
  );
  if (at !== listings.length) throw Error(`chapter ${chapter}: no code was found for the listing of ${listings[at].file}`);
  return made;
}
