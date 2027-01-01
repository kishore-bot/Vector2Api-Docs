/** The rhythm of `content/releases.md` as data: what comes in each month, and how long a version is looked after. */
const NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export const YEAR = NAMES.map((name) => ({ name, features: name === "April" || name === "October" }));

export type Span = { from: number; months: number; told: string };
/** Months are counted from the first April shown. No version after the last is drawn: its end is not on the picture. */
export const VERSIONS: { name: string; all: Span; security?: Span }[] = [
  {
    name: "Released in April",
    all: { from: 0, months: 6, told: "April to October" },
    security: { from: 6, months: 6, told: "October to April" },
  },
  {
    name: "Released in October",
    all: { from: 6, months: 6, told: "October to April" },
    security: { from: 12, months: 6, told: "April to October" },
  },
  { name: "Released the April after", all: { from: 12, months: 6, told: "April to October" } },
];
