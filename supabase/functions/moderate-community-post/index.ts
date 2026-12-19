import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function isAllowedStorageImageUrl(rawUrl: string, supabaseUrl: string): boolean {
  try {
    const target = new URL(rawUrl);
    const project = new URL(supabaseUrl);
    return (
      target.protocol === 'https:' &&
      target.hostname === project.hostname &&
      target.pathname.startsWith('/storage/v1/object/public/community-photos/')
    );
  } catch {
    return false;
  }
}

interface ModerationVerdict {
  isEnvironmental: boolean;
  confidence: number;
  category: string;
  reason: string;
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
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');

    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      return new Response(
        JSON.stringify({ approved: null, aiChecked: false, error: 'Supabase environment not configured.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const authHeader = req.headers.get('Authorization') || '';
    if (!authHeader.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Authentication required.' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: authErr } = await userClient.auth.getUser();
    if (authErr || !userData?.user) {
      return new Response(JSON.stringify({ error: 'Invalid or expired session.' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const payload = await req.json();
    const postId = typeof payload?.postId === 'string' ? payload.postId.trim() : '';
    if (!UUID_REGEX.test(postId)) {
      return new Response(JSON.stringify({ error: 'Valid postId is required.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const [{ data: post, error: postErr }, { data: profile }] = await Promise.all([
      adminClient
        .from('community_posts')
        .select('id, author_id, topic, location, body, image_url, moderation_status')
        .eq('id', postId)
        .maybeSingle(),
      adminClient.from('profiles').select('role').eq('id', userData.user.id).maybeSingle(),
    ]);

    if (postErr || !post) {
      return new Response(JSON.stringify({ error: 'Post not found.' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const isAdmin = profile?.role === 'admin';
    if (post.author_id !== userData.user.id && !isAdmin) {
      return new Response(JSON.stringify({ error: 'Not allowed to moderate this post.' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (!geminiApiKey) {
      return new Response(
        JSON.stringify({
          approved: null,
          removed: false,
          aiChecked: false,
          reason: 'GEMINI_API_KEY secret is not configured in Supabase Edge Functions.',
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const contentBlocks: Array<Record<string, unknown>> = [];

    // Safely fetch attached image only from this project's public community-photos bucket
    if (typeof post.image_url === 'string' && isAllowedStorageImageUrl(post.image_url, supabaseUrl)) {
      try {
        const imgRes = await fetch(post.image_url);
        const rawType = (imgRes.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
        if (imgRes.ok && ALLOWED_IMAGE_TYPES.has(rawType)) {
          const buf = new Uint8Array(await imgRes.arrayBuffer());
          if (buf.byteLength > 0 && buf.byteLength <= MAX_IMAGE_BYTES) {
            contentBlocks.push({
              type: 'image',
              mime_type: rawType,
              data: bytesToBase64(buf),
            });
          }
        }
      } catch {
        // Proceed with text-only check if image fetch fails transiently
      }
    }

    contentBlocks.push({
      type: 'text',
      text: [
        `Selected Topic: ${String(post.topic || '')}`,
        post.location ? `Location: ${String(post.location)}` : '',
        `Caption: ${String(post.body || '(no text, image only)')}`,
      ]
        .filter(Boolean)
        .join('\n'),
    });

    const systemInstruction = `You are the community moderator for "Ugat ng Lakbay", an environmental advocacy community in Ilocos Sur, Philippines.
Determine if the submitted post (text and/or photo) is genuinely about environmental protection, sustainability, nature conservation, or community eco-action.
The post may be written in English, Filipino/Tagalog, or Ilocano.

ALLOW (isEnvironmental: true):
- Coastal, river, street, or park cleanups and waste sorting/audits
- Tree planting, mangrove planting, reforestation, gardening, native plants, composting
- Recycling, upcycling, reducing plastic, eco-friendly habits, reusable swaps, eco-tips
- Wildlife, marine life, beaches, rivers, estuaries, watersheds, forests, nature appreciation
- Volunteer/organizer updates, schedules, photos, or reflections tied to environmental drives
- Flood/erosion/climate awareness or environmental education

REMOVE (isEnvironmental: false):
- Off-topic selfies, fashion, parties, food reviews, memes, gaming, sports, celebrity gossip
- Commercial ads, selling products/services, giveaways, affiliate links, crypto, scams
- Politics, personal drama, hate speech, harassment, or spam
- Blank or unrelated screenshots

If both a photo and caption exist, check that neither is clearly off-topic spam. Give a short, polite, one-sentence reason.`;

    const geminiRes = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': geminiApiKey,
        'User-Agent': 'aistudio-build',
      },
      body: JSON.stringify({
        model: 'gemini-helium',
        input: contentBlocks,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'minimal' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              isEnvironmental: { type: 'boolean' },
              confidence: { type: 'number' },
              category: { type: 'string' },
              reason: { type: 'string' },
            },
            required: ['isEnvironmental', 'confidence', 'category', 'reason'],
          },
        },
      }),
    });

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return new Response(
        JSON.stringify({
          approved: null,
          removed: false,
          aiChecked: false,
          error: `Moderation service unavailable (${geminiRes.status}): ${errText.slice(0, 160)}`,
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const interaction = (await geminiRes.json()) as Record<string, unknown>;
    const rawJson = extractOutputText(interaction);
    const verdict = JSON.parse(rawJson || '{}') as Partial<ModerationVerdict>;

    if (typeof verdict.isEnvironmental !== 'boolean') {
      return new Response(
        JSON.stringify({
          approved: null,
          removed: false,
          aiChecked: false,
          error: 'Could not parse moderation verdict.',
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const reason =
      typeof verdict.reason === 'string' && verdict.reason.trim()
        ? verdict.reason.trim().slice(0, 240)
        : verdict.isEnvironmental
          ? 'Matches environmental advocacy guidelines.'
          : 'This post does not appear related to environmental action.';
    const category =
      typeof verdict.category === 'string' && verdict.category.trim()
        ? verdict.category.trim().slice(0, 60)
        : String(post.topic || 'Environmental');

    if (!verdict.isEnvironmental) {
      // Auto-remove non-environmental post (reactions/comments cascade cleanly)
      await adminClient.from('community_posts').delete().eq('id', post.id);

      return new Response(
        JSON.stringify({
          approved: false,
          removed: true,
          aiChecked: true,
          category,
          reason,
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    await adminClient
      .from('community_posts')
      .update({
        moderation_status: 'approved',
        moderation_reason: category,
      })
      .eq('id', post.id);

    return new Response(
      JSON.stringify({
        approved: true,
        removed: false,
        aiChecked: true,
        category,
        reason,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        approved: null,
        removed: false,
        aiChecked: false,
        error: err instanceof Error ? err.message : 'Unexpected moderation error.',
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
