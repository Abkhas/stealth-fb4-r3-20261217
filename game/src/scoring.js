// The grade: S, A or B from the run's numbers (time against par, crowns kept, peak WARY, no
// alarm), with the medal each grade earns and the rows the ledger prints.

export const GRADES = ['S', 'A', 'B'];

/**
 * The grade of a finished run.
 * S: unseen and no alarm, under par, peaked below a quarter.
 * A: no alarm, finished within 1.6x par.
 * B: anything else that still escaped.
 */
export function gradeOf(run) {
  if (run.escaped && run.alarms === 0 && run.peakSeen < 25 && run.time <= run.par) return 'S';
  if (run.escaped && run.alarms === 0 && run.time <= run.par * 1.6) return 'A';
  return 'B';
}

/** The medal a grade earns (S and A and B all earn one; the count is what varies). */
export function medalOf(grade) {
  return grade === 'S' ? 'gold' : grade === 'A' ? 'silver' : 'bronze';
}

/**
 * The ledger's rows for a finished run: label and value, all numbers from the run itself.
 * `previous` is the saved record for this level, or null.
 */
export function ledgerRows(run, previous) {
  const rows = [
    ['GRADE', `${gradeOf(run)}  ·  ${medalOf(gradeOf(run))} medal`],
    ['TIME', `${run.time.toFixed(1)} s  ·  par ${run.par} s`],
    ['CROWNS', `${run.crowns} kept  ·  take $${run.take}`],
    ['PEAK WARY', `${run.peakSeen.toFixed(0)}%  ·  alarms ${run.alarms}`],
    ['TRICKS', `coin ${run.tricks.coin}  ·  brake ${run.tricks.brake}  ·  dash ${run.tricks.dash}`],
  ];
  if (previous) rows.push(['BEST BEFORE', `${previous.grade}  ·  ${previous.time.toFixed(1)} s`]);
  return rows;
}
