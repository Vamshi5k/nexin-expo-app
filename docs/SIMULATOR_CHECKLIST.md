# Charging simulator checklist

A manual end-to-end run against the dev backend's OCPP simulator (charger `Kalpa_60KW_01`,
Connector 1). Run it on a development build: only those can start a session
(`START_CHARGING_ENABLED`), and only those log the charging protocol to Metro.

## Before you start

- `.env.local` holds `TEST_PHONE` (and `TEST_OTP` if the dev OTP is fixed). The app never reads
  them; they are only for logging in by hand. Never commit the file (`.env*` is ignored).
- Log in with the test account and make sure its wallet covers the amount you will charge.
- Keep the Metro terminal open. Every charging line starts with `[charging]`:
  - `[charging] socket connected` / `disconnected` / `error`
  - `[charging] socket -> join` with the room
  - `[charging] socket <- <event>` with the payload the server sent
  - `[charging] start -> <chargerId>` with the body, then `[charging] start <- <status>` with
    the response
- After the run, copy the payloads and responses into OPEN_QUESTIONS #27, #34 and #35.

## Steps

Mark each one pass or fail and paste the matching `[charging]` lines.

### Available now (steps 1 to 3)

1. **Live connector status.** Open Station Details > Kalpa_60KW_01 > Connector 1. Plug or unplug
   on the simulator. Expected: `socket <- status`, and the connector pill updates without a
   pull to refresh.
2. **Start.** With the simulator connector in Preparing, pick an amount and tap Pay & start.
   Expected: `start ->` and `start <- 200` with a session id, the sheet shows "Waiting for the
   charger" with a countdown, then `socket <- StartTransaction` and "Charging started".
3. **Start rejected.** Start with the simulator charger offline (or the cable out, if the
   backend refuses that). Expected: "Couldn't start charging" with the server's message; Try
   again sends one more start.
4. **No answer.** Accept the start on the simulator but never send StartTransaction. Expected:
   after 90 s "The charger hasn't responded"; Keep waiting waits another 90 s without a second
   `start ->` line.
5. **Each tab.** Repeat step 2 once from the Energy tab and once from the Battery % tab (DC
   only). Expected: the `start ->` body has the kWh, and on Battery % a `percentage`.

6. **Active Charging.** After "Waiting for the charger", the app opens Active Charging on its
   own. Expected: the station in the header, a Charging chip, the ring (battery % on DC, else
   kWh), the timer ticking, "Amount so far", and `[charging] session <id> <-` lines.
7. **Live updates.** `socket <- meterValue` lines, and kWh, amount and battery % move without a
   pull to refresh. With the socket down the footer says live updates are paused and the
   screen still reloads every 15 s.

### Stop and after (Session Summary comes with step 5; until then Done goes to the map)

8. **Stop from the app.** Stop charging > Stop now. Expected: `stop ->`, `stop <- 200`, the
   button shows Stopping…, `socket <- StopTransaction`, then "Session completed" with Done. If it
   takes over 60 s: "Still stopping" with Try again (note the timing in #38).
9. **Stop from the charger.** Stop on the simulator. Expected: a "Charging stopped" toast and
   "Session completed" on its own, no Stop button; paste what `StopTransaction` carried.
10. **Limit reached.** Start with a small amount (or kWh) and let it run out. Expected: the
    session ends by itself; note what `StopTransaction` carries.
11. **App killed mid-session.** Kill the app while charging and reopen it. Expected:
    `[charging] running <-` with the session, the "Charging in progress" bar above the tab bar
    on every tab (and at the bottom of Station Details, History and similar screens), and the
    bar opens Active Charging with the live session.
12. **Network off and on.** During a session turn the emulator's network off for ~30 s, then on.
    Expected: `socket disconnected`, then `socket connected` with the rooms joined again, and
    live updates continue.
13. **Logout while charging.** Expected: `socket disconnected`; logging back in shows the running
    session again.
