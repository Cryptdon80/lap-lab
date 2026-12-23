# LapLab

A benchmark lab for slow language optimisation, built as prep for Speed Demon II:
Golden Gate Grand Prix ($2,000 cash, 29 Jan to 1 Feb 2027, 18+, worldwide, free).

LapLab races the naive shape of a program against an optimised shape on identical
seeded synthetic data, timed live in the browser, across the four public tracks:
Ingest, Index, Join and Traverse. It includes a ban checker (no JIT, FFI, native
modules or subprocesses), a Grand Chelem planner for the four language bonus, lap
history and a copyable lap report.

## Honest status

This is a prep prototype, not an entry and not official timing. The browser runs
JavaScript for both shapes. Data is synthetic and smaller than race scale. The
0 to 100 score and mph are a planning model shaped like the public scoring.
Track specs and the repo template go public on 27 Jan 2027. Read them, confirm
eligibility and the config schema on speeddemon.dev, and race inside the window:
kickoff 29 Jan 15:00 UTC, chequered flag 1 Feb 15:00 UTC.

## Run it

Serve the folder over HTTP (ES modules do not load from file URLs in some browsers):

    python3 -m http.server 8000
    # open http://localhost:8000/  and  http://localhost:8000/?lap=1 for an auto lap

## Test it

    node tests.mjs

Nine tests: fast shapes must return the same answers as naive shapes, seeded data
must reproduce, banned language must be flagged, the score model must stay in bounds.

## Files

- index.html, styles.css, app.js: the interface. Hamburger becomes an X, menu words
  carry small arrows, modern SVG icons, 3D tilt stage, motion with reduced-motion respect.
- logic.mjs: pure algorithms and scoring, shared by the page and the tests.
- PROOF.md: implemented, sample and not-yet, in one page.
- screenshots/: desktop and mobile captures of the hero and a completed lap.

## Race plan this prep supports

1. On 27 Jan, read the real specs and replace synthetic shapes with the real data shapes.
2. Pick four languages for the Grand Chelem bonus shape, favouring runtimes the agent
   writes well under the bans (Lua, Perl, AWK, Tcl are the starting picks here).
3. Optimise one hot spot per push, verify output hash locally before pushing, since a
   failed push cuts speed.
4. Keep memory and code size in view. Time is not the whole score.
