import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isValidEmail(raw: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw.trim());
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
    const { inquiryId } = await req.json();
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!inquiryId || typeof inquiryId !== 'string' || !uuidRegex.test(inquiryId)) {
      return new Response(JSON.stringify({ sent: false, error: 'Valid inquiryId is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    const fromEmail =
      Deno.env.get('NOTIFY_FROM_EMAIL') || 'Ugat ng Lakbay <onboarding@resend.dev>';

    if (!supabaseUrl || !serviceRoleKey) {
      return new Response(JSON.stringify({ sent: false, error: 'Supabase environment not set' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    // Fetch the saved inquiry by ID (prevents spoofed open-relay emails)
    const { data: inquiry, error: inquiryError } = await adminClient
      .from('partner_inquiries')
      .select('id, organization, contact_name, contact_info, partner_type, message, created_at, email_notification_sent')
      .eq('id', inquiryId)
      .maybeSingle();

    if (inquiryError || !inquiry) {
      return new Response(JSON.stringify({ sent: false, error: 'Inquiry not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Prevent replay / duplicate emails
    if (inquiry.email_notification_sent) {
      return new Response(JSON.stringify({ sent: true, alreadySent: true }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Only notify for freshly created inquiries (within 10 minutes)
    const ageMs = Date.now() - new Date(inquiry.created_at).getTime();
    if (Number.isFinite(ageMs) && ageMs > 10 * 60 * 1000) {
      return new Response(JSON.stringify({ sent: false, error: 'Inquiry notification window expired' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Gather all admin profile emails + optional contact_email from site_settings
    const [{ data: admins }, { data: settings }] = await Promise.all([
      adminClient.from('profiles').select('email').eq('role', 'admin'),
      adminClient.from('site_settings').select('contact_email, app_name').eq('id', 1).maybeSingle(),
    ]);

    const recipientSet = new Set<string>();
    for (const row of admins ?? []) {
      if (typeof row.email === 'string' && isValidEmail(row.email)) {
        recipientSet.add(row.email.trim().toLowerCase());
      }
    }
    if (settings?.contact_email && isValidEmail(settings.contact_email)) {
      recipientSet.add(settings.contact_email.trim().toLowerCase());
    }

    const recipients = Array.from(recipientSet);
    if (recipients.length === 0) {
      return new Response(JSON.stringify({ sent: false, reason: 'No admin emails found' }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (!resendApiKey) {
      await adminClient
        .from('partner_inquiries')
        .update({ notified_emails: recipients })
        .eq('id', inquiry.id);

      return new Response(
        JSON.stringify({
          sent: false,
          reason: 'RESEND_API_KEY secret is not configured in Supabase Edge Functions.',
          recipients,
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const appName = escapeHtml(settings?.app_name || 'Ugat ng Lakbay');
    const org = escapeHtml(String(inquiry.organization || ''));
    const partnerType = escapeHtml(String(inquiry.partner_type || ''));
    const contactName = escapeHtml(String(inquiry.contact_name || ''));
    const contactInfo = escapeHtml(String(inquiry.contact_info || ''));
    const msg = escapeHtml(String(inquiry.message || 'No additional message provided.')).replace(/\n/g, '<br/>');
    const replyTo = isValidEmail(String(inquiry.contact_info || ''))
      ? String(inquiry.contact_info).trim()
      : undefined;

    const emailRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: recipients,
        ...(replyTo ? { reply_to: replyTo } : {}),
        subject: `New Drive Partnership Inquiry: ${String(inquiry.organization || '').slice(0, 80)}`,
        html: `
          <div style="font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; max-width: 560px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
            <div style="background: #1B4332; color: #ffffff; padding: 20px 24px;">
              <h2 style="margin: 0; font-size: 18px;">${appName} — Host or Sponsor Inquiry</h2>
              <p style="margin: 4px 0 0; font-size: 13px; color: #D8F3DC;">A new partnership request was submitted on your site.</p>
            </div>
            <div style="padding: 20px 24px; line-height: 1.5; font-size: 14px;">
              <p style="margin: 0 0 8px;"><strong>Organization:</strong> ${org}</p>
              <p style="margin: 0 0 8px;"><strong>Type:</strong> ${partnerType}</p>
              <p style="margin: 0 0 8px;"><strong>Contact Person:</strong> ${contactName}</p>
              <p style="margin: 0 0 12px;"><strong>Email / Phone:</strong> ${contactInfo}</p>
              <div style="background: #F8FAFC; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 14px;">
                <strong style="display: block; margin-bottom: 4px;">Message:</strong>
                <span>${msg}</span>
              </div>
              <p style="margin: 16px 0 0; font-size: 12px; color: #64748b;">
                You can review and update this inquiry anytime inside the Admin CMS → Inquiries tab.
              </p>
            </div>
          </div>
        `,
      }),
    });

    if (!emailRes.ok) {
      const errText = await emailRes.text();
      return new Response(
        JSON.stringify({ sent: false, error: `Email provider error: ${errText.slice(0, 200)}` }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    await adminClient
      .from('partner_inquiries')
      .update({
        email_notification_sent: true,
        notified_emails: recipients,
      })
      .eq('id', inquiry.id);

    return new Response(
      JSON.stringify({ sent: true, recipientCount: recipients.length, recipients }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        sent: false,
        error: err instanceof Error ? err.message : 'Unexpected error',
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
