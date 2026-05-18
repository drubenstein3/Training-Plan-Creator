// Spreadsheet renderer: takes the structured JSON plan from Claude and
// produces an XLSX file buffer ready to send to the client.
//
// Uses SheetJS (xlsx package). Mirrors the structure of the existing
// Python-built plan: README, Weekly Template, Daily Log, Weekly Summary,
// Fueling Protocol, Phases & Checkpoints, Goals & Targets.
//
// The core trick: the LLM returns a 7-day template per phase. This file
// expands those templates across actual dates based on the phase ranges,
// producing one row per day in the Daily Log — exactly like the Python build.

import * as XLSX from 'xlsx';

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/**
 * Main entry point: takes a plan JSON and returns an XLSX buffer.
 * @param {Object} plan - Parsed JSON plan from Claude.
 * @returns {Buffer} - XLSX file as a Buffer.
 */
export function renderPlanToXlsx(plan) {
  const wb = XLSX.utils.book_new();

  appendReadmeSheet(wb, plan);
  appendWeeklyTemplateSheet(wb, plan);
  appendDailyLogSheet(wb, plan);
  appendPhasesSheet(wb, plan);
  appendFuelingSheet(wb, plan);
  appendGoalsSheet(wb, plan);

  // Write to a binary buffer
  const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  return buffer;
}

// ---------- helpers ----------

function dateRange(startStr, endStr) {
  // Inclusive list of YYYY-MM-DD strings from start to end.
  const dates = [];
  const start = new Date(startStr + 'T00:00:00');
  const end = new Date(endStr + 'T00:00:00');
  const cur = new Date(start);
  while (cur <= end) {
    dates.push(cur.toISOString().slice(0, 10));
    cur.setDate(cur.getDate() + 1);
  }
  return dates;
}

function dayOfWeekIndex(dateStr) {
  // 0=Mon, 6=Sun (matching our DAYS array)
  const d = new Date(dateStr + 'T00:00:00');
  // JS getDay(): 0=Sun, 1=Mon, ... 6=Sat. Convert to 0=Mon.
  return (d.getDay() + 6) % 7;
}

function formatDateShort(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: '2-digit' });
}

function phaseForDate(dateStr, phases) {
  // Return the phase object whose range contains the given date.
  for (const ph of phases) {
    if (dateStr >= ph.start_date && dateStr <= ph.end_date) {
      return ph;
    }
  }
  return null;
}

function sessionsToText(sessions) {
  if (!sessions || sessions.length === 0) return '—';
  return sessions
    .map(s => `[${(s.modality || '').toUpperCase()}] ${s.description || ''}`)
    .join('\n');
}

// ---------- sheets ----------

function appendReadmeSheet(wb, plan) {
  const md = plan.plan_metadata || {};
  const sm = plan.summary || {};
  const rows = [
    [`Training Plan for ${md.user_name || 'User'}`],
    [`Generated: ${md.generated_date || ''}  |  Plan dates: ${md.start_date || ''} → ${md.end_date || ''}  |  Duration: ${md.duration_weeks || ''} weeks`],
    [],
    ['Headline'],
    [sm.headline || ''],
    [],
    ['Approach'],
    [sm.approach || ''],
    [],
    ['Key priorities'],
    ...(sm.key_priorities || []).map(p => [`• ${p}`]),
    [],
    ...(sm.tradeoffs_or_pushback ? [['Tradeoffs / pushback'], [sm.tradeoffs_or_pushback], []] : []),
    ['Principles for this user'],
    ...(plan.principles_for_this_user || []).map(p => [`• ${p}`]),
    [],
    ['Warnings — when to back off'],
    ...(plan.warnings || []).map(w => [`• ${w}`]),
  ];

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [{ wch: 110 }];
  XLSX.utils.book_append_sheet(wb, ws, 'README');
}

function appendWeeklyTemplateSheet(wb, plan) {
  // One block per phase, showing the 7-day weekly template.
  const rows = [];
  const phases = plan.phases || [];
  const wsbp = plan.weekly_structure_by_phase || {};

  rows.push(['Phase', 'Day', 'Primary focus', 'Fuel target', 'Sessions']);

  for (const ph of phases) {
    const template = wsbp[ph.name];
    if (!template) continue;
    DAYS.forEach((dayKey, idx) => {
      const day = template[dayKey] || {};
      rows.push([
        ph.name,
        DAY_LABELS[idx],
        day.primary_focus || '',
        day.fuel_target || '',
        sessionsToText(day.sessions),
      ]);
    });
    rows.push([]); // blank row between phases
  }

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [
    { wch: 16 }, { wch: 6 }, { wch: 28 }, { wch: 18 }, { wch: 70 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, 'Weekly Template');
}

function appendDailyLogSheet(wb, plan) {
  // The main day-by-day tracking sheet. Pre-fills planned content from the
  // weekly template that matches each date's phase.
  const phases = plan.phases || [];
  const wsbp = plan.weekly_structure_by_phase || {};
  const md = plan.plan_metadata || {};

  const header = [
    'Date', 'Day', 'Phase', 'Planned focus', 'Fuel target',
    'Planned sessions', 'Actual (what I did)', 'Sleep hrs', 'RHR', 'Weight',
    'How I felt / comments',
  ];
  const rows = [header];

  if (md.start_date && md.end_date) {
    const dates = dateRange(md.start_date, md.end_date);
    for (const dateStr of dates) {
      const dowIdx = dayOfWeekIndex(dateStr);
      const phase = phaseForDate(dateStr, phases);
      const phaseName = phase ? phase.name : '';
      const template = phase ? (wsbp[phase.name] || {}) : {};
      const day = template[DAYS[dowIdx]] || {};

      rows.push([
        formatDateShort(dateStr),
        DAY_LABELS[dowIdx],
        phaseName,
        day.primary_focus || '',
        day.fuel_target || '',
        sessionsToText(day.sessions),
        '', '', '', '', '',
      ]);
    }
  }

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [
    { wch: 12 }, { wch: 5 }, { wch: 14 }, { wch: 26 }, { wch: 16 },
    { wch: 50 }, { wch: 40 }, { wch: 9 }, { wch: 7 }, { wch: 9 },
    { wch: 45 },
  ];
  // Freeze the header row and the first columns (Date/Day/Phase)
  ws['!freeze'] = { xSplit: 3, ySplit: 1 };
  XLSX.utils.book_append_sheet(wb, ws, 'Daily Log');
}

function appendPhasesSheet(wb, plan) {
  const rows = [
    ['Phase', 'Dates', 'Weeks', 'Focus', 'Volume targets', 'Checkpoints'],
    ...(plan.phases || []).map(p => [
      p.name, `${p.start_date} → ${p.end_date}`, p.week_range,
      p.focus, p.volume_targets, p.checkpoints,
    ]),
  ];
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [
    { wch: 16 }, { wch: 24 }, { wch: 8 }, { wch: 36 }, { wch: 32 }, { wch: 44 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, 'Phases');
}

function appendFuelingSheet(wb, plan) {
  const fp = plan.fueling_protocol || {};
  if (!fp.applicable) {
    const ws = XLSX.utils.aoa_to_sheet([['Fueling protocol not applicable for this plan.']]);
    ws['!cols'] = [{ wch: 60 }];
    XLSX.utils.book_append_sheet(wb, ws, 'Fueling');
    return;
  }
  const rows = [
    ['Fueling Protocol'],
    [],
    ['Principle'],
    [fp.principle || ''],
    [],
    ['Daily structure'],
    ['Window', 'Guidance'],
    ...(fp.daily_structure || []).map(d => [d.window, d.guidance]),
    [],
    ['Protein target', fp.protein_target || ''],
    ['Hydration', fp.hydration || ''],
    [],
    ['Warning signs — when to back off'],
    ...(fp.warning_signs || []).map(w => [`• ${w}`]),
  ];
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [{ wch: 32 }, { wch: 80 }];
  XLSX.utils.book_append_sheet(wb, ws, 'Fueling');
}

function appendGoalsSheet(wb, plan) {
  const rows = [['Category', 'Timeline', 'Target']];
  for (const group of plan.benchmarks_and_goals || []) {
    for (const item of group.items || []) {
      rows.push([group.category, item.timeline, item.target]);
    }
  }
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [{ wch: 32 }, { wch: 18 }, { wch: 70 }];
  XLSX.utils.book_append_sheet(wb, ws, 'Goals');
}
