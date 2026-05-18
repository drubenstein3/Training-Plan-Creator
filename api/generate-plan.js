// Vercel serverless function. Lives at /api/generate-plan.
//
// Flow:
// 1. Receive POSTed form data from the client
// 2. Build the prompt
// 3. Call Claude with the prompt
// 4. Parse the JSON plan from Claude's response
// 5. Render the JSON into an XLSX file
// 6. Return the XLSX as a download
//
// Why this is server-side and not in the browser: the API key. Putting an
// API key in client-side JS would expose it to anyone who views the page
// source. The serverless function keeps the key in environment variables,
// only the backend has access.

import Anthropic from '@anthropic-ai/sdk';
import { SYSTEM_PROMPT, buildUserPrompt } from '../lib/prompt.js';
import { renderPlanToXlsx } from '../lib/render-spreadsheet.js';

// Initialize the Anthropic client. The SDK reads ANTHROPIC_API_KEY from
// process.env automatically; we don't need to pass it explicitly here.
const client = new Anthropic();

export default async function handler(req, res) {
  // Only allow POST. GET requests get a friendly error.
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }

  try {
    const inputs = req.body;

    // Basic sanity check on inputs
    if (!inputs || typeof inputs !== 'object') {
      return res.status(400).json({ error: 'Missing or invalid inputs' });
    }
    if (!inputs.plan_start_date) {
      return res.status(400).json({ error: 'plan_start_date is required' });
    }

    // Build the prompt from inputs
    const userPrompt = buildUserPrompt(inputs);

    // Call Claude. We use temperature 0.4 for a balance of structure + creativity.
    // max_tokens is set high (12000) because plan JSON can run long, especially
    // for multi-phase plans. If we run out of tokens mid-JSON, parsing will fail.
    //
    // The "prefill" trick: we end the assistant turn with "{" so Claude's
    // response begins inside a JSON object. This eliminates ~95% of preamble
    // leakage where Claude would otherwise say "Here is the plan:" before JSON.
    const response = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 12000,
      temperature: 0.4,
      system: SYSTEM_PROMPT,
      messages: [
        { role: 'user', content: userPrompt },
        { role: 'assistant', content: '{' },  // prefill: forces JSON start
      ],
    });

    // Reconstruct the full JSON. The prefill "{" is not included in the
    // response text — we need to prepend it ourselves.
    const rawText = '{' + response.content
      .filter(block => block.type === 'text')
      .map(block => block.text)
      .join('');

    // Some models occasionally trail content after the closing brace.
    // Find the last } and trim anything after it.
    const lastBrace = rawText.lastIndexOf('}');
    const jsonText = lastBrace >= 0 ? rawText.slice(0, lastBrace + 1) : rawText;

    let plan;
    try {
      plan = JSON.parse(jsonText);
    } catch (parseErr) {
      // Log the raw text for debugging. In production you'd want this in
      // a logging service, not just console.
      console.error('JSON parse failed. Raw text:', jsonText.slice(0, 500));
      return res.status(502).json({
        error: 'Plan generation produced invalid JSON. Try again.',
        details: parseErr.message,
      });
    }

    // Render to XLSX
    const xlsxBuffer = renderPlanToXlsx(plan);

    // Construct a filename. Falls back to a generic name if user_name is missing.
    const safeName = (plan.plan_metadata?.user_name || 'User')
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .slice(0, 40);
    const dateStr = new Date().toISOString().slice(0, 10);
    const filename = `${safeName}_TrainingPlan_${dateStr}.xlsx`;

    // Send the file back. Setting Content-Disposition to "attachment" with
    // a filename tells the browser to download rather than display inline.
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.status(200).send(xlsxBuffer);
  } catch (err) {
    console.error('Plan generation failed:', err);
    res.status(500).json({
      error: 'Plan generation failed.',
      details: err.message,
    });
  }
}
