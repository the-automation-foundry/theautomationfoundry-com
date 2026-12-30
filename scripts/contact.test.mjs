// node --test scripts/contact.test.mjs   (nothing is sent: fetch is replaced)
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { POST } from '../api/contact.ts';

let sent, answer;
beforeEach(() => {
  sent = [];
  answer = () => new Response('{}', { status: 200 });
  globalThis.fetch = async (url, init) => { sent.push({ url, ...init, body: JSON.parse(init.body) }); return answer(); };
  Object.assign(process.env, { POSTMARK_SERVER_TOKEN: 't', CONTACT_FROM: 'site@example.com', CONTACT_TO: 'me@example.com' });
});
const good = { name: 'Ann Lee', email: 'ann@example.com', message: 'Hello\nthere', context: 'home', 'bot-field': '' };
const post = (fields, headers = {}) =>
  POST(new Request('https://site.test/api/contact', { method: 'POST', body: new URLSearchParams(fields), headers: { host: 'site.test', ...headers } }));

test('sends the note and redirects', async () => {
  const r = await post(good, { origin: 'https://site.test' });
  assert.equal(r.status, 303);
  assert.equal(r.headers.get('location'), '/contact/success');
  assert.equal(sent.length, 1);
  assert.equal(sent[0].body.ReplyTo, 'ann@example.com');
  assert.equal(sent[0].body.To, 'me@example.com');
  assert.match(sent[0].body.TextBody, /Hello\nthere[\s\S]*Sent from: home/);
});
test('a filled honeypot looks like success and sends nothing', async () => {
  assert.equal((await post({ ...good, 'bot-field': 'x' })).status, 303);
  assert.equal(sent.length, 0);
});
test('bad input is refused', async () => {
  for (const bad of [{ name: ' ' }, { message: '' }, { email: 'nope' }, { email: 'a@b.co, c@d.co' }, { message: 'x'.repeat(10_001) }]) {
    assert.equal((await post({ ...good, ...bad })).status, 400);
  }
  assert.equal(sent.length, 0);
});
test('a post from another site is refused', async () => {
  assert.equal((await post(good, { origin: 'https://elsewhere.test' })).status, 403);
  assert.equal(sent.length, 0);
});
test('a line break in the name stays out of the subject', async () => {
  await post({ ...good, name: 'Ann\r\nBcc: x@example.com' });
  assert.equal(sent[0].body.Subject, 'Website note from Ann Bcc: x@example.com');
});
test('a failed send tells the visitor', async () => {
  answer = () => new Response('{}', { status: 422 });
  const r = await post(good);
  assert.equal(r.status, 502);
  assert.match(await r.text(), /nick@theautomationfoundry\.com/);
  delete process.env.POSTMARK_SERVER_TOKEN;
  assert.equal((await post(good)).status, 502);
});
