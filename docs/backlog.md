# Backlog

What is open as of version 6.11.0 (16 December 2026). Update this file when an item is done or a new one comes up.

## Waiting for Amir

- **Design board comments.** Page `v611` on the design board (see `CLAUDE.md`) shows version 6.11 for Amir's review. When he says the comments are ready, read them, then summarize and propose fixes before building.
- **Texts not yet approved.** Hebrew texts added since 6.3.2 are proposals until Amir approves them. Each version's `CHANGELOG.md` entry quotes the new ones. The latest, from 6.11.0:
  - `wizard.sizeTitle` "גודל ככר", the title over the loaf sizes.
  - `wizard.togetherQ` "כמה ככרות נכנסות יחד לתנור?"
  - `wizard.rounds` "{n} סבבים בתנור · {d}" and `wizard.roundOne` "סבב אחד בתנור · {d}".
  - `act.bake.roundsOne` and `act.bake.roundsMany`, the oven card's lines on rounds: "{r} סבבים, ככר אחת בכל פעם." or "{r} סבבים, {k} ככרות בכל פעם.", then "הככרות שמחכות נשארות במקרר עד שמגיע תורן."

## Deferred

- **A real phone timer.** A web page can't set a reliable alarm on a locked phone. What we found:
  - Chrome opens only "browsable" intents, so a page can't open the phone's clock app.
  - Notification Triggers (scheduled local notifications) never shipped.
  - Web Push would work, but it needs a small server to send the push at the right time. Amir said "not now".
  - What the site does now: the timer button explains that a full app is coming and offers a calendar reminder. A Google Calendar link on Android can't set the reminder's alarm, so a hint line says to set it. The .ics download includes an alarm.
  - The plan is a native app with real alarms.
- **Push notifications with a server.** Deferred ("לא כרגע").
- **A native app.** It would bring real alarms. No decision on when.
- **Another icon for the "i" info button.** Amir wants to keep a small icon as a recurring motif, but none of the proposals so far was liked.
- **Visual clutter on the bake page.** Amounts were added to the steps that have them, and Amir found the result busy. Three proposals were made and none was chosen yet.
- **The texts Google Doc.** The export, import and doc-sync flow in the README is on hold until Amir says otherwise.
