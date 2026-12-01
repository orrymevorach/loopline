import { getMedia, getResizedImageUrl } from '@/lib/contentful-utils';

// Button.jsx takes colour as boolean props: isPurple, isCream, isNavy, isYellow.
const colourProp = colour => {
  if (!colour) return {};
  return { [`is${colour.trim()}`]: true };
};

export function formatCarouselSlides(slides) {
  if (!slides?.length) return [];

  return slides
    .filter(slide => slide?.fields)
    .map(({ sys, fields }) => ({
      id: sys.id,
      heading: fields.heading || null,
      title: fields.title || '',
      image: getResizedImageUrl(getMedia(fields.image)?.src) || null,
      actions: (fields.buttons || [])
        .filter(button => button?.fields)
        .map(button => ({
          id: button.sys.id,
          label: button.fields.text || '',
          href: button.fields.href || '',
          ...colourProp(button.fields.colour),
        })),
    }));
}

export function formatEvent(event) {
  if (!event?.fields) return null;

  const { fields } = event;
  return {
    id: event.sys.id,
    name: fields.eventName || '',
    date: fields.date || '',
    startDate: fields.startDate || null,
    endDate: fields.endDate || null,
    ticketLink: fields.ticketLink?.trim() || '',
    description: fields.description || null,
    shortenedDescriptionSummary: fields.shortenedDescriptionSummary || null,
    image: getMedia(fields.image),
  };
}

// The Calendar Image page block returns its fields directly, so this reads
// the poster asset from `fields.image` and returns null when none is uploaded.
export function formatCalendarImage(calendarImageFields) {
  const media = getMedia(calendarImageFields?.image);
  if (!media) return null;

  return {
    ...media,
    alt: media.alt || calendarImageFields.title || 'Loopline events calendar',
  };
}

export function formatHours(hours) {
  if (!hours?.length) return [];

  return hours
    .filter(entry => entry?.fields)
    .map(({ sys, fields }) => ({
      id: sys.id,
      title: fields.title || '',
      details: fields.details || [],
    }));
}

export function formatMenus(menus) {
  if (!menus?.length) return [];

  return menus
    .filter(menu => menu?.fields)
    .map(({ sys, fields }) => ({
      id: sys.id,
      label: fields.label || '',
      pdf: getMedia(fields.pdf)?.src || null,
      link: fields.link || '',
    }));
}

// Reads the Images field (one or more photos, shown as a carousel). Entries
// that have not been moved over yet still have only the older single Image
// field, so fall back to it.
function getImages(fields) {
  const assets = fields.images?.length ? fields.images : [fields.image];
  return assets.map(getMedia).filter(Boolean);
}

// Page Intro blocks (Wine Bar, Events, Private Events) return their fields
// directly. Returns null when the page has no published intro; the page then
// renders without its heading, copy and photo rather than erroring.
export function formatPageIntro(intro) {
  if (!intro) return null;

  return {
    heading: intro.heading || null,
    description: intro.description || null,
    // The entry's alt text describes the first photo; later photos use their
    // own asset title.
    images: getImages(intro).map((media, index) => {
      const alt =
        index === 0
          ? intro.imageAlt || media.alt
          : media.alt || intro.imageAlt;
      return { ...media, alt: alt || '' };
    }),
  };
}

export function formatAbout(about) {
  if (!about) return null;

  return {
    description: about.description || null,
    images: getImages(about),
  };
}

export function formatStaffMembers(staffMembers) {
  if (!staffMembers?.length) return [];

  const usedAnchors = new Set();

  return staffMembers
    .filter(staffMember => staffMember?.fields)
    .map(({ sys, fields }) => {
      const name = fields.name || '';
      const nameSlug = name
        .normalize('NFKD')
        .replace(/\p{M}/gu, '')
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, '-')
        .replace(/^-+|-+$/g, '') || 'staff';
      let anchor = nameSlug;
      let suffix = 2;

      while (usedAnchors.has(anchor)) {
        anchor = `${nameSlug}-${suffix++}`;
      }
      usedAnchors.add(anchor);

      return {
        id: sys.id,
        anchor,
        name,
        description: fields.information || fields.description || null,
        image: getMedia(fields.image),
        staffPick: fields.staffPicks || fields.staffPick || null,
      };
    });
}

export function formatFunFacts(funFacts) {
  if (!funFacts) return null;

  return {
    title: funFacts.title || '',
    facts: funFacts.facts || [],
  };
}
