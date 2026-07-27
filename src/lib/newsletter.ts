/**
 * Newsletter platform wiring — single source of truth for every SubscribeForm.
 *
 * Platform: Buttondown (https://buttondown.com)
 * - Keyless native-form subscribe: POST to embed-subscribe/<username> — no API
 *   key in the page, fully our own markup and styling.
 * - Double opt-in is enforced by Buttondown by default.
 * - `tag` records which page the signup came from (visible per-subscriber).
 *
 * Setup: create the Buttondown account, then replace USERNAME below.
 */
const USERNAME = 'thefoundry';

export const NEWSLETTER = {
  configured: USERNAME !== 'REPLACE_WITH_BUTTONDOWN_USERNAME',
  action: `https://buttondown.com/api/emails/embed-subscribe/${USERNAME}`,
  emailField: 'email',
  hiddenFields(context: string): Record<string, string> {
    return context ? { tag: context } : {};
  },
};
