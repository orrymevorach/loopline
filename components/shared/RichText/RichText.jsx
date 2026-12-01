import clsx from 'clsx';
import { documentToReactComponents } from '@contentful/rich-text-react-renderer';
import { sharedRichTextConfig } from './rich-text-config';
import styles from './RichText.module.scss';

// Documentation for @contentful/rich-text-react-renderer:
// https://www.contentful.com/blog/rich-text-field-tips-and-tricks/
// https://github.com/contentful/rich-text/tree/8b31b855f758fd8f26a041270903eadd6ebe337f/packages/rich-text-react-renderer
// https://www.npmjs.com/package/@contentful/rich-text-react-renderer/v/14.1.2

// Every paragraph, list and heading gets the same gap. A text area that needs
// different spacing can set --rich-text-gap on the class it passes in.
export default function RichText({
  json,
  config = null,
  classNames,
  refs,
  style = {},
}) {
  const configuration = config || sharedRichTextConfig;
  return (
    <div
      className={clsx(styles.container, classNames)}
      ref={refs}
      style={style}
    >
      {documentToReactComponents(json, configuration)}
    </div>
  );
}
