// One clock for the whole app, so the demo can swap in a pretend one.
let pretend = null;

export const now = () => (pretend ? pretend() : Date.now());
export const usePretendClock = fn => { pretend = fn; };
