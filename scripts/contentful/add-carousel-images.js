/* eslint-disable no-console */
require('dotenv').config({ path: '.env.local' });

const { request } = require('./setup');
const { getDefaultLocale, publish } = require('./entry-utils');

// Lets editors upload several photos for the image beside the About copy and
// the Wine Bar, Events and Private Events intros. The website shows them as a
// carousel (components/shared/ImageCarousel).
//
// Contentful cannot change a field from one image to many, so this:
// 1. adds an "Images" field to each content type,
// 2. copies each entry's current Image into it,
// 3. makes Images required and hides the old Image field from editors.
// The website falls back to the old Image field until step 2 has run.
//
// Usage: node scripts/contentful/add-carousel-images.js [--dry-run]

const CONTENT_TYPE_IDS = ['pageIntro', 'about'];

const isDryRun = process.argv.includes('--dry-run');

const imagesField = {
  id: 'images',
  name: 'Images',
  type: 'Array',
  localized: false,
  required: false,
  disabled: false,
  omitted: false,
  validations: [],
  items: {
    type: 'Link',
    linkType: 'Asset',
    validations: [{ linkMimetypeGroup: ['image'] }],
  },
};

const isCleanlyPublished = ({ sys }) =>
  Boolean(sys.publishedVersion) && sys.version === sys.publishedVersion + 1;

async function saveContentType(contentType, fields) {
  const { sys } = contentType;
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

  return request(`/content_types/${sys.id}/published`, {
    method: 'PUT',
    headers: { 'X-Contentful-Version': String(updated.sys.version) },
  });
}

async function addImagesField(contentType) {
  if (contentType.fields.some(field => field.id === 'images')) {
    console.log(`  Images field already exists.`);
    return contentType;
  }

  // Put Images where Image was, so the editor layout stays familiar.
  const imageIndex = contentType.fields.findIndex(
    field => field.id === 'image',
  );
  const fields = [...contentType.fields];
  fields.splice(imageIndex + 1, 0, imagesField);

  if (isDryRun) {
    console.log('  Would add the Images field.');
    return contentType;
  }

  const published = await saveContentType(contentType, fields);
  console.log('  Added the Images field.');
  return published;
}

// Publishes an entry only when it had no unpublished edits, so nobody's draft
// changes go live by accident.
async function copyImageToImages(contentTypeId, locale) {
  const { items } = await request(
    `/entries?content_type=${contentTypeId}&limit=1000`,
  );

  for (const entry of items) {
    const image = entry.fields.image?.[locale];
    const images = entry.fields.images?.[locale];
    if (!image || images?.length) continue;

    if (isDryRun) {
      console.log(`  Would copy the Image of entry "${entry.sys.id}".`);
      continue;
    }

    const wasCleanlyPublished = isCleanlyPublished(entry);
    const updated = await request(`/entries/${entry.sys.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        fields: { ...entry.fields, images: { [locale]: [image] } },
      }),
      headers: { 'X-Contentful-Version': String(entry.sys.version) },
    });

    if (wasCleanlyPublished) {
      await publish(`/entries/${entry.sys.id}`, updated.sys.version);
      console.log(`  Copied the Image of "${entry.sys.id}" and published it.`);
    } else {
      console.log(
        `  Copied the Image of "${entry.sys.id}", but left it unpublished because it has other unpublished edits.`,
      );
    }
  }
}

async function retireImageField(contentTypeId) {
  const contentType = await request(`/content_types/${contentTypeId}`);
  const imageField = contentType.fields.find(field => field.id === 'image');
  const images = contentType.fields.find(field => field.id === 'images');

  const isDone = images?.required && (!imageField || imageField.disabled);
  if (isDone) return;

  if (isDryRun) {
    console.log('  Would make Images required and hide the old Image field.');
    return;
  }

  const fields = contentType.fields.map(field => {
    if (field.id === 'images') return { ...field, required: true };
    if (field.id === 'image') {
      return { ...field, required: false, disabled: true };
    }
    return field;
  });

  await saveContentType(contentType, fields);
  console.log('  Made Images required and hid the old Image field.');
}

async function run() {
  const locale = await getDefaultLocale();
  console.log(`Using default locale "${locale}".\n`);

  for (const contentTypeId of CONTENT_TYPE_IDS) {
    console.log(`${contentTypeId}:`);
    const contentType = await request(`/content_types/${contentTypeId}`);

    if (!isCleanlyPublished(contentType)) {
      console.log(
        '  Skipped: the content type has unpublished model changes.\n',
      );
      continue;
    }

    await addImagesField(contentType);
    await copyImageToImages(contentTypeId, locale);
    await retireImageField(contentTypeId);
    console.log('');
  }
}

run().catch(error => {
  console.error('Failed to add carousel images:', error.message || error);
  process.exit(1);
});
