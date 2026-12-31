# Listening in the gallery

Each printed number points to one stable ledger ID. The ordered list in `museum/dist/assets/guide/listening.js` is permanent. Append new entries only. Number 01 is the Hawk dial, 02 is jade, 03 is the eye, and 34 is the horse. A visitor can scan the code, tap the link in a digital card, or type the number into the exhibition’s gallery number field. Scanning opens the folio. Playback starts with a deliberate press.

The gallery uses its existing language selection and retains it on the visitor’s device. Each recording is a mono MP3 under `museum/dist/assets/guide/{ar,en}/` named for its ledger ID. The corresponding transcripts live together in listening.js. The visitor can change language mid-story. The clip starts over at the same object in the new language.

## Preview in Replit

Use a working branch of this repository. For an isolated preview of the static exhibition, run `python3 -m http.server 3000 --directory museum/dist` in a private development workspace. Open /exhibition/ in its preview. This command requires no application keys. Keep the existing Pages deployment in place.

## Acceptance checks for the next change

1. Open /exhibition/?watch=rolex-daytona-6263-quraysh-hawk in a fresh profile. Number 01 should open silently. Press the guide and verify the Arabic recording. Change to English and verify that only the English Hawk recording is playing. Close the folio and reload to check persistence.
2. Enter ٠٢, 03 and ۳۴ in the gallery number field. Confirm the green jade, eye and Arabian horse respectively. Reject 00 and 60. On 34, the simulated Ajman chime stops narration.
3. Use the three-piece route. Each new image must wait for the previous speech. The route ends on 03.
4. On WebGL hardware, enter the room and change language under the dome, at the sky and at an individual piece. Leaving the room stops narration. Check a narrow phone in portrait and landscape.
5. Keep releases on a review branch. Do not commit secrets or change hosting, catalogue attributions, or private owner data.
