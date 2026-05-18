// Client-side JavaScript.
//
// Responsibilities:
// 1. Build the modality blocks dynamically (each with experience + volume sub-fields)
// 2. Show/hide conditional sections based on checkbox state
// 3. Collect form data into a structured JSON object on submit
// 4. POST to /api/generate-plan
// 5. Receive the returned XLSX file and trigger a download
//
// No frameworks, no build step — just plain JS that runs in the browser.

const MODALITIES = [
  { key: 'running',  label: 'Running',  volumeHint: 'e.g. 15 mi/week' },
  { key: 'biking',   label: 'Biking',   volumeHint: 'e.g. 3 hrs/week' },
  { key: 'swimming', label: 'Swimming', volumeHint: 'e.g. 2 sessions/week' },
  { key: 'walking',  label: 'Walking',  volumeHint: 'e.g. 20k steps/day avg' },
  { key: 'hiking',   label: 'Hiking',   volumeHint: 'e.g. 1-2 hikes/month' },
  { key: 'strength', label: 'Strength', volumeHint: 'e.g. 3 sessions/week' },
  { key: 'cardio',   label: 'Cardio / general aerobic', volumeHint: 'e.g. 30 min, 3x/week' },
];

// ---------- Build modality blocks ----------
const modalityList = document.getElementById('modalityList');

MODALITIES.forEach(m => {
  const block = document.createElement('div');
  block.className = 'modality-block';
  block.dataset.key = m.key;
  block.innerHTML = `
    <label class="modality-header">
      <input type="checkbox" data-modality-checkbox /> ${m.label}
    </label>
    <div class="modality-details">
      <div>
        <label>Experience level</label>
        <select data-field="experience">
          <option value="beginner">Beginner (&lt; 1 year)</option>
          <option value="intermediate" selected>Intermediate (1-3 years)</option>
          <option value="advanced">Advanced (3+ years)</option>
        </select>
      </div>
      <div>
        <label>Recent average volume</label>
        <input type="text" data-field="recent_volume" placeholder="${m.volumeHint}" />
      </div>
    </div>
  `;
  modalityList.appendChild(block);

  // Toggle the details block when the checkbox is clicked
  const cb = block.querySelector('[data-modality-checkbox]');
  cb.addEventListener('change', () => {
    block.classList.toggle('active', cb.checked);
  });
});

// ---------- Conditional sections ----------
// Show weight goal section only if weight_loss goal is checked
const goalCheckboxes = document.querySelectorAll('[data-name="goals"] input[type="checkbox"]');
const weightGoalSection = document.getElementById('weightGoalSection');
const exerciseFocusSection = document.getElementById('exerciseFocusSection');
const modalitiesSection = document.getElementById('modalitiesSection');

function updateConditionalSections() {
  const goals = collectCheckboxValues('goals');
  weightGoalSection.classList.toggle('hidden', !goals.includes('weight_loss'));
  const showExercise = goals.includes('exercise');
  exerciseFocusSection.classList.toggle('hidden', !showExercise);
  modalitiesSection.classList.toggle('hidden', !showExercise);
}
goalCheckboxes.forEach(cb => cb.addEventListener('change', updateConditionalSections));
updateConditionalSections();

// Show race fields only when "training for a race" is checked
const racingToggle = document.getElementById('racingToggle');
const raceFields = document.getElementById('raceFields');
racingToggle.addEventListener('change', () => {
  raceFields.classList.toggle('hidden', !racingToggle.checked);
});

// ---------- Helpers ----------
function collectCheckboxValues(groupName) {
  const checkboxes = document.querySelectorAll(`[data-name="${groupName}"] input[type="checkbox"]:checked`);
  return Array.from(checkboxes).map(cb => cb.value);
}

function val(name) {
  const el = document.querySelector(`[name="${name}"]`);
  if (!el) return '';
  return el.value || '';
}

function numOrNull(name) {
  const v = val(name);
  return v === '' ? null : Number(v);
}

function collectModalities() {
  const blocks = document.querySelectorAll('.modality-block.active');
  return Array.from(blocks).map(block => ({
    type: block.dataset.key,
    experience: block.querySelector('[data-field="experience"]').value,
    recent_volume: block.querySelector('[data-field="recent_volume"]').value || 'not specified',
  }));
}

// ---------- Submit handler ----------
const form = document.getElementById('planForm');
const submitBtn = document.getElementById('submitBtn');
const status = document.getElementById('status');

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const goals = collectCheckboxValues('goals');
  if (goals.length === 0) {
    setStatus('Pick at least one goal.', 'error');
    return;
  }

  const inputs = {
    name: val('name'),
    age: numOrNull('age'),
    plan_start_date: val('plan_start_date'),
    goals,
    exercise_focus: collectCheckboxValues('exercise_focus'),
    modalities: collectModalities(),
    modality_priority: val('modality_priority'),
    days_per_week_target: val('days_per_week_target'),
    schedule_constraints: val('schedule_constraints'),
    performance_goals: val('performance_goals'),
    race_event: {
      racing: racingToggle.checked,
      description: val('race_description'),
      date: val('race_date') || null,
    },
    weight_goal: {
      wants_loss: goals.includes('weight_loss'),
      current_weight: numOrNull('current_weight'),
      target_weight: numOrNull('target_weight'),
      height: val('height') || null,
      timeline: val('weight_timeline') || null,
    },
    optional_data: {
      vo2_max: numOrNull('vo2_max'),
      max_hr: numOrNull('max_hr'),
    },
    injuries_concerns: val('injuries_concerns'),
    dietary_constraints: val('dietary_constraints'),
    other_guidance: val('other_guidance'),
  };

  submitBtn.disabled = true;
  setStatus('Generating plan... this may take 30-60 seconds.', 'pending');

  try {
    const resp = await fetch('/api/generate-plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(inputs),
    });

    if (!resp.ok) {
      // Try to surface the server's error message
      const errText = await resp.text();
      let errMsg = 'Plan generation failed.';
      try {
        const errJson = JSON.parse(errText);
        errMsg = errJson.error || errMsg;
      } catch {
        // not JSON, use as-is
        errMsg = errText.slice(0, 200);
      }
      throw new Error(errMsg);
    }

    // Get the binary XLSX and trigger a download
    const blob = await resp.blob();
    const filename = parseFilenameFromHeader(resp.headers.get('Content-Disposition'))
      || `TrainingPlan_${new Date().toISOString().slice(0, 10)}.xlsx`;

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setStatus('Plan downloaded. Review the README sheet first.', 'success');
  } catch (err) {
    setStatus(err.message, 'error');
  } finally {
    submitBtn.disabled = false;
  }
});

function setStatus(msg, kind) {
  status.textContent = msg;
  status.className = 'status' + (kind ? ' ' + kind : '');
}

function parseFilenameFromHeader(header) {
  if (!header) return null;
  const match = /filename="([^"]+)"/.exec(header);
  return match ? match[1] : null;
}
