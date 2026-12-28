/**
 * Ask Vecto: the chat, its guide and its functions. `ASK_AI=off` when the site is
 * built, and at Vercel for the functions, hides it.
 */
export const askAi = () => process.env.ASK_AI !== "off";
