import SplitSection from '@/components/shared/SplitSection/SplitSection';
import RichText from '@/components/shared/RichText/RichText';
import { getParagraphRichTextConfig } from '@/components/shared/RichText/rich-text-config';
import styles from './AboutHero.module.scss';

const richTextConfig = getParagraphRichTextConfig(styles.text);

export default function AboutHero({ description, images }) {
  if (!images?.length) return null;

  return (
    <SplitSection imageWidth={615} images={images} priority>
      <div className={styles.content}>
        <h1 className={styles.title}>About</h1>
        {description && (
          <RichText json={description} config={richTextConfig} />
        )}
      </div>
    </SplitSection>
  );
}
