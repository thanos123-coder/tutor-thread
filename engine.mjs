function ok(test, message) {
  if (!test) throw new Error(message);
}
function label(value, field) {
  ok(
    typeof value === "string" &&
      value.trim() === value &&
      value.length > 0 &&
      value.length <= 120 &&
      !/[|\u0000-\u001f]/.test(value),
    field + " must be a nonblank label of at most 120 characters, without edge spaces or pipes",
  );
}
function whole(value, field, min = 0, max = 1000000) {
  ok(
    Number.isSafeInteger(value) && value >= min && value <= max,
    field + " must be a whole number between " + min + " and " + max,
  );
}
function rows(data, table, fields, max, min = 0) {
  ok(
    Array.isArray(data) && data.length >= min && data.length <= max,
    table + " requires " + min + " to " + max + " rows",
  );
  let seen = new Set();
  for (const line of data) {
    for (const name of fields) label(line[name], table + "." + name);
    const id = fields.map((f) => line[f]).join("|");
    ok(!seen.has(id), "Duplicate " + table + " key " + id);
    seen.add(id);
  }
}
function list(text, field, optional = false, max = 100) {
  if (optional && text === "") return [];
  ok(typeof text === "string" && text.length <= max * 124, field + " list is too long");
  const tokens = text.split("|").map((x) => x.trim());
  ok(tokens.length <= max, field + " allows " + max + " entries");
  for (const token of tokens) label(token, field);
  ok(new Set(tokens).size === tokens.length, "Duplicate entry in " + field);
  return tokens;
}

export const example = {
  groups: [
    { group: "Lime", subject: "Reading", regular: "Ash", slots: "W1-Mon|W2-Mon|W3-Mon" },
    { group: "Pine", subject: "Writing", regular: "Cam", slots: "W1-Mon|W2-Mon" },
  ],
  tutors: [
    { tutor: "Ash", subjects: "Reading", available: "W1-Mon|W3-Mon", capacity: 2 },
    { tutor: "Bo", subjects: "Reading|Writing", available: "W1-Mon|W2-Mon|W3-Mon", capacity: 3 },
    { tutor: "Cam", subjects: "Writing", available: "W2-Mon", capacity: 1 },
  ],
};
export function analyze({ groups, tutors }) {
  rows(groups, "groups", ["group"], 200, 1);
  rows(tutors, "tutors", ["tutor"], 200);
  const staff = tutors.map((t) => {
    whole(t.capacity, "capacity");
    return {
      ...t,
      skills: new Set(list(t.subjects, "subjects")),
      times: new Set(list(t.available, "available", true)),
    };
  });
  const series = groups.map((g) => {
    label(g.subject, "subject");
    ok(g.regular === "" || staff.some((t) => t.tutor === g.regular), "Unknown regular tutor for " + g.group);
    return { ...g, times: list(g.slots, "slots") };
  });
  const assignments = [],
    summary = [],
    gaps = [];
  for (const policy of ["Continuity", "Individual"]) {
    const roster = staff.map((t) => ({ ...t, booked: new Set() }));
    for (const g of series) {
      const qualified = roster.filter((t) => t.skills.has(g.subject));
      const regular = qualified.find((t) => t.tutor === g.regular);
      const fits = (t, slots) =>
        t &&
        t.booked.size + slots.length <= t.capacity &&
        slots.every((slot) => t.times.has(slot) && !t.booked.has(slot));
      const fixed =
        policy === "Continuity"
          ? fits(regular, g.times)
            ? regular
            : qualified.find((t) => fits(t, g.times))
          : null;
      // Record the constraint before individual bookings consume more capacity.
      const fallback = policy === "Continuity" && !fixed;
      const fallbackReason = !fallback
        ? ""
        : !qualified.length
          ? "No tutor covers the subject"
          : !qualified.some((t) => g.times.every((slot) => t.times.has(slot) && !t.booked.has(slot)))
            ? "No qualified tutor free at every meeting"
            : "Insufficient remaining capacity for the series";
      let previous = null,
        changes = 0,
        substitutions = 0,
        covered = 0;
      for (const slot of g.times) {
        const ready = (t) => fits(t, [slot]);
        const choice =
          fixed || (ready(regular) ? regular : ready(previous) ? previous : qualified.find(ready));
        if (!choice) {
          gaps.push({
            policy,
            group: g.group,
            slot,
            subject: g.subject,
            reason: qualified.length ? "No eligible time or capacity" : "No subject match",
          });
          continue;
        }
        choice.booked.add(slot);
        covered++;
        if (previous && choice !== previous) changes++;
        if (g.regular && choice.tutor !== g.regular) substitutions++;
        previous = choice;
        assignments.push({ policy, group: g.group, slot, tutor: choice.tutor, regular: g.regular });
      }
      summary.push({
        policy,
        group: g.group,
        fallback,
        fallbackReason,
        required: g.times.length,
        covered,
        unfilled: g.times.length - covered,
        changes,
        substitutions,
      });
    }
  }
  // Keep the two original policies intact. This is a working copy of continuity.
  const byGroup = new Map(series.map((g) => [g.group, { ...g, schedule: new Map() }]));
  const people = staff.map((t) => ({ ...t, booked: new Map() }));
  const person = new Map(people.map((t) => [t.tutor, t]));
  function book(g, slot, t) {
    const old = g.schedule.get(slot);
    if (old) old.booked.delete(slot);
    g.schedule.set(slot, t);
    t.booked.set(slot, g);
  }
  for (const a of assignments)
    if (a.policy === "Continuity") book(byGroup.get(a.group), a.slot, person.get(a.tutor));
  function metrics(g) {
    let changes = 0,
      substitutions = 0,
      previous;
    for (const slot of g.times) {
      const t = g.schedule.get(slot);
      if (!t) continue;
      if (previous && previous !== t) changes++;
      if (g.regular && t.tutor !== g.regular) substitutions++;
      previous = t;
    }
    return { changes, substitutions };
  }
  // Moving or inserting one booking affects only the transitions on either
  // side. Locate the nearest covered meetings once, even across earlier gaps.
  function adjacent(g, slot) {
    const i = g.times.indexOf(slot);
    let left = i - 1,
      right = i + 1;
    while (left >= 0 && !g.schedule.has(g.times[left])) left--;
    while (right < g.times.length && !g.schedule.has(g.times[right])) right++;
    return {
      before: g.times[left],
      after: g.times[right],
      l: g.schedule.get(g.times[left]),
      r: g.schedule.get(g.times[right]),
    };
  }
  const switches = (a, b) => (a && b && a !== b ? 1 : 0);
  const substitute = (g, t) => (g.regular && g.regular !== t.tutor ? 1 : 0);
  const spare = (t) => t.booked.size < t.capacity;
  const eligible = (t, g, slot) => t.skills.has(g.subject) && t.times.has(slot);
  const recoveries = [],
    revisedCalendar = [],
    revisedGroups = [];
  // Bound exceptional dense cases without limiting direct cover.
  const trialLimit = 2000000;
  let trials = 0;
  for (const gap of gaps) {
    if (gap.policy !== "Continuity") continue;
    const g = byGroup.get(gap.group),
      slot = gap.slot;
    const options = people.filter((t) => eligible(t, g, slot));
    let best,
      limited = false;
    const neighbors = adjacent(g, slot);
    function consider(t, other = null, moveSlot = "", receiver = null, around = null) {
      let { l, r } = neighbors;
      let changes = 0,
        substitutions = substitute(g, t);
      if (other) {
        changes =
          switches(around.l, receiver) +
          switches(receiver, around.r) -
          switches(around.l, t) -
          switches(t, around.r);
        substitutions += substitute(other, receiver) - substitute(other, t);
        // If both edits affect this group, insert against the revised neighbors.
        if (other === g && neighbors.before === moveSlot) l = receiver;
        if (other === g && neighbors.after === moveSlot) r = receiver;
      }
      changes += switches(l, t) + switches(t, r) - switches(l, r);
      if (!best || changes < best.changes || (changes === best.changes && substitutions < best.substitutions))
        best = { t, other, moveSlot, receiver, changes, substitutions };
    }
    for (const t of options) if (spare(t) && !t.booked.has(slot)) consider(t);
    if (!best && people.some(spare)) {
      search: for (const t of options) {
        // A timetable clash can only be fixed by moving that actual booking.
        const moves = t.booked.has(slot) ? [[slot, t.booked.get(slot)]] : t.booked;
        for (const [moveSlot, other] of moves) {
          let around;
          for (const receiver of people) {
            if (trials >= trialLimit) {
              limited = true;
              break search;
            }
            trials++;
            if (!spare(receiver) || receiver.booked.has(moveSlot) || !eligible(receiver, other, moveSlot))
              continue;
            around ??= adjacent(other, moveSlot);
            consider(t, other, moveSlot, receiver, around);
          }
        }
      }
    }
    if (limited && !best) {
      // A dense calendar should still recover simple timetable clashes after
      // the broader search budget runs out. Reuse subject lookups in this slot.
      const receivers = people.filter((t) => spare(t) && !t.booked.has(slot) && t.times.has(slot));
      const availableFor = new Map();
      for (const t of options) {
        const other = t.booked.get(slot);
        if (!other) continue;
        if (!availableFor.has(other.subject))
          availableFor.set(
            other.subject,
            receivers.find((r) => r.skills.has(other.subject)),
          );
        const receiver = availableFor.get(other.subject);
        if (receiver) {
          consider(t, other, slot, receiver, adjacent(other, slot));
          break;
        }
      }
    }
    if (best) {
      if (best.other) book(best.other, best.moveSlot, best.receiver);
      book(g, slot, best.t);
    }
    recoveries.push({
      group: g.group,
      slot,
      action: best
        ? best.other
          ? "Transfer then fill"
          : "Direct cover"
        : limited
          ? "Unresolved after limited search"
          : "No one-transfer fit",
      tutor: best?.t.tutor ?? "",
      transferGroup: best?.other?.group ?? "",
      transferSlot: best?.moveSlot ?? "",
      transferTo: best?.receiver?.tutor ?? "",
      switchChange: best?.changes ?? 0,
      substitutionChange: best?.substitutions ?? 0,
      search: limited
        ? "Reached 2000000 transfer checks, then direct and first same-slot cover only"
        : "Complete for permitted moves",
    });
  }
  for (const g of byGroup.values()) {
    const m = metrics(g);
    revisedGroups.push({
      group: g.group,
      covered: g.schedule.size,
      unfilled: g.times.length - g.schedule.size,
      ...m,
    });
    for (const slot of g.times) {
      const tutor = g.schedule.get(slot)?.tutor ?? "";
      revisedCalendar.push({ group: g.group, slot, tutor, covered: !!tutor, regular: g.regular });
    }
  }
  // Link both halves of each recovery to the completed timetable. An earlier
  // transfer describes a step, while a confirmation needs the final booking.
  const bookingChanges = [];
  const finalTutor = (group, slot) => byGroup.get(group)?.schedule.get(slot)?.tutor ?? "";
  for (const [i, r] of recoveries.entries()) {
    r.recovery = i + 1;
    r.finalTutor = finalTutor(r.group, r.slot);
    r.finalTransferTutor = finalTutor(r.transferGroup, r.transferSlot);
    if (!r.tutor) continue;
    if (r.transferGroup)
      bookingChanges.push({
        recovery: r.recovery,
        action: "Transfer",
        group: r.transferGroup,
        slot: r.transferSlot,
        previousTutor: r.tutor,
        proposedTutor: r.transferTo,
        finalTutor: r.finalTransferTutor,
      });
    bookingChanges.push({
      recovery: r.recovery,
      action: "Fill",
      group: r.group,
      slot: r.slot,
      previousTutor: "",
      proposedTutor: r.tutor,
      finalTutor: r.finalTutor,
    });
  }
  return { summary, assignments, gaps, recoveries, revisedCalendar, revisedGroups, bookingChanges };
}
