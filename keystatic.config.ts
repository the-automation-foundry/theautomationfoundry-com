import { config, fields, collection, singleton } from '@keystatic/core';
import { wrapper } from '@keystatic/core/content-components';

const isProd = process.env.NODE_ENV === 'production';

/** A short list whose items open with a few bold words. */
const points = (label: string) =>
  fields.array(
    fields.object({ lead: fields.text({ label: 'Bold opening' }), body: fields.text({ label: 'Rest of the line', multiline: true }) }),
    { label, itemLabel: (props) => props.fields.lead.value },
  );

export default config({
  storage: isProd
    ? {
        kind: 'github',
        repo: { owner: 'the-automation-foundry', name: 'theautomationfoundry-com' },
      }
    : { kind: 'local' },
  singletons: {
    offer: singleton({
      label: 'Offer page',
      path: 'src/content/offer',
      format: { data: 'json' },
      schema: {
        bookingUrl: fields.url({
          label: 'Fit-call booking link',
          description: 'The Cal.com event link. While this is empty the fit-call buttons stay off the page.',
        }),
        section3: fields.object(
          {
            optionsHeading: fields.text({ label: 'Options heading' }),
            options: fields.array(
              fields.object({
                title: fields.text({ label: 'Option' }),
                body: fields.text({ label: 'What it costs you', multiline: true }),
              }),
              { label: 'Options', itemLabel: (props) => props.fields.title.value },
            ),
            modelHeading: fields.text({ label: 'Option 5 heading' }),
            modelAside: fields.text({ label: 'Option 5 handwritten note' }),
            anyHeading: fields.text({ label: 'Any fractional partner: heading' }),
            any: points('Any fractional partner'),
            meHeading: fields.text({ label: 'If it is me: heading' }),
            me: points('If it is me'),
          },
          { label: 'Section 3: The five options' },
        ),
        section4: fields.object(
          {
            heading: fields.text({ label: 'Heading' }),
            steps: fields.array(
              fields.object({
                title: fields.text({ label: 'Step' }),
                meta: fields.text({ label: 'Price and length' }),
                body: fields.text({ label: 'Body', multiline: true }),
              }),
              { label: 'Steps', itemLabel: (props) => props.fields.title.value },
            ),
          },
          { label: "Section 4: How we'd work together" },
        ),
        proof: fields.object(
          {
            heading: fields.text({ label: 'Heading' }),
            cases: fields.array(
              fields.object({
                title: fields.text({ label: 'Title on the book' }),
                kind: fields.text({ label: 'Who it was for', description: 'Never the client’s name unless they agreed.' }),
                before: fields.text({ label: 'What was going on', multiline: true }),
                work: fields.text({ label: 'What we did', multiline: true }),
                after: fields.text({ label: 'What changed', multiline: true }),
                note: fields.text({ label: 'Small print' }),
              }),
              { label: 'Case studies', itemLabel: (props) => props.fields.title.value },
            ),
            vignettes: fields.array(fields.text({ label: 'Vignette', multiline: true }), {
              label: 'Vignettes',
              itemLabel: (props) => props.value.slice(0, 60),
            }),
            testimonials: fields.array(
              fields.object({
                quote: fields.text({ label: 'Quote', multiline: true }),
                name: fields.text({ label: 'Name' }),
                role: fields.text({ label: 'Role' }),
              }),
              { label: 'Testimonials', itemLabel: (props) => props.fields.name.value },
            ),
          },
          {
            label: "Section 5: Work I've done",
            description: 'The whole section stays off the page until there is at least one vignette or a second testimonial. The first testimonial shows beside the booking box.',
          },
        ),
        section8: fields.object(
          {
            heading: fields.text({ label: 'Heading' }),
            opening: fields.text({ label: 'Opening', multiline: true }),
            turn: fields.text({
              label: 'The turn',
              multiline: true,
              description: 'One specific moment. Left off the page while empty.',
            }),
            middle: fields.text({ label: 'Middle', multiline: true, description: 'Leave a blank line between paragraphs.' }),
            closing: fields.text({ label: 'Closing line', multiline: true, description: 'Left off the page while empty.' }),
            beliefsHeading: fields.text({ label: 'Beliefs heading' }),
            beliefs: points('Beliefs'),
          },
          { label: 'Section 8: About me' },
        ),
      },
    }),
  },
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
  },
});
