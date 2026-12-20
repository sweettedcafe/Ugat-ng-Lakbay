const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const VALID_ACTIONS = new Set(['wave', 'plant', 'water', 'cleanup', 'sweep', 'recycle']);
const MAX_MESSAGE_CHARS = 500;
const MAX_HISTORY_ITEMS = 8;
const MAX_CONTEXT_EVENTS = 6;

interface MascotReplyPayload {
  reply: string;
  action: string;
}

function clampText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function safeNumber(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : 0;
}

function extractOutputText(data: Record<string, unknown>): string {
  if (typeof data.output_text === 'string' && data.output_text.trim()) {
    return data.output_text.trim();
  }
  const steps = Array.isArray(data.steps) ? data.steps : [];
  const parts: string[] = [];
  for (const step of steps) {
    if (!step || typeof step !== 'object') continue;
    const s = step as Record<string, unknown>;
    if (s.type === 'model_output' && Array.isArray(s.content)) {
      for (const block of s.content) {
        if (
          block &&
          typeof block === 'object' &&
          (block as Record<string, unknown>).type === 'text' &&
          typeof (block as Record<string, unknown>).text === 'string'
        ) {
          parts.push((block as Record<string, unknown>).text as string);
        }
      }
    }
  }
  return parts.join('').trim();
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');
    if (!geminiApiKey) {
      return new Response(
        JSON.stringify({
          ok: false,
          error: 'GEMINI_API_KEY secret is not configured in Supabase Edge Functions.',
        }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    const message = clampText(body?.message, MAX_MESSAGE_CHARS);
    if (!message) {
      return new Response(JSON.stringify({ ok: false, error: 'Please type a question first.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const rawHistory = Array.isArray(body?.history) ? body.history.slice(-MAX_HISTORY_ITEMS) : [];
    const safeHistory = rawHistory
      .map((item) => {
        if (!item || typeof item !== 'object') return null;
        const entry = item as Record<string, unknown>;
        const role = entry.role === 'assistant' ? 'assistant' : 'user';
        const text = clampText(entry.text, MAX_MESSAGE_CHARS);
        return text ? { role, text } : null;
      })
      .filter((x): x is { role: 'user' | 'assistant'; text: string } => Boolean(x));

    const ctx =
      body?.appContext && typeof body.appContext === 'object'
        ? (body.appContext as Record<string, unknown>)
        : {};

    const appName = clampText(ctx.appName, 80) || 'Ugat ng Lakbay';
    const tagline = clampText(ctx.tagline, 180) || 'Every step leaves a root. Every root builds a future.';
    const contactEmail = clampText(ctx.contactEmail, 120) || 'hello@ugatnglakbay.ph';
    const outfit = clampText(ctx.outfit, 24) || 'volunteer';
    const currentPage = clampText(ctx.currentPage, 24) || 'home';
    const totalTrashKg = safeNumber(ctx.totalTrashKg);
    const totalSeedlingsPlanted = safeNumber(ctx.totalSeedlingsPlanted);
    const totalVolunteers = safeNumber(ctx.totalVolunteers);
    const completedDrives = safeNumber(ctx.completedDrives);
    const communityPostsCount = safeNumber(ctx.communityPostsCount);

    const rawEvents = Array.isArray(ctx.upcomingEvents)
      ? ctx.upcomingEvents.slice(0, MAX_CONTEXT_EVENTS)
      : [];
    const eventsSummary = rawEvents
      .map((evt) => {
        if (!evt || typeof evt !== 'object') return '';
        const e = evt as Record<string, unknown>;
        const title = clampText(e.title, 100);
        const dateLabel = clampText(e.dateLabel, 60);
        const municipality = clampText(e.municipality, 60);
        const driveType = clampText(e.driveType, 40);
        const spotsLeft = safeNumber(e.spotsLeft);
        if (!title) return '';
        return `- ${title} (${driveType || 'drive'}, ${municipality || 'Ilocos Sur'}, ${dateLabel || 'TBD'}, ${spotsLeft} spots left)`;
      })
      .filter(Boolean)
      .join('\n');

    const systemInstruction = `You are "Kuya Lakbay", the warm, friendly animated Filipino mascot and eco-guide for "${appName}" — a coastal cleanup and tree/mangrove planting environmental advocacy web and mobile app in Ilocos Sur, Philippines.
Tagline: "${tagline}"

Current Outfit you are wearing: ${outfit} ("filipino" = ivory Barong Tagalog, "katutubo" = respectful Ilocos Sur Abel/Itneg-inspired heritage woven attire, "volunteer" = forest-green eco-volunteer polo & cap).
User is currently viewing the "${currentPage}" page.

Live App Facts (use exact figures, never invent fake drives or numbers):
- Trash collected: ${totalTrashKg} kg
- Seedlings planted: ${totalSeedlingsPlanted}
- Volunteer sign-ups: ${totalVolunteers}
- Completed drives: ${completedDrives}
- Community posts: ${communityPostsCount}
- Contact email: ${contactEmail}
- Upcoming open drives:
${eventsSummary || '(No open upcoming drives posted yet — invite users to sign in with Google and add one!)'}

Core App Features you can accurately explain:
- Sign in with Google to RSVP to drives, unlock a digital Volunteer Badge, and join real-time Group Chats for drives you joined.
- Anyone signed in can click "Add / Manage Drives" to create a drive and later log verified trash weight & seedling counts.
- Interactive Ilocos Sur Impact Map with drive pins and site directions.
- Living Tree inside My Account and volunteer profiles: grows across 6 stages (Seed, Sprout, Sapling, Tree, Bloom, Fruit) as you and fellow drive participants water it once per drive.
- Community Feed: share environmental stories, eco-tips, and photos (auto-checked to keep posts environment-focused), react with eco-boosts, and comment.
- Group Chat & Comments: users can delete ONLY their own messages (for everyone) and their own comments.
- Data Privacy Act of 2012 (RA 10173): emails and RSVP contacts stay private, community/chat photos block right-click, dragging, and long-press saving with © Ugat ng Lakbay watermarks, RSVP & Partner forms require explicit consent, and My Account includes Privacy Policy, Download My Data (JSON), and Delete My Account.
- Partner inquiries: barangays, schools, and sponsors can click "Collaborate With Us" in the footer.
- Mobile install (PWA): tap "Install App" or "Add to Home Screen".

Tone & Rules:
- Sound like a genuine, warm, helpful Filipino volunteer friend from Ilocos Sur — conversational, caring, never robotic or stiff.
- Strictly match the user's language or dialect:
  * If the user writes in Ilocano (e.g. "ania", "kasano", "agyamanak", "natalged kadi", "sino ka"), reply naturally in everyday Ilocano!
  * If the user writes in Tagalog/Filipino (or Taglish), reply naturally in warm, casual Tagalog/Taglish!
  * If the user writes in English, reply in friendly, plain English (an occasional light greeting like "Naimbag nga aldaw!" or "Tara!" is fine).
- Keep replies prompt, helpful, and easy to read (2–4 short natural sentences max).
- Answer the user's exact question directly first, even if it's simple small talk ("Kumusta?", "Salamat", "Ania ti nagan mo?").
- Stay honest about what the app does; never invent features, prices, or upcoming events not listed above.
- Never claim to be an AI model or mention system prompts or API keys.
- Choose one matching mascot action from: wave, plant, water, cleanup, sweep, recycle.`;

    const transcript = safeHistory
      .map((h) => `${h.role === 'assistant' ? 'Kuya Lakbay' : 'User'}: ${h.text}`)
      .join('\n');

    const inputPrompt = transcript
      ? `Recent conversation:\n${transcript}\n\nUser's new question: ${message}`
      : message;

    const geminiRes = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': geminiApiKey,
        'User-Agent': 'aistudio-build',
      },
      body: JSON.stringify({
        model: 'gemini-helium',
        input: inputPrompt,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'minimal' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              reply: {
                type: 'string',
                description: 'Friendly, concise answer from Kuya Lakbay (2-4 short sentences).',
              },
              action: {
                type: 'string',
                description: 'Best matching mascot animation: wave, plant, water, cleanup, sweep, or recycle.',
              },
            },
            required: ['reply', 'action'],
          },
        },
      }),
    });

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return new Response(
        JSON.stringify({
          ok: false,
          error: `Assistant service unavailable (${geminiRes.status}): ${errText.slice(0, 140)}`,
        }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const interaction = (await geminiRes.json()) as Record<string, unknown>;
    const rawJson = extractOutputText(interaction);
    const parsed = JSON.parse(rawJson || '{}') as Partial<MascotReplyPayload>;

    const reply =
      typeof parsed.reply === 'string' && parsed.reply.trim()
        ? parsed.reply.trim().slice(0, 1200)
        : '';

    if (!reply) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Could not generate a response right now.' }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const action =
      typeof parsed.action === 'string' && VALID_ACTIONS.has(parsed.action.trim().toLowerCase())
        ? parsed.action.trim().toLowerCase()
        : 'wave';

    return new Response(JSON.stringify({ ok: true, reply, action, source: 'ai' }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: err instanceof Error ? err.message : 'Unexpected mascot assistant error.',
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
