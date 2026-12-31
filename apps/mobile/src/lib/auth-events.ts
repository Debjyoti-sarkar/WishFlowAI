// Decoupled signal for "the session no longer maps to a live account" (avoids import cycles API ⇄ bootstrap).
type Handler = () => void;
let handler: Handler | null = null;
export const onSessionInvalid = (h: Handler) => { handler = h; };
export const reportSessionInvalid = () => handler?.();
