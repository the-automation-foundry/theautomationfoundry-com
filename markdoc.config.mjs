import { defineMarkdocConfig, component } from '@astrojs/markdoc/config';
import shiki from '@astrojs/markdoc/shiki';

export default defineMarkdocConfig({
  extends: [
    // Single dark theme: code panels sit on an Ink surface in both light and dark modes.
    shiki({ theme: 'vitesse-dark' }),
  ],
  tags: {
    prompt: {
      render: component('./src/components/Prompt.astro'),
      attributes: {
        label: { type: String },
      },
    },
    callout: {
      render: component('./src/components/Callout.astro'),
      attributes: {
        type: { type: String, default: 'info' },
      },
    },
  },
});
