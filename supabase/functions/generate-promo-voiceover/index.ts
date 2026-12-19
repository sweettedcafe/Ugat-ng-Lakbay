// Supabase Edge Function: generate-promo-voiceover
// Generates crisp male endorsement narration WAV using Gemini 3.8 Flash Lite TTS
// Required Supabase secret: GEMINI_API_KEY
// Deploy: supabase functions deploy generate-promo-voiceover

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const ALLOWED_VOICES = new Set(['Fenrir', 'Charon', 'Puck', 'Orus']);

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ ok: false, error: 'Method not allowed' }, 405);
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return jsonResponse({ ok: false, error: 'Missing authorization token' }, 401);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY') ?? '';

    if (!geminiApiKey) {
      return jsonResponse(
        {
          ok: false,
          configured: false,
          error: 'GEMINI_API_KEY is not configured in Supabase Edge Function secrets yet.',
        },
        503
      );
    }

    // Require signed-in admin or authenticated caller to protect API quota
    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user },
      error: authErr,
    } = await userClient.auth.getUser();

    if (authErr || !user) {
      return jsonResponse({ ok: false, error: 'Please sign in as an admin to generate AI voiceover.' }, 401);
    }

    const { data: profile } = await userClient
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    if (profile?.role !== 'admin') {
      return jsonResponse({ ok: false, error: 'Only admins can generate promo voiceovers.' }, 403);
    }

    const payload = (await req.json()) as {
      text?: string;
      voice?: string;
      style?: string;
      language?: string;
    };

    const text = (payload.text ?? '').trim().slice(0, 1500);
    if (!text) {
      return jsonResponse({ ok: false, error: 'Narration text is required.' }, 400);
    }

    const voice = payload.voice && ALLOWED_VOICES.has(payload.voice) ? payload.voice : 'Fenrir';
    const requestedLang = payload.language === 'en-US' ? 'en-US' : 'en-PH';
    const defaultStyle =
      requestedLang === 'en-PH'
        ? 'Natural, authentic Filipino male accent speaking warm, clear Philippine English. Sounds like a genuine, charismatic young Filipino advocacy host from Luzon — natural Filipino pronunciation of names like Ugat ng Lakbay, Ilocos Sur, and barangay; relaxed syllable-timed rhythm; gentle breaths and pauses after commas and em-dashes; sincere, respectful, never caricatured, and zero robotic announcer stiffness.'
        : 'Genuine, warm, conversational male storyteller speaking naturally to a friend. Relaxed human pacing with natural breaths, gentle micro-pauses after commas and em-dashes, sincere enthusiasm, clear diction, and zero robotic or stiff announcer tone.';
    const style = (payload.style ?? defaultStyle).slice(0, 420);

    const callTts = async (lang: string) =>
      fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': geminiApiKey,
        },
        body: JSON.stringify({
          model: 'gemini-3.8-flash-lite-tts',
          input: [
            {
              type: 'text',
              text,
              annotations: [
                {
                  type: 'speech_metadata',
                  style,
                },
              ],
            },
          ],
          response_format: { type: 'audio' },
          generation_config: {
            speech_config: [
              {
                language: lang,
                voice,
              },
            ],
          },
          store: false,
        }),
      });

    let apiResp = await callTts(requestedLang);
    // Gracefully fall back to en-US while keeping the Filipino accent style instruction
    if (!apiResp.ok && apiResp.status === 400 && requestedLang !== 'en-US') {
      apiResp = await callTts('en-US');
    }

    if (!apiResp.ok) {
      const errText = await apiResp.text();
      return jsonResponse(
        {
          ok: false,
          error: `Voiceover generation failed (HTTP ${apiResp.status}).`,
          detail: errText.slice(0, 240),
        },
        502
      );
    }

    const data = (await apiResp.json()) as {
      output_audio?: { data?: string; mime_type?: string };
      steps?: Array<{
        type?: string;
        content?: Array<{ type?: string; data?: string; mime_type?: string }>;
      }>;
    };

    let audioBase64 = data.output_audio?.data ?? '';
    let mimeType = data.output_audio?.mime_type || 'audio/wav';

    if (!audioBase64 && Array.isArray(data.steps)) {
      for (const step of data.steps) {
        if (step.type === 'model_output' && Array.isArray(step.content)) {
          const found = step.content.find((c) => c.type === 'audio' && c.data);
          if (found?.data) {
            audioBase64 = found.data;
            mimeType = found.mime_type || mimeType;
            break;
          }
        }
      }
    }

    if (!audioBase64) {
      return jsonResponse({ ok: false, error: 'No audio returned by voiceover model.' }, 502);
    }

    return jsonResponse({
      ok: true,
      configured: true,
      voice,
      mimeType,
      audioBase64,
    });
  } catch (err) {
    return jsonResponse(
      { ok: false, error: err instanceof Error ? err.message : 'Unexpected server error.' },
      500
    );
  }
});
