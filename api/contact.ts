// The contact form's handler on Vercel. It emails the note through Postmark, then
// sends the visitor to /contact/success. A plain form post, so it needs no script.
//
// Env: POSTMARK_SERVER_TOKEN, CONTACT_FROM (a verified sender), CONTACT_TO.
// If the email can't be sent, the visitor is told so and given the address.

const LIMITS = { name: 200, email: 254, message: 10_000, context: 200 };

const page = (status: number, text: string) =>
  new Response(
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Your note wasn’t sent</title><body style="font:18px/1.6 system-ui,sans-serif;max-width:34em;margin:15vh auto;padding:0 1.25rem"><h1 style="font-size:1.5em">Your note wasn’t sent</h1><p>${text}</p></body></html>`,
    { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } },
  );

const done = () => new Response(null, { status: 303, headers: { location: '/contact/success' } });

export async function POST(request: Request): Promise<Response> {
  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (origin && origin !== 'null' && host && URL.parse(origin)?.host !== host) {
    return page(403, 'Please send it from the form on this site.');
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return page(400, 'Something was wrong with the form. Please go back and try again.');
  }
  const field = (key: string) => {
    const value = form.get(key);
    return typeof value === 'string' ? value.trim() : '';
  };

  if (field('bot-field')) return done(); // a bot filled the hidden field

  const name = field('name').replace(/\s+/g, ' ');
  const email = field('email');
  const message = field('message');
  const context = field('context').replace(/\s+/g, ' ');
  const tooLong = Object.entries({ name, email, message, context }).some(([k, v]) => v.length > LIMITS[k as keyof typeof LIMITS]);
  if (!name || !message || tooLong || !/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(email)) {
    return page(400, 'Please go back and check your name, email address and message.');
  }

  const { POSTMARK_SERVER_TOKEN, CONTACT_FROM, CONTACT_TO } = process.env;
  try {
    if (!POSTMARK_SERVER_TOKEN || !CONTACT_FROM || !CONTACT_TO) throw new Error('the mail settings are missing');
    const response = await fetch('https://api.postmarkapp.com/email', {
      method: 'POST',
      headers: { accept: 'application/json', 'content-type': 'application/json', 'x-postmark-server-token': POSTMARK_SERVER_TOKEN },
      body: JSON.stringify({
        From: CONTACT_FROM,
        To: CONTACT_TO,
        ReplyTo: email,
        Subject: `Website note from ${name}`,
        TextBody: `${message}\n\n${name}\n${email}\nSent from: ${context || 'contact form'}`,
        MessageStream: 'outbound',
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`Postmark answered ${response.status}`);
  } catch (error) {
    console.error('contact form:', error instanceof Error ? error.message : 'unknown error');
    return page(502, 'Something went wrong on my end. Please email me at <a href="mailto:nick@theautomationfoundry.com">nick@theautomationfoundry.com</a> instead.');
  }
  return done();
}
