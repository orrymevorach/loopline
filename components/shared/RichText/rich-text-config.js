import Link from 'next/link';
import styles from './RichText.module.scss';
import { BLOCKS, INLINES, MARKS } from '@contentful/rich-text-types';

// Every rich text field in Contentful allows the same formatting (see
// scripts/contentful/update-rich-text-fields.js), and this one config renders
// all of it, so a link or bold word works the same way on every page.

// Matches pasted URLs and Instagram-style @handles. The lookbehind skips
// email addresses such as hello@loopline.ca, and handles cannot end in a dot
// so sentence punctuation stays outside the link.
const plainTextLinkPattern =
  /((?:https?:\/\/|www\.)[^\s<]+[^\s<.,;:!?)\]'"]|(?<![\w@/.])@[A-Za-z0-9_](?:[A-Za-z0-9._]*[A-Za-z0-9_])?)/gi;

const getInstagramHref = handle =>
  `https://www.instagram.com/${handle.slice(1)}/`;

const getLinkHref = uri => {
  if (uri.startsWith('@')) return getInstagramHref(uri);
  if (uri.startsWith('www.')) return `https://${uri}`;
  return uri;
};

const getHyperlinkText = node =>
  node.content.map(childNode => childNode.value || '').join('');

const getIsInternalLink = href => href.startsWith('/') || href.startsWith('#');

const InlineLink = ({ uri, children }) => {
  const href = getLinkHref(uri);
  const isInternalLink = getIsInternalLink(href);

  return (
    <Link
      href={href}
      className={styles.inlineLink}
      target={isInternalLink ? undefined : '_blank'}
      rel={isInternalLink ? undefined : 'noreferrer'}
    >
      {children}
    </Link>
  );
};

// Turn pasted URLs and @handles in plain text into clickable links, so editors
// do not have to add a Contentful hyperlink for each one.
const getLinkedTextSegments = (textSegment, lineIndex) =>
  textSegment.split(plainTextLinkPattern).map((textPart, partIndex) => {
    const isLinkText = partIndex % 2 === 1;

    if (!isLinkText) return textPart;

    return (
      <InlineLink key={`url-${lineIndex}-${partIndex}`} uri={textPart}>
        {textPart}
      </InlineLink>
    );
  });

export const sharedRichTextConfig = {
  renderMark: {
    [MARKS.BOLD]: text => <strong className={styles.bold}>{text}</strong>,
    [MARKS.ITALIC]: text => <em className={styles.italic}>{text}</em>,
    [MARKS.UNDERLINE]: text => <span className={styles.underline}>{text}</span>,
  },
  renderNode: {
    [BLOCKS.PARAGRAPH]: (node, children) => (
      <p className={styles.richText}>{children}</p>
    ),
    [BLOCKS.HEADING_1]: (node, children) => (
      <h1 className={styles.title}>{children}</h1>
    ),
    [BLOCKS.HEADING_2]: (node, children) => (
      <h2 className={styles.title}>{children}</h2>
    ),
    [BLOCKS.HEADING_3]: (node, children) => (
      <h3 className={styles.subheading}>{children}</h3>
    ),
    [BLOCKS.UL_LIST]: (node, children) => (
      <ul className={styles.unorderedList}>{children}</ul>
    ),
    [BLOCKS.OL_LIST]: (node, children) => (
      <ol className={styles.orderedList}>{children}</ol>
    ),
    [BLOCKS.QUOTE]: (node, children) => (
      <blockquote className={styles.quote}>{children}</blockquote>
    ),
    [BLOCKS.HR]: () => <hr className={styles.divider} />,
    // Render the link text without auto-linking, so an explicit Contentful
    // link such as "@bordheaux" keeps its own URL and is not nested in a
    // second Instagram link.
    [INLINES.HYPERLINK]: node => (
      <InlineLink uri={node.data.uri}>{getHyperlinkText(node)}</InlineLink>
    ),
  },
  renderText: text => {
    return text.split('\n').reduce((children, textSegment, index) => {
      return [
        ...children,
        index > 0 && <br key={`line-break-${index}`} />,
        ...getLinkedTextSegments(textSegment, index),
      ];
    }, []);
  },
};

// Same as the shared config, but paragraphs take the given class instead so
// rich text can match a page's existing paragraph styling.
export const getParagraphRichTextConfig = className => ({
  ...sharedRichTextConfig,
  renderNode: {
    ...sharedRichTextConfig.renderNode,
    [BLOCKS.PARAGRAPH]: (node, children) => <p className={className}>{children}</p>,
  },
});
