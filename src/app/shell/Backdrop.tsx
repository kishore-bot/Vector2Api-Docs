/** How the edge of a pane bends what lies behind it: red moves sideways, blue up and down,
 *  and the grey middle moves nothing. Stretched over each pane. */
const lens =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" preserveAspectRatio="none">' +
      '<linearGradient id="x"><stop stop-color="#f00"/><stop offset="1" stop-color="#000"/></linearGradient>' +
      '<linearGradient id="y" x2="0" y2="1"><stop stop-color="#00f"/><stop offset="1" stop-color="#000"/></linearGradient>' +
      '<filter id="soft"><feGaussianBlur stdDeviation="7"/></filter>' +
      '<path fill="#000" d="M0 0h200v200H0z"/><path fill="url(#x)" d="M0 0h200v200H0z"/>' +
      '<path fill="url(#y)" style="mix-blend-mode:screen" d="M0 0h200v200H0z"/>' +
      '<rect x="12" y="12" width="176" height="176" rx="18" fill="#808080" filter="url(#soft)"/></svg>',
  );

/** The picture that the glass lies on: the mark, very large and wide open, as two tubes of
 *  light. The words of the start page stand between them. */
export function Backdrop() {
  return (
    <svg className="wall" viewBox="0 0 24 24" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <defs>
        {/* Across each bar, so that it looks round. */}
        <linearGradient id="tube-left" gradientUnits="userSpaceOnUse" x1="3.58" y1="11.82" x2="8.52" y2="9.18">
          <stop className="shade0" />
          <stop className="shade1" offset=".22" />
          <stop className="shade2" offset=".38" />
          <stop className="shade2" offset=".44" />
          <stop className="shade3" offset=".78" />
          <stop className="shade4" offset="1" />
        </linearGradient>
        <linearGradient id="tube-right" gradientUnits="userSpaceOnUse" x1="15.48" y1="9.18" x2="20.42" y2="11.82">
          <stop className="shade4" />
          <stop className="shade3" offset=".22" />
          <stop className="shade2" offset=".56" />
          <stop className="shade2" offset=".62" />
          <stop className="shade1" offset=".78" />
          <stop className="shade0" offset="1" />
        </linearGradient>
        <filter id="lens" x="0" y="0" width="1" height="1" primitiveUnits="objectBoundingBox" colorInterpolationFilters="sRGB">
          <feImage href={lens} x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="map" />
          <feDisplacementMap in="SourceGraphic" in2="map" scale=".11" xChannelSelector="R" yChannelSelector="B" />
        </filter>
      </defs>
      <g fill="none" strokeWidth="5.6" strokeLinecap="round">
        <path d="M22.5 2 13.4 19" stroke="url(#tube-right)" />
        <path d="M1.5 2 10.6 19" stroke="url(#tube-left)" />
      </g>
    </svg>
  );
}
