// A condensed reference example showing the shape and depth of a good plan.
// This anchors output quality - the LLM uses it as a style/structure exemplar.
// The example is real (a triathlon rebuild plan) but compressed.

export const REFERENCE_PLAN = {
  plan_metadata: {
    user_name: "Example User",
    generated_date: "2026-05-06",
    start_date: "2026-05-06",
    end_date: "2026-08-09",
    duration_weeks: 13,
    primary_goals: ["exercise", "weight_loss"],
    target_event: {
      name: "Sprint Triathlon",
      date: "2026-08-08",
      description: "0.3mi swim, 8.8mi bike, 1.4mi run — defending title from prior years"
    }
  },
  summary: {
    headline: "13-week build to defend the August triathlon title while rebuilding aerobic base from a recent training setback.",
    approach: "Polarized intensity (two genuine hard days/week, rest easy by HR). Modest deficit on non-hard days, full fuel on hard days. Swim technique prioritized as highest-leverage area for race outcome.",
    key_priorities: [
      "Easy runs capped at HR 150 — pace will feel slow and that is correct",
      "Swim technique > swim volume for first 6-8 weeks; book coaching if accessible",
      "Fuel hard days fully (Tue, Thu, Sun); pull deficit from evening only",
      "Sleep 7.5+ hrs as non-negotiable",
      "Two real hard days; everything else genuinely easy"
    ],
    tradeoffs_or_pushback: ""
  },
  phases: [
    {
      name: "Build 1",
      start_date: "2026-05-11",
      end_date: "2026-06-07",
      week_range: "1-4",
      focus: "Aerobic base. Swim technique reps. Bike Z2 with first SST work.",
      volume_targets: "Run 35 mi/wk. 3 swims. 3 bikes. 1 strength + 2 mobility.",
      checkpoints: "Wk 4: 400m pool TT. Bike 20-min FTP test. Weight ~2-3 lbs down."
    },
    {
      name: "Build 2",
      start_date: "2026-06-08",
      end_date: "2026-07-05",
      week_range: "5-8",
      focus: "Add intensity. First Saturday bricks. Open-water swims regular.",
      volume_targets: "Run 38-40 mi/wk. 3 swims (incl. 1 OW). 3 bikes (1 hard).",
      checkpoints: "Wk 8: bike threshold retest (+8-12W). 5K TT (sub-22:00). 800m OW at race effort."
    }
  ],
  weekly_structure_by_phase: {
    "Build 1": {
      monday: {
        primary_focus: "Z2 bike + mobility",
        fuel_target: "Modest deficit",
        sessions: [
          { modality: "bike", description: "60-75 min Z2. HR 70-80% max, conversational." },
          { modality: "mobility", description: "20-30 min hips, ankles, core, light bodyweight." }
        ]
      },
      tuesday: {
        primary_focus: "Run quality + technique swim",
        fuel_target: "Full fuel",
        sessions: [
          { modality: "run", description: "7 mi w/ 4x5 min tempo. Recovery jogs HR <150." },
          { modality: "swim", description: "30-40 min technique: drills, stroke count work." }
        ]
      },
      wednesday: {
        primary_focus: "Swim + strength",
        fuel_target: "Modest deficit",
        sessions: [
          { modality: "swim", description: "45-60 min fitness intervals." },
          { modality: "strength", description: "45-60 min full strength incl. heavy bag." }
        ]
      },
      thursday: {
        primary_focus: "Bike intensity",
        fuel_target: "Full fuel",
        sessions: [
          { modality: "bike", description: "60-75 min w/ 3x8 min SST at 88-93% FTP." }
        ]
      },
      friday: {
        primary_focus: "Easy run + mobility",
        fuel_target: "Modest deficit",
        sessions: [
          { modality: "run", description: "5-6 mi genuinely easy (HR <150, breath, not pace)." },
          { modality: "mobility", description: "20-30 min." }
        ]
      },
      saturday: {
        primary_focus: "Long-ish run + OW swim",
        fuel_target: "Modest deficit",
        sessions: [
          { modality: "run", description: "7-8 mi moderate." },
          { modality: "swim", description: "30-45 min open water when water is warm enough." }
        ]
      },
      sunday: {
        primary_focus: "Long run",
        fuel_target: "Long-run fuel",
        sessions: [
          { modality: "run", description: "12-14 mi easy. Full breakfast pre, big recovery meal after." }
        ]
      }
    }
  },
  fueling_protocol: {
    applicable: true,
    principle: "Fuel the work, deficit elsewhere. Daytime fueling stays full regardless of day. Deficit comes from evening only on non-hard days.",
    daily_structure: [
      { window: "Pre-workout (intensity days)", guidance: "100-150 kcal carbs 15-30 min before." },
      { window: "Within 60 min of morning workout", guidance: "Real breakfast: 30-40g protein + carbs, 500-700 kcal." },
      { window: "Lunch (12-12:30)", guidance: "600-800 kcal, protein-anchored." },
      { window: "Afternoon (~3pm)", guidance: "200-300 kcal protein+carb snack." },
      { window: "Dinner (by 6pm)", guidance: "Full-fuel days: 700-900 kcal. Deficit days: 500-650 kcal." },
      { window: "After 6pm", guidance: "Water, herbal tea. No food. Cutoff stays firm." }
    ],
    protein_target: "1.8-2.0 g/kg/day",
    hydration: "0.5-1L on waking. Electrolytes on long sessions and hot days.",
    warning_signs: [
      "RHR up 5+ bpm for 2 days → drop intensity that day",
      "Easy pace at same HR slowing for 7-10 days → return to maintenance fueling",
      "Sleep degrading, mood flat, libido down → LEA signal, maintenance immediately",
      "Hard sessions feeling disproportionately hard → increase intake around hard days"
    ]
  },
  benchmarks_and_goals: [
    {
      category: "Race-day goals",
      items: [
        { timeline: "Race day", target: "Defend the title; best swim of your life; bike strong; run holds together" }
      ]
    },
    {
      category: "Performance benchmarks (running)",
      items: [
        { timeline: "Wk 4", target: "Easy pace at HR 145 ≤ 8:30/mi" },
        { timeline: "Wk 8", target: "5K time trial sub-22:00" }
      ]
    }
  ],
  principles_for_this_user: [
    "Run by HR cap of 150 for all easy work — pace will be slow and that is correct",
    "Swim technique is the highest-leverage area for race outcome",
    "Two genuine hard days per week (Tue, Thu); five genuinely easy days",
    "Eat within 60 min of every morning workout",
    "Walk between sessions; do not grind continuously through the day"
  ],
  warnings: [
    "If RHR up 5+ bpm for 2 consecutive days, drop intensity that day",
    "If old patterns reassert (skipping meals, evening overshoot), close the deficit immediately",
    "Sleep below 7.5 hrs consistently means the plan needs to scale back, not push through"
  ]
};
