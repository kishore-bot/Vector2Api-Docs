/** Every chapter, one after the other. On paper each begins on a page of its own. */
export function Whole({ sheets, intro }: { sheets: { id: string; article: string }[]; intro: string }) {
  return (
    <div className="paper whole">
      <h1>Vector2API: the book</h1>
      <p>{intro}</p>
      <p>
        <a href="book.html">Back to the title page</a>. To make a PDF, print this page and choose “Save as PDF”.
      </p>
      {sheets.map(({ id, article }) => (
        <section key={id} className="sheet" id={id}>
          <article dangerouslySetInnerHTML={{ __html: article }} />
        </section>
      ))}
    </div>
  );
}
