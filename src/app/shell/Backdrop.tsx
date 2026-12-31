/** What the glass lies on: the mark, very large and wide open, as two tubes. Light travels
 *  down in them to the request. Only transforms move, so the page is not painted again. */
export function Backdrop() {
  return (
    <div className="wall" aria-hidden="true">
      <div className="vee">
        <div className="tube right">
          <i />
        </div>
        <div className="tube left">
          <i />
        </div>
      </div>
      {/* `light.ts` puts one filter for each pane here. */}
      <svg width="0" height="0" id="lenses" />
    </div>
  );
}
