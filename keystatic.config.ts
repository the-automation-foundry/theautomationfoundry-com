import { config, fields, collection } from '@keystatic/core';
import { wrapper } from '@keystatic/core/content-components';

const isProd = process.env.NODE_ENV === 'production';

export default config({
  storage: isProd
    ? {
        kind: 'github',
        repo: { owner: 'the-automation-foundry', name: 'theautomationfoundry-com' },
      }
    : { kind: 'local' },
  collections: {
    writing: collection({
      label: 'Writing',
      slugField: 'title',
      path: 'src/content/writing/*',
      format: { contentField: 'content' },
      schema: {
        title: fields.slug({ name: { label: 'Title' } }),
        description: fields.text({ label: 'Description', multiline: true }),
        pubDate: fields.date({ label: 'Publish Date', validation: { isRequired: true } }),
        updatedDate: fields.date({ label: 'Updated Date' }),
        draft: fields.checkbox({ label: 'Draft', defaultValue: false }),
        image: fields.image({
          label: 'Cover Image',
          directory: 'public/images/writing',
          publicPath: '/images/writing/',
        }),
        imageAlt: fields.text({ label: 'Image Alt Text' }),
        tags: fields.array(fields.text({ label: 'Tag' }), {
          label: 'Tags',
          itemLabel: (props) => props.value,
        }),
        applyPrompt: fields.text({
          label: 'Apply-it Prompt',
          multiline: true,
          description:
            'Copy-paste prompt readers can take to their AI chat to apply this piece to their own context. Rendered as the "Take this further" block at the end of the post.',
        }),
        content: fields.markdoc({
          label: 'Content',
          components: {
            prompt: wrapper({
              label: 'Prompt',
              description: 'A prompt shown as a styled, copyable block.',
              schema: {
                label: fields.text({ label: 'Label', defaultValue: 'Prompt' }),
              },
            }),
            callout: wrapper({
              label: 'Callout',
              schema: {
                type: fields.select({
                  label: 'Type',
                  options: [
                    { label: 'Info', value: 'info' },
                    { label: 'Success', value: 'success' },
                    { label: 'Warning', value: 'warning' },
                    { label: 'Error', value: 'error' },
                  ],
                  defaultValue: 'info',
                }),
              },
            }),
          },
        }),
      },
    }),
    projects: collection({
      label: 'Projects',
      slugField: 'title',
      path: 'src/content/projects/*',
      format: { contentField: 'content' },
      schema: {
        title: fields.slug({ name: { label: 'Title' } }),
        description: fields.text({ label: 'Description', multiline: true }),
        date: fields.date({ label: 'Date', validation: { isRequired: true } }),
        image: fields.image({
          label: 'Cover Image',
          directory: 'public/images/projects',
          publicPath: '/images/projects/',
        }),
        imageAlt: fields.text({ label: 'Image Alt Text' }),
        url: fields.url({ label: 'Project URL' }),
        tags: fields.array(fields.text({ label: 'Tag' }), {
          label: 'Tags',
          itemLabel: (props) => props.value,
        }),
        featured: fields.checkbox({ label: 'Featured', defaultValue: false }),
        content: fields.markdoc({ label: 'Content' }),
      },
    }),
  },
});
