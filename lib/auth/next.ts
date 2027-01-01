/** Only an address on this site is a valid place to go after signing in. */
export const safeNext = (v: string | undefined, fallback: string) => (v && /^\/(?![/\\])[^\\\s]*$/.test(v) ? v : fallback);
