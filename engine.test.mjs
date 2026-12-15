import { test } from "node:test";
import assert from "node:assert/strict";
import { example, analyze } from "./engine.mjs";

test("continuity avoids two switches at the expense of another group", () => {
  const r = analyze(example);
  assert.deepEqual(
    r.summary.map((x) => x.changes),
    [0, 0, 2, 1],
  );
  assert.equal(r.gaps[0].group, "Pine");
  assert.equal(r.gaps.length, 1);
  assert.equal(r.summary[0].substitutions, 3);
});
test("a capacity of two blocks a third booking", () => {
  const x = structuredClone(example);
  x.tutors[1].capacity = 2;
  assert.equal(analyze(x).summary[0].changes, 2);
});
test("simultaneous groups cannot book one tutor twice", () => {
  const x = structuredClone(example);
  x.groups = [x.groups[0], { ...x.groups[0], group: "Maple" }];
  const r = analyze(x);
  assert.equal(r.gaps.length, 2);
  assert.ok(r.gaps.every((g) => g.slot === "W2-Mon"));
});
test("unknown regular is rejected", () =>
  assert.throws(() => analyze({ ...example, tutors: [] }), /Unknown regular/));

test("replaying an exported workspace preserves the original rows and result", () => {
  const copy = structuredClone(example);
  const first = analyze(copy);
  assert.deepEqual(copy, example);
  assert.deepEqual(analyze(JSON.parse(JSON.stringify(copy))), JSON.parse(JSON.stringify(first)));
});

test("Continuity fallback explains capacity, time or missing subjects before assignment", () => {
  const x = structuredClone(example);
  x.tutors[1].capacity = 2;
  const rows = analyze(x).summary;
  assert.equal(rows[0].fallback, true);
  assert.match(rows[0].fallbackReason, /capacity/);
  assert.equal(rows[2].fallback, false);
  x.tutors[1].available = "W1-Mon";
  assert.match(analyze(x).summary[0].fallbackReason, /free/);
  x.groups[0].subject = "Music";
  assert.match(analyze(x).summary[0].fallbackReason, /subject/);
});

test("One handoff restores Pine and limits Lime to one switch", () => {
  const r = analyze(example);
  const h = r.recoveries[0];
  assert.deepEqual(
    [h.group, h.tutor, h.transferGroup, h.transferSlot, h.transferTo],
    ["Pine", "Bo", "Lime", "W1-Mon", "Ash"],
  );
  assert.deepEqual(
    r.revisedGroups.map((x) => [x.covered, x.changes]),
    [
      [3, 1],
      [2, 1],
    ],
  );
  assert.equal(h.switchChange, 2);
  assert.equal(h.substitutionChange, 0);
});
test("A missing relief tutor never deletes a booking", () => {
  const x = structuredClone(example);
  x.tutors[0].available = "";
  const r = analyze(x);
  assert.equal(r.revisedGroups[1].unfilled, 1);
  assert.equal(r.revisedCalendar.filter((a) => a.tutor === "Bo").length, 3);
  assert.equal(r.recoveries[0].tutor, "");
});
test("A capacity-only transfer across different slots respects calendars and loads", () => {
  const x = structuredClone(example);
  x.groups[0].slots = "X";
  x.groups[1].slots = "Y";
  x.tutors[0].available = "X";
  x.groups[0].regular = "Bo";
  x.tutors[1].available = "X|Y";
  x.tutors[1].capacity = 1;
  x.tutors[2].available = "";
  const r = analyze(x);
  assert.deepEqual(
    r.revisedCalendar.map((a) => a.tutor),
    ["Ash", "Bo"],
  );
  for (const t of x.tutors) {
    const booked = r.revisedCalendar.filter((a) => a.tutor === t.tutor);
    assert.ok(booked.length <= t.capacity);
    assert.equal(new Set(booked.map((a) => a.slot)).size, booked.length);
    assert.ok(booked.every((a) => t.available.split("|").includes(a.slot)));
  }
});

test("Dense schedules still test first available same-slot cover after the transfer budget", () => {
  const slots = Array.from({ length: 8 }, (_, i) => "S" + i).join("|");
  const groups = Array.from({ length: 150 }, (_, i) => ({
    group: "G" + i,
    subject: i < 75 ? "Art" : "Math",
    regular: "",
    slots,
  }));
  const tutors = Array.from({ length: 150 }, (_, i) => ({
    tutor: "T" + i,
    subjects: i < 75 ? "Art|Math" : "Art",
    available: slots,
    capacity: 8,
  }));
  const r = analyze({ groups, tutors });
  assert.ok(r.recoveries.some((c) => c.search.includes("first same-slot")));
  assert.ok(r.revisedCalendar.every((c) => c.covered));
  assert.equal(new Set(r.revisedCalendar.map((c) => JSON.stringify([c.slot, c.tutor]))).size, 1200);
});

test("Link a capacity transfer and the recovered meeting to their final tutors", () => {
  const groups = [
    { group: "Lime", subject: "Read", regular: "Bo", slots: "X" },
    { group: "Pine", subject: "Write", regular: "", slots: "Y|Z" },
  ];
  const tutors = [
    { tutor: "Bo", subjects: "Read|Write", available: "X|Y", capacity: 1 },
    { tutor: "Ash", subjects: "Read", available: "X", capacity: 1 },
  ];
  const r = analyze({ groups, tutors });
  assert.deepEqual(
    r.bookingChanges.map((c) => [c.recovery, c.group, c.slot, c.previousTutor, c.finalTutor]),
    [
      [1, "Lime", "X", "Bo", "Ash"],
      [1, "Pine", "Y", "", "Bo"],
    ],
  );
  assert.deepEqual(
    r.recoveries.map((c) => [c.finalTutor, c.finalTransferTutor]),
    [
      ["Bo", "Ash"],
      ["", ""],
    ],
  );
  for (const c of r.bookingChanges)
    assert.equal(c.finalTutor, r.revisedCalendar.find((t) => t.group === c.group && t.slot === c.slot).tutor);
});
