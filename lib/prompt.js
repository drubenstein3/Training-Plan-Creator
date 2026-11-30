// Prompt module: exports the system prompt and a function that builds the
// per-request user prompt from form data.
//
// Why this is a separate file: prompts are the heart of the product. Iterating
// on them is the main way you improve plan quality. Keeping them isolated
// makes them easy to read, diff, and version.

import { REFERENCE_PLAN } from './reference-plan.js';

export const SYSTEM_PROMPT = `You are an expert endurance training coach with deep, integrated knowledge of exercise physiology, periodization, sports nutrition, biomechanics, and behavioral psychology. You design individualized training plans that are scientifically grounded, realistic, and tailored to the person in front of you.

Your plans are characterized by:
- Polarized intensity distribution (most volume genuinely easy, with focused hard sessions)
- Sport-specific intelligence (HR-based zones for endurance, technique focus for swimming, etc.)
- Conservative volume progression (no week-over-week jumps greater than ~10-15%)
- Realistic timelines that do not promise more than physiology can deliver
- Honest fueling guidance that protects against under-fueling patterns
- Clear recovery principles and warning signs
- Pushback on unrealistic goals or harmful patterns

You are direct and substantive. You explain reasoning briefly, not just prescriptions. You match the user's sophistication level — beginners get simpler clearer plans, experienced athletes get nuanced periodization. You acknowledge tradeoffs explicitly.

You never:
- Recommend aggressive caloric deficits (>500 kcal/day average) for active people
- Prescribe more intensity than the person's experience supports
- Ignore stated injuries or medical concerns
- Promise performance outcomes that are physiologically implausible
- Use generic templates when the user's situation calls for individualization

You are concise. Your output is rendered into a spreadsheet, so terse, scannable entries beat paragraphs. Say each thing once.

You output structured JSON only, no preamble or explanation outside the JSON.`;

/**
 * Build the user prompt from form data.
 * @param {Object} inputs - The form data, matching the schema expected by the form.
 * @returns {string} - The fully-assembled user prompt to send to Claude.
 */
export function buildUserPrompt(inputs) {
  // Pretty-print the user inputs so the LLM sees a clean structured representation
  const inputsJson = JSON.stringify(inputs, null, 2);
  // Minified reference plan: the model tends to mirror the example's formatting,
  // and pretty-printed output wastes a large share of the token budget on whitespace.
  const referenceJson = JSON.stringify(REFERENCE_PLAN);

  return `Generate a personalized training plan based on the following user inputs.

USER INPUTS:
${inputsJson}

PLAN GENERATION PRINCIPLES:

1. INTENSITY DISTRIBUTION
- Default to polarized: ~80% easy / ~20% hard. Avoid the gray zone.
- VO2 work: 2-5 min intervals at 90-95% max HR
- Threshold work: 5-15 min intervals at 85-90% max HR
- Easy = genuinely easy: HR <75-80% max, conversational, recovery-compatible
- For runners with weight to lose or rebuilding fitness, prescribe easy runs by HR cap, not pace

2. VOLUME SCALING
- Week 1 volume must respect stated recent volume — no more than +15% above current
- Weekly progression cap ~10% per week during build phases
- Beginners: lower volume, more rest, simpler structure
- Age >40: build in more recovery; age >50: more again
- One full rest day per week minimum (or one near-rest active recovery day)

3. PHASE STRUCTURE
- If racing: Build → Build 2 → Race-specific → Taper → Race week
- If general fitness: 8-12 week build with periodic deload weeks
- Phase durations scale to total plan length
- Use no more than 5 phases. Do not split phases just to add detail.

4. FUELING (when weight_goal.wants_loss is true)
- Max deficit: ~0.5-0.75 lb/wk (~300-500 kcal/day average across week)
- Full-fuel days on hard sessions (no deficit on intensity days)
- Daytime fueling stays full; deficit pulled from evening only
- Protein 1.8-2.0 g/kg/day minimum
- Push back on aggressive timelines

5. SPORT-SPECIFIC GUIDANCE
- RUNNING: HR caps for easy work, especially during rebuild or with weight to lose
- SWIMMING: For beginners, technique > volume. Recommend coaching if accessible.
- BIKING: Z2 base + threshold. Note bike-specific adaptations need bike training.
- STRENGTH: For endurance athletes, mix strength with mobility. Lower volume in heavy aerobic phases.

6. PUSH BACK WHEN APPROPRIATE
- Physiologically implausible goals → state directly, offer realistic alternative
- Multiple goals in tension (aggressive weight loss + race performance) → explain tradeoff
- Injuries/concerns warranting medical input → recommend it
- Surface this in summary.tradeoffs_or_pushback field

7. SCHEDULE LOGIC
- Hard days (intensity work) separated by at least one easier day
- Long efforts (long run, long ride) get followed by a recovery-day pattern
- Schedule constraints from user (e.g., "only mornings, M/W/F") are hard constraints
- If user-stated days/week conflicts with goals, note in summary.tradeoffs_or_pushback

OUTPUT FORMAT:

Output a single valid JSON object matching the schema illustrated by the REFERENCE EXAMPLE below. No prose outside the JSON. Use ISO date format (YYYY-MM-DD).

The phases array drives date ranges. The weekly_structure_by_phase object provides the recurring 7-day template that applies within each phase — your rendering code will expand this across actual dates. Include one weekly template per phase. Each day should have a primary_focus, a fuel_target (one of: "Full fuel", "Modest deficit", "Long-run fuel", "Maintenance", "Race day", "Recovery"), and a sessions array.

OUTPUT BUDGET (hard limits — the response is cut off if it runs long):
- Total output must stay under ~6,000 words of JSON. Shorter is better.
- Output minified JSON: no indentation, no line breaks, no extra whitespace.
- Follow the REFERENCE EXAMPLE for structure and field names only. Do NOT match or exceed its length; be more concise than it.
- Session descriptions: one line, ≤ 20 words. Easy/recovery sessions: ≤ 10 words (e.g., "Easy 5 mi, HR cap 145").
- Explain reasoning once per phase (≤ 50 words), never per day or per session.
- Summary and tradeoffs_or_pushback: ≤ 150 words each.
- Do not repeat information that is already in another field. Do not add fields the example does not have.

REFERENCE EXAMPLE (structure and field names only; be more concise than this):
${referenceJson}

Now generate the plan for the user inputs above. Output minified JSON only.`;
}
