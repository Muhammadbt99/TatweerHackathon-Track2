// How a visit travels from a phone to a cafe's board. There are two ways, and the screens cannot
// tell them apart: the demo stays inside this browser, and a real visit goes through our server.
//
//   on the phone:  boards() → the places that can receive a visit     send(visit)    cancel(visit)
//                  follow({ id, came }) → the cafe marked a visit as here
//                  ownerNews(says) → what owners said about today: open, busy or closed
//   on the board:  watch({ show, lost, clock, said }) → stop          mark(key, came)   tell(status, note, at)
//
// Anything that goes wrong is an Error whose `why` is: nobody, offline, key, came or refused.
import { isDemo } from './store.js';
import { demoPost, roomPost } from './post-demo.js';
import { serverPost } from './post-server.js';

// The stage gives its phone and its board the same room, so two demos never mix.
const params = new URLSearchParams(location.search), room = params.get('room') ?? '';

// The example opened by itself (./?demo=1), not on the stage: "I'm coming" still works, with a link to the cafe's side.
export const isAlone = isDemo && !room && globalThis.parent === globalThis.window;

// `live`: the link in the stage's QR code, opened on somebody else's phone.
export const post = isDemo && params.has('live') ? roomPost(room) : isDemo ? demoPost(new BroadcastChannel(`liwa-demo-${room}`), undefined, isAlone) : serverPost();
