# Versions

- **4.0.0** – New structure. Three tabs: ברוכים הבאים · המאפייה · מדריכים.
  - "המאפייה" is one status screen with the same layout in every state (no bake, planned, needs you now, working by itself, done): status card, five-stage bar, what's next, actions, and previous bakes.
  - A new bake starts with the recipe ("אישור המתכון"), then the times: a 3–4 day calendar showing when you need to be home. No questions about work or sleep: the planner assumes a quiet night (23:00–07:00), offers a first oven time that keeps every step out of it, and rearranges fridge time and feeding ratio by itself when it can.
  - At the end of a bake: how it came out, a photo (shrunk and kept only on the phone) and notes for next time. Previous bakes keep them, with "לאפות שוב".
  - Opening the app goes to the status screen, one tap from baking mode. Bakes in progress from 3.x keep working.
- **3.5.2** – The "add to home screen" card also appears on the welcome page.
- **3.5.1** – Updates reach installed apps right away: the site checks the server on every open (saved copy only offline), new versions reload the screen by themselves, and the app checks again whenever it comes back to the screen.
- **3.5.0** – "ברוכים הבאים" is its own tab (first on the right), opened by default on the first visit; removed from the guides list.
- **3.4.0** – Welcome page ("על המחשבון"): what the site is, how it works and the principles. Shown once on the first visit and kept first in the guides. Beta label, beta note and version number moved there. The WhatsApp message now includes the version.
- **3.3.0** – All site texts moved to one file (`js/texts.js`) so they can be edited in a Google Doc and brought back with `tools/texts-import.mjs`. No visible change.
- **3.2.0** – Friendly rounded amounts (to the nearest 5 g, e.g. 90 instead of 92). Version number at the bottom of every page.
- **3.1.0** – First user feedback: equipment sizes, oven thermometer, mixer option, fridge-space reminder, explained final feeding and ratios, glossary, back button fixes, stronger contrast and larger text, read aloud in baking mode, tablet layout.
- **3.0.1** – WhatsApp link by username instead of a phone number.
- **3.0.0** – New navigation: bottom tabs, one question per screen, guides tab and new guides.
- **2.0.1** – "Why?" in baking mode as a quiet link with an arrow.
- **2.0.0** – Aimed at first-time bakers: water levels, baking mode, locked active bake, photos, equipment and starter guides, offline support.
- **1.0.0** – First version.
