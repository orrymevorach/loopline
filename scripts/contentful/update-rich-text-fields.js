/* eslint-disable no-console */
require('dotenv').config({ path: '.env.local' });

const { request } = require('./setup');

// Gives every rich text field in the space the same formatting options, so
// editors can use bold, italic, underline, headings, lists, quotes, dividers
// and links anywhere. components/shared/RichText/rich-text-config.js renders
// all of these. Embedded entries, assets and tables are left out because the
// website does not render them.
//
// Usage: node scripts/contentful/update-rich-text-fields.js [--dry-run]

const RICH_TEXT_VALIDATIONS = [
  {
    enabledMarks: ['bold', 'italic', 'underline'],
    message: 'Only bold, italic and underline are allowed',
  },
  {
    enabledNodeTypes: [
      'heading-1',
      'heading-2',
      'heading-3',
      'ordered-list',
      'unordered-list',
      'blockquote',
      'hr',
      'hyperlink',
    ],
    message:
      'Only headings 1 to 3, lists, quotes, dividers and links to URLs are allowed',
  },
  { nodes: {} },
];

const isDryRun = process.argv.includes('--dry-run');

const hasStandardValidations = field =>
  JSON.stringify(field.validations) === JSON.stringify(RICH_TEXT_VALIDATIONS);

async function updateContentType(contentType) {
  const richTextFields = contentType.fields.filter(
    field => field.type === 'RichText' && !hasStandardValidations(field),
  );
  if (!richTextFields.length) return;

  const fieldNames = richTextFields.map(field => field.id).join(', ');
  const { sys } = contentType;

  // Publishing the content type would also publish anyone's unsaved model
  // changes, so leave those types for a person to look at.
  const hasUnpublishedChanges =
    !sys.publishedVersion || sys.version !== sys.publishedVersion + 1;
  if (hasUnpublishedChanges) {
    console.log(
      `Skipped "${sys.id}" (${fieldNames}): it has unpublished model changes.`,
    );
    return;
  }

  if (isDryRun) {
    console.log(`Would update "${sys.id}": ${fieldNames}`);
    return;
  }

  const fields = contentType.fields.map(field =>
    field.type === 'RichText'
      ? { ...field, validations: RICH_TEXT_VALIDATIONS }
      : field,
  );

  const updated = await request(`/content_types/${sys.id}`, {
    method: 'PUT',
    body: JSON.stringify({
      name: contentType.name,
      description: contentType.description,
      displayField: contentType.displayField,
      fields,
    }),
    headers: { 'X-Contentful-Version': String(sys.version) },
  });

  await request(`/content_types/${sys.id}/published`, {
    method: 'PUT',
    headers: { 'X-Contentful-Version': String(updated.sys.version) },
  });

  console.log(`Updated and published "${sys.id}": ${fieldNames}`);
}

async function run() {
  const { items } = await request('/content_types?limit=1000');

  for (const contentType of items) {
    await updateContentType(contentType);
  }

  console.log('Done.');
}

run().catch(error => {
  console.error('Failed to update rich text fields:', error.message || error);
  process.exit(1);
});
