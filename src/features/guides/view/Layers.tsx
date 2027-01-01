/** The layers of the engine as plates seen from above. The shape of each says what it is: the modules are separate
 *  libraries, the database is outside. */
const LAYERS = [
  { shape: "face", name: "Python face", told: "Your app: it declares what it is" },
  { shape: "engine", name: "Engine", told: "Rust: network, routes, checks, answers" },
  { shape: "modules", name: "Modules", told: "Rust libraries of their own" },
  { shape: "outside", name: "Database", told: "And brokers and other services" },
];

export function Layers() {
  return (
    <figure className="layers" aria-label="The layers, from your app to the database">
      <ol>
        {LAYERS.map(({ shape, name, told }) => (
          <li key={shape}>
            <span className={"plate " + shape} aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="name">
              <b>{name}</b>
              <small>{told}</small>
            </span>
          </li>
        ))}
      </ol>
    </figure>
  );
}
