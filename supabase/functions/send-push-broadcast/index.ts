import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

Deno.serve(async (req) => {
  const authHeader = req.headers.get('Authorization');
  if (!authHeader) return new Response('Unauthorized', { status: 401 });

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: { user } } = await userClient.auth.getUser();
  if (!user) return new Response('Unauthorized', { status: 401 });

  const adminClient = createClient(supabaseUrl, serviceRoleKey);
  const { data: profile } = await adminClient
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profile?.role !== 'admin') {
    return new Response('Forbidden', { status: 403 });
  }

  const { title, body } = await req.json();
  if (!title?.trim() || !body?.trim()) {
    return new Response('Title and body required', { status: 400 });
  }

  const { data: tokens } = await adminClient
    .from('user_push_tokens')
    .select('expo_push_token');

  const messages = (tokens ?? [])
    .map((row) => row.expo_push_token)
    .filter((t) => typeof t === 'string' && t.startsWith('ExponentPushToken['))
    .map((to) => ({
      to,
      sound: 'default',
      title: String(title).slice(0, 120),
      body: String(body).slice(0, 500),
    }));

  for (let i = 0; i < messages.length; i += 100) {
    await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(messages.slice(i, i + 100)),
    });
  }

  await adminClient.from('notifications').insert({
    title: String(title).slice(0, 120),
    body: String(body).slice(0, 500),
    sent_by: user.id,
    recipient_count: messages.length,
  });

  return Response.json({ sent: messages.length });
});
