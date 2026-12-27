export const mark =
  "M0 5.5h7.8l3.7 6.2-3.75 6.9H7.5z M16.35 5.5h7.55L16 18.6H9.1z";
const sequence = (n: number) => Array.from({ length: n }, (_, i) => i);
function Glint({ x, y }: { x: number; y: number }) {
  return (
    <g className="flare" transform={"translate(" + x + " " + y + ")"}>
      <circle r="14" fill="white" filter="url(#blur)" />
      <path d="M-38 0Q-1 -1 0 -23Q1 -1 38 0Q1 1 0 23Q-1 1 -38 0" fill="white" />
    </g>
  );
}
export function Crystal() {
  return (
    <svg viewBox="0 0 800 540" aria-hidden="true" className="prism">
      <defs>
        <filter id="blur" x="-150%" y="-150%" width="400%" height="400%">
          <feGaussianBlur stdDeviation="10" />
        </filter>
        <radialGradient id="mist">
          <stop stopColor="#5161ff" stopOpacity=".58" />
          <stop offset=".56" stopColor="#5151ff" stopOpacity=".18" />
          <stop offset="1" stopColor="#6455ff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ray" x2="1" y2="0">
          <stop stopColor="#358afa" stopOpacity="0" />
          <stop offset=".32" stopColor="#40dbff" />
          <stop offset=".52" stopColor="#6782ff" />
          <stop offset=".77" stopColor="#be77ff" />
          <stop offset="1" stopColor="#a565ff" stopOpacity=".1" />
        </linearGradient>
        <linearGradient id="ice" x1=".1" x2=".76" y2=".94">
          <stop stopColor="#ebffff" />
          <stop offset=".055" stopColor="#91ebff" />
          <stop offset=".35" stopColor="#58a6ff" />
          <stop offset=".68" stopColor="#3454fb" />
          <stop offset=".9" stopColor="#1525a9" />
          <stop offset="1" stopColor="#86bfff" />
        </linearGradient>
        <linearGradient id="right" x1=".1" y1=".85" x2="1" y2=".18">
          <stop stopColor="#8081ff" />
          <stop offset=".18" stopColor="#3742e6" />
          <stop offset=".56" stopColor="#8284ff" />
          <stop offset=".85" stopColor="#c6adff" />
          <stop offset="1" stopColor="#f6dcff" />
        </linearGradient>
        <linearGradient id="depth" x1="0" x2=".2" y2="1">
          <stop stopColor="#fff" />
          <stop offset=".1" stopColor="#8e8dff" />
          <stop offset=".38" stopColor="#473acb" />
          <stop offset=".74" stopColor="#26289e" />
          <stop offset=".95" stopColor="#858aff" />
          <stop offset="1" stopColor="#d9e4ff" />
        </linearGradient>
        <linearGradient id="shine" x2=".7" y2=".7">
          <stop stopColor="#fff" stopOpacity="0" />
          <stop offset=".48" stopColor="#fff" stopOpacity=".04" />
          <stop offset=".5" stopColor="#fff" stopOpacity=".66" />
          <stop offset=".55" stopColor="#fff" stopOpacity=".24" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <path
          id="front"
          d="M190 145H331L395 262L326 391Z M473 145H615L473 391H339Z"
        />
        <clipPath id="cut">
          <use href="#front" />
        </clipPath>
      </defs>
      <ellipse fill="url(#mist)" cx="416" cy="275" rx="400" ry="270" />
      <g fill="none" stroke="url(#ray)">
        <g strokeWidth="2">
          <path className="beam" d="M-40 350 C170 148 437 616 845 74" />
          <path className="beam" d="M-40 425 C170 283 437 511 845 149" />
        </g>
        {sequence(44).map((i) => (
          <path
            key={i}
            opacity={0.13 + 0.24 * Math.sin(i * 0.095) ** 2}
            strokeWidth=".9"
            d={`M-40 ${290 + i * 5} C170 ${40 + i * 9} 437 ${700 - i * 7} 845 ${14 + i * 5}`}
          />
        ))}
        {sequence(18).map((i) => (
          <path
            key={i}
            opacity=".26"
            strokeWidth=".7"
            d={`M-60 ${500 - i * 3} Q365 ${250 - i * 10} 875 ${265 - i * 8}`}
          />
        ))}
      </g>
      {sequence(100).map((i) => (
        <circle
          key={i}
          cx={80 + ((i * 997) % 681)}
          cy={38 + ((i * i * 337) % 454)}
          r={i % 7 === 0 ? 1.5 : 0.75}
          fill={i % 2 ? "#e5d1ff" : "#a3edff"}
          opacity={0.12 + (i % 6) * 0.1}
        />
      ))}
      <g className="object">
        <g transform="rotate(-9 400 270)">
          <use
            href="#front"
            stroke="url(#ray)"
            fill="#5960ff"
            strokeWidth="15"
            filter="url(#blur)"
          />
          <path
            d="M190 145L226 121H368L431 238L395 262L331 145ZM473 145L507 121H650L615 145Z"
            fill="url(#ice)"
            stroke="#def8ff"
            strokeWidth="1.5"
          />
          <path
            d="M615 145L650 121L506 367L473 391Z M331 145L368 121L431 238L395 262Z"
            fill="url(#depth)"
            stroke="#c3c6ff"
            strokeWidth="1.5"
          />
          {sequence(10).map((i) => (
            <use
              key={i}
              href="#front"
              transform={`translate(${i * 3.4} ${-i * 2.35})`}
              stroke="#d7eaff"
              fill="none"
              opacity=".22"
            />
          ))}
          <use
            href="#front"
            fill="url(#ice)"
            stroke="#ccffff"
            strokeWidth="2"
          />
          <path d="M473 145H615L473 391H339Z" fill="url(#right)" />
          <g clipPath="url(#cut)">
            <path d="M181 136L305 182L326 392Z" fill="#dcffff" opacity=".33" />
            <path
              d="M195 147L325 159L394 262L313 192Z"
              fill="#efffff"
              opacity=".42"
            />
            <path d="M326 391L267 241L395 262Z" fill="#122ab2" opacity=".42" />
            <path
              d="M615 145L476 156L342 392L587 177Z"
              fill="#ededff"
              opacity=".18"
            />
            <path
              d="M615 145L457 377L340 391L473 391Z"
              fill="#202497"
              opacity=".56"
            />
            <path d="M339 391L503 283L474 390Z" fill="#4853da" opacity=".44" />
            <path
              d="M186 160L439 341L665 107L573 123L306 290Z"
              fill="url(#shine)"
            />
            {sequence(10).map((i) => (
              <path
                key={i}
                d={`M170 ${140 + i * 4} L329 ${380 - i * 2} L625 ${141 + i * 3}`}
                stroke="white"
                opacity=".17"
                fill="none"
              />
            ))}
            <path
              d="M200 151L327 150L389 262L326 380ZM477 151L605 150L470 386L348 386Z"
              fill="none"
              stroke="white"
              strokeWidth="2"
              opacity=".72"
            />
          </g>
          <use href="#front" fill="none" stroke="#fff" strokeWidth="1.4" />
          <Glint x={194} y={146} />
          <Glint x={577} y={145} />
          <Glint x={472} y={391} />
        </g>
      </g>
    </svg>
  );
}
export function Blueprint({ kind }: { kind: number }) {
  const diamond = "M12 37L60 13L108 37L60 61Z";
  return (
    <svg
      className="plan"
      viewBox="0 0 120 108"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinejoin="round"
    >
      {kind === 0
        ? [36, 18, 0].map((i) => (
            <g key={i} transform={"translate(0 " + i + ")"}>
              <path d={diamond} fill="currentColor" fillOpacity=".16" />
              <path d="M12 37V43L60 67L108 43V37M60 61V67" opacity=".8" />
            </g>
          ))
        : kind === 1
          ? [
              [60, 5],
              [34, 20],
              [86, 20],
              [60, 48],
            ].map(([x, y]) => (
              <g key={x + y} transform={`translate(${x} ${y})`}>
                <path d="M0 0L23 12V39L0 51L-23 39V12Z" fill="var(--panel)" />
                <path
                  d="M0 0L23 12L0 24L-23 12Z"
                  fill="currentColor"
                  fillOpacity=".3"
                />
                <path
                  d="M0 24V51L23 39V12Z"
                  fill="currentColor"
                  fillOpacity=".12"
                />
              </g>
            ))
          : [0, 13, 26].map((i) => (
              <g
                key={i}
                transform={`translate(${14 + i} ${41 + i * 0.37}) skewY(-25)`}
              >
                <rect width="66" height="56" rx="5" fill="var(--panel)" />
                <rect
                  width="66"
                  height="56"
                  rx="5"
                  fill="currentColor"
                  fillOpacity=".13"
                />
                <path d="M0 12H66M6 6H9M12 6H15M11 24L18 30L11 36M23 36H37" />
              </g>
            ))}
    </svg>
  );
}
