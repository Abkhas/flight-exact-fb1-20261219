# NINTH BELL AIRLIFT — build rounds

## R1 — full playable loop

- Built the 9-sortie / 18-stage / 3-front campaign from data arrays, with 18 refits and 20 feats.
- Hand-drawn canvas world: sunset sky, karst parallax, teal sea and swell bands, whitecaps, storm wall with lightning, junks with lanterns, lighthouse beam, spray, prop blur, banking flying boat, cockpit frame, rain and wipers.
- Implemented flight model, ring threading, discipline ladder, priced BINGO FUEL / GO AROUND decisions, turnaround economy, 10 Hz touchdown recorder, landing grader, bounce/porpoise recovery, crash investigator and EVERYONE HOME debrief.
- Rendered the four 1024x640 shots and eye-check sheets at 768 / 384 / 192.

## R2 — fixes, leap and playtest

- LEAP C landing mastery: swell phase per lane, lane-light pitch, sink-energy damage (640 fpm → gear 17 / hull 29; 176 fpm → 0), continuous stability, GREASER/FIRM/HARD/BOUNCE/PORPOISE streak, recoverable bounce and porpoise, water-loop/float-dig crash numbers.
- Headless playtest: 53 checks, including a full 9-sortie autopilot campaign (9/9 rescued, 9 traces, positive landfall) and no-network scan.
- Browser smoke test: 20 checks, zero console errors, zero exceptions, no external requests.
- Eye-check fixes: right-panel label overlap, GO AROUND? title/subtitle fit, runway/downdraught spacing, turnaround quote clipping, debrief stamp/score overlap, recorder legend overlap, hangar board footer clipping, repair preview on healthy floats, real-campaign rings/ladder/fuel stats.

## R3 — polish and packaging

- Final polish on worn instruments, spray, lightning, rain slant, flare path and storm wall.
- Final four shots regenerated last from the final code; hash-distinct and under 256 KiB each.
- Fresh kit check, commit, bundle and push verification.
