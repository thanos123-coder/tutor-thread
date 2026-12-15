# Tutor Thread

Preserve a student group’s regular tutor when school timetable changes disrupt a weekly series.

As a tutoring coordinator facing a timetable change, compare keeping a group with one tutor against filling individual sessions. A regular tutor who can attend two of three sessions may yield to another qualified tutor available for all three.

## Recover a tutoring session

Added a revised continuity calendar with direct cover and single-booking transfers. Moving Lime’s first meeting to Ash allows Bo to take Pine that week. Five meetings run and Lime changes tutors once.

Added a confirmation list linking each recovery and any transferred meeting to the tutors in the finished calendar.

![Tutor Thread offline decision workspace](preview.png)

## Try it locally

Download and extract the source. Open [index.html](index.html) directly in a modern desktop browser. The example runs immediately. It needs no account, server or package installation.

1. Choose **Set baseline** below the inputs. Change one value in the sample and press **Calculate**. Compare the rows in each result tab.
2. Use **Open JSON** for a whole case, or replace individual tables with **Import CSV**. Choose **Paste cells** for tab-separated rows copied from a spreadsheet. Use the displayed headers or uncheck the header box and keep the exact order. The arrow buttons move rows when sequence or tie-breaking matters. Export CSV headers from the selected input tab. Match the displayed column names and the example’s cell types. Boolean fields use true or false. An imported table replaces the whole active table.
3. If your headers differ, choose **Match columns**. Load a comma, tab or semicolon file. Assign each field once using the preview of the first row. Extra columns are ignored. Press **Replace table** to apply the mapping. Undo and Redo step through up to twelve edits.
4. Save a workspace before closing the page. A results download contains computed tables only. Use JSON for exact values, or filter a table and export matches as CSV. Formula-like text in CSV receives a protective apostrophe. Direct printing includes all result tables up to 10,000 rows, 60,000 cells and four million text characters. Use a file export for larger runs.

## Read the decision

Select `recoveries` in Results. Read transferGroup and transferTo before confirming the tutor for a recovered slot. Check the revisedCalendar and revisedGroups tables for final commitments, switches and substitutions.

Use bookingChanges to contact the previous and final tutors for each affected group and slot. The recovery number links the two sides of a transfer.

Each recovery may move one booking. After two million transfer checks, the plan still tests direct cover and the first available same-slot transfer, and marks limited searches. Only changed bookings appear in the confirmation list. Check recoveries for remaining gaps and any limited transfer searches.

Click a result header once to sort, again to reverse, and a third time to restore the calculated order. With a baseline set, use the row menu to inspect additions, removals or the previous table. CSV exports follow the selected view and include matches across all pages. **Save HTML report** writes a script-free, printable copy of the complete current results, up to 50,000 rows and 24 million characters of table body markup. Results can contain private values. Check the report before sharing.

## Compare two cases

**Bo can cover two sessions** — Reduce Bo’s capacity from three sessions to two. Continuity falls back to individual bookings, covering all five meetings with two tutor changes for Lime and one for Pine.

Choose **Compare examples** to load the second case and inspect `summary`. The [scenario file](scenario.json) includes the changed input and expected rows. **Undo** brings your previous input back. **Start blank** clears all tables and removes the baseline. For a printable handoff choose **Save text report**. The report includes all results and limits. It can contain private information.

Check fallback groups before promising the same tutor throughout. A full schedule can still require a different tutor at each meeting.

## Input reference

- **`groups`** · Use one row per group alias with subject, regular tutor alias or blank, and slots as a chronological list of unique session codes separated by |.
  
  Headers — `group`, `subject`, `regular`, `slots`
- **`tutors`** · Use a unique tutor alias, subjects and available slot codes separated by |, and capacity in whole group sessions for the period. Identical slot codes represent simultaneous meetings.
  
  Headers — `tutor`, `subjects`, `available`, `capacity`

The shared reader accepts up to 20,000 rows per table and 20,000 characters per text field. Imports and saved workspaces are limited to 8,000,000 bytes in UTF-8. Use a smaller case if a save fails. Results have a separate conservative limit of 64 million UTF-16 code units of indented JSON, with up to eight million per value. Product limits may be tighter. Start from [example.json](example.json). Keep personal data outside this repository.

## Example result

- `summary` · 4 sample rows
- `assignments` · 9 sample rows
- `gaps` · 1 sample rows
- `recoveries` · 1 sample rows
- `revisedCalendar` · 5 sample rows
- `revisedGroups` · 2 sample rows
- `bookingChanges` · 2 sample rows

First row of `recoveries` from the included example

```json
{
  "group": "Pine",
  "slot": "W1-Mon",
  "action": "Transfer then fill",
  "tutor": "Bo",
  "transferGroup": "Lime",
  "transferSlot": "W1-Mon",
  "transferTo": "Ash",
  "switchChange": 2,
  "substitutionChange": 0,
  "search": "Complete for permitted moves",
  "recovery": 1,
  "finalTutor": "Bo",
  "finalTransferTutor": "Ash"
}
```

Compare coverage and changes in summary. Review assignments by policy, group and slot. Check gaps with teachers, then reorder groups to see whom a different priority helps.

## Command line

Node.js 22 or newer is sufficient. There are no package dependencies.

```sh
node cli.mjs example.json
node cli.mjs --scenario --text
node cli.mjs --demo --csv recoveries
node cli.mjs --scenario --compare --demo
node cli.mjs --demo --html > results.html
node cli.mjs --example > my-case.json
node cli.mjs my-case.json --replace groups=records.csv
npm test
```

Use `node cli.mjs revised.json --compare original.json` for row differences between saved cases. The last data command expects your own matching CSV file. Substitute `-` for the workspace path to read JSON from standard input. Use `--scenario --input` for the alternate workspace. Add `--input` to save a type-checked combined input instead of the results. For an optional local command, run `npm install --global .` in a trusted, extracted copy and use `tutor-thread --demo`. Remove it with `npm uninstall --global tutor-thread`.

## Method and limits

Run two plans from fresh calendars in group order. For continuity, reserve a qualified tutor who can take every session, preferring the regular tutor then input order. Otherwise use the individual rule. For individual sessions prefer the regular tutor, then the previous tutor, then the first eligible tutor. Deduct capacity and block simultaneous bookings. Count transitions between consecutive covered sessions and separately count absences from the regular pairing.

The order affects later groups. Session codes must include a date or week when times recur. Subject labels need a consistent spelling.

Read the [product report](REPORT.md) for examples, adjacent projects and acceptance cases. This is an early local release. Validate recommendations independently.

## Development

Edit the decision logic in engine.mjs. The workspace module handles types, CSV and result validation. The CLI and standalone page share that calculation. Regenerate index.html and example.json with `npm run build`. The tests check generated artifacts and calculation behavior.

[Contributing](CONTRIBUTING.md) · [Conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md) · [Support](SUPPORT.md) · [MIT license](LICENSE)
