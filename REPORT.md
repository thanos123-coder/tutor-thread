# Tutor Thread

Community operations · Product report · Version 0.2.0 · 15 December 2026

**Preserve a student group’s regular tutor when school timetable changes disrupt a weekly series.**

## Who would open it

As a tutoring coordinator facing a timetable change, compare keeping a group with one tutor against filling individual sessions. A regular tutor who can attend two of three sessions may yield to another qualified tutor available for all three.

## Recover a tutoring session

Lime can keep Bo for three reading meetings, but this leaves Pine without a writing tutor in week one. Tutor Thread also shows a fully individual timetable. Coordinators need to know whether a smaller revision can restore coverage while keeping most of Lime’s series intact.

Added a revised continuity calendar with direct cover and single-booking transfers.

Select `recoveries` in **Results**. Read transferGroup and transferTo before confirming the tutor for a recovered slot. Check the revisedCalendar and revisedGroups tables for final commitments, switches and substitutions.

**Worked example** — Moving Lime’s first meeting to Ash allows Bo to take Pine that week. Five meetings run and Lime changes tutors once.

## Research and comparison

* [National Student Support Accelerator · District playbook](https://nssa.stanford.edu/sites/default/files/High_Impact_Tutoring_District_Playbook.pdf#page=88) — The playbook asks whether each student will consistently see the same tutor and links that choice to relationship building. The number of tutor changes matters even when all meetings are staffed.

* [Google OR-Tools · Assignment as minimum cost flow](https://developers.google.com/optimization/flow/assignment_min_cost_flow) — The assignment example links workers and tasks through capacity-limited arcs. This separates who is eligible from how much work one person can accept.

A flow model can optimize a new assignment across the whole roster. Here the coordinator already has a provisional continuity schedule, so it is useful to show the effect of disturbing only one booked meeting for each gap.

## Design and verification for version 0.2

Build a revised continuity calendar and a change list. For each recovered meeting identify the tutor released, the colleague taking their other meeting and how that affects tutor changes and substitutions.

Start with continuity bookings. For each unfilled meeting try direct cover, then transfer one booking from a qualified tutor to another eligible tutor. If the tutor is already busy at that time, only that booking can move. Check both availability and total capacity. Prefer fewer switches and substitutions, apply the selected change and update calendars before continuing. Index bookings by tutor and slot to avoid scanning unrelated groups.

**Check this case** — In week one move Lime to Ash and use Bo for Pine. All five meetings run and Lime changes tutor once instead of twice under the individual rule. With Ash unavailable throughout, do not release Bo by dropping a booked meeting.

Processing order matters. One transfer cannot find longer chains. After two million transfer checks the plan flags limited searches, still testing direct and first available same-slot cover. A timetable cannot predict learning.

**Implementation limits** — Each recovery may move one booking. After two million transfer checks, the plan still tests direct cover and the first available same-slot transfer, and marks limited searches.

## Follow-up review

Added a confirmation list linking each recovery and any transferred meeting to the tutors in the finished calendar.

Use bookingChanges to contact the previous and final tutors for each affected group and slot. The recovery number links the two sides of a transfer.

**Regression case** — Moving Lime at X from Bo to Ash lets Bo cover Pine at Y. Both changes share recovery 1 and the unfilled Z meeting produces no confirmation.

Only changed bookings appear in the confirmation list. Check recoveries for remaining gaps and any limited transfer searches.

## Alternate example · Bo can cover two sessions

Reduce Bo’s capacity from three sessions to two. Continuity falls back to individual bookings, covering all five meetings with two tutor changes for Lime and one for Pine.

Choose **Compare examples** in the app. It sets the built-in example as a baseline, loads the alternate inputs and selects the `summary` result. Review the changed rows. Use Undo to return to the previous input or Restore example to start over.

**Review tip** — Check fallback groups before promising the same tutor throughout. A full schedule can still require a different tutor at each meeting.

## Why build a separate tool

Compare whole-series coverage against individual substitutions, respecting subject, tutor capacity and recurring session slots while counting changes of tutor.

Try that task with [tutorbookapp/tutorbook](https://github.com/tutorbookapp/tutorbook) or your existing workflow as a benchmark. Include preparation time in the comparison. The specific question is whether the resulting decision is useful enough to repeat.

The GitHub screen used two queries. [`tutor matching stars:>=1000`](https://github.com/search?type=repositories&q=tutor+matching+stars%3A%3E%3D1000) returned 0 of up to 12 leads. [`tutor matching in:name,description,topics stars:1..999`](https://github.com/search?type=repositories&q=tutor+matching+in%3Aname%2Cdescription%2Ctopics+stars%3A1..999) returned 5 of up to 5 leads. The counts include unrelated results and may change. The comparison project was selected separately. Similar work may exist elsewhere.

## What to bring

* **`groups`** — Use one row per group alias with subject, regular tutor alias or blank, and slots as a chronological list of unique session codes separated by |.

* **`tutors`** — Use a unique tutor alias, subjects and available slot codes separated by |, and capacity in whole group sessions for the period. Identical slot codes represent simultaneous meetings.

Start with one small case that you can check by hand. Keep identifiers as text where the example uses text, including leading zeroes. Use consistent units throughout a case. Replace sample tables together so that references stay meaningful. Use aliases for personal records. When possible, work on copies with sensitive columns removed.

## How the decision works

Run two plans from fresh calendars in group order. For continuity, reserve a qualified tutor who can take every session, preferring the regular tutor then input order. Otherwise use the individual rule. For individual sessions prefer the regular tutor, then the previous tutor, then the first eligible tutor. Deduct capacity and block simultaneous bookings. Count transitions between consecutive covered sessions and separately count absences from the regular pairing.

## What to do with the result

Compare coverage and changes in summary. Review assignments by policy, group and slot. Check gaps with teachers, then reorder groups to see whom a different priority helps.

Keep a baseline before changing assumptions. Compare the rows affected by a single change and retain the original input with the decision. A reviewer should be able to reproduce the conclusion and point to the records behind it.

## Data reference

Input headers and cell types follow the bundled example.

* **`groups`** — `group` (string), `subject` (string), `regular` (string), `slots` (string)

* **`tutors`** — `tutor` (string), `subjects` (string), `available` (string), `capacity` (number)

The counts below compare the original example with the alternate case, in that order. Columns are those observed in the two runs. Other inputs can reveal additional diagnostics.

* **`summary`** · 4 → 4 rows. `policy`, `group`, `fallback`, `fallbackReason`, `required`, `covered`, `unfilled`, `changes`, `substitutions`.

* **`assignments`** · 9 → 10 rows. `policy`, `group`, `slot`, `tutor`, `regular`.

* **`gaps`** · 1 → 0 rows. `policy`, `group`, `slot`, `subject`, `reason`.

* **`recoveries`** · 1 → 0 rows. `group`, `slot`, `action`, `tutor`, `transferGroup`, `transferSlot`, `transferTo`, `switchChange`, `substitutionChange`, `search`, `recovery`, `finalTutor`, `finalTransferTutor`.

* **`revisedCalendar`** · 5 → 5 rows. `group`, `slot`, `tutor`, `covered`, `regular`.

* **`revisedGroups`** · 2 → 2 rows. `group`, `covered`, `unfilled`, `changes`, `substitutions`.

* **`bookingChanges`** · 2 → 0 rows. `recovery`, `action`, `group`, `slot`, `previousTutor`, `proposedTutor`, `finalTutor`.

## Components and data flow

1. **Workspace.** An offline page opens with editable sample data. The table editor handles adding, duplicating and removing records. Whole-workspace JSON preserves data types and supports a repeatable handoff. Load a table from a matching CSV or paste cells copied from a spreadsheet. Use Match columns to map renamed headers, semicolon exports or tab-delimited data and skip unused columns. When pasting without a header, follow the displayed column order.
2. **Input checks.** The example defines table names, required columns and cell types. A shared validator rejects malformed records before the product rules run. The decision engine applies the domain rules above. Errors must leave the input available for correction.
3. **Calculation.** A standalone JavaScript module consumes the supplied records. It makes no calls to remote services. The same calculation powers the command line and the browser edition so the example can become an automated regression check.
4. **Review.** Output tables retain detail for inspection. Filter the rows to investigate a particular case. Select a result header to sort, reverse or reset its order. Set a baseline and review the added and removed rows before acting. An empty table may mean no matching evidence, so interpret it alongside the other results and the stated limitations.
5. **Handoff.** Save the source workspace separately from the result. JSON preserves the calculated values. A CSV supplies a single result table for a spreadsheet. Direct printing includes all result tables together, up to 10,000 rows, 60,000 cells and four million text characters. Larger cases need a file export. The plain-text and static HTML reports include every current output table with the limitations. HTML export supports up to 50,000 rows and 24 million characters of table body markup. Anyone receiving those files can read their contents.
6. **Recovery.** The browser works in memory. An explicit workspace download provides a checkpoint that survives closing the page. A file must fit within 8 MB in UTF-8. Oversized saves are blocked. Results have a separate conservative budget of 64 million UTF-16 code units for indented JSON, with a limit of eight million per value. Split calculations that exceed it. Store it privately. Edits to the working copy do not change the external source files.

## Boundaries and failure modes

The order affects later groups. Session codes must include a date or week when times recur. Subject labels need a consistent spelling.

## Acceptance cases

A fully available substitute gives a continuous three-session series. A tutor with capacity two can never receive a third session or two simultaneous groups.

Also check a malformed import, compare a repeated run with identical data and verify the saved result independently of screen formatting. Treat the cases above as a test specification. The automated test files define the checks actually run.

Product checks in `engine.test.mjs` include the following cases.

* Continuity avoids two switches at the expense of another group
* A capacity of two blocks a third booking
* Simultaneous groups cannot book one tutor twice
* Unknown regular is rejected
* Replaying an exported workspace preserves the original rows and result
* Continuity fallback explains capacity, time or missing subjects before assignment
* One handoff restores Pine and limits Lime to one switch
* A missing relief tutor never deletes a booking
* A capacity-only transfer across different slots respects calendars and loads
* Dense schedules still test first available same-slot cover after the transfer budget
* Link a capacity transfer and the recovered meeting to their final tutors

## Pilot before broader release

Replay a term disruption and compare missed sessions and tutor changes against the schedule staff actually issued.

Record setup time as well as time spent interpreting results. Ask a second person to work from the export without coaching. If the incumbent catches the same issues faster or the preparation cost exceeds the benefit, revisit the workflow before promotion. No pilot, adoption figure or future star count is implied.
