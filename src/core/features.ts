/**
 * Ask Vecto (the chat, its guide and its functions) is hidden. `ASK_AI=on` when the
 * site is built, and at Vercel for the functions, brings it back.
 */
export const askAi = () => process.env.ASK_AI === "on";
