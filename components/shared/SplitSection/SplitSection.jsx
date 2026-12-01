import clsx from 'clsx';
import styles from './SplitSection.module.scss';
import ImageCarousel from '../ImageCarousel/ImageCarousel';

export default function SplitSection({
  classNames,
  children,
  imageWidth,
  images = [],
  priority,
  justifyContent = 'space-between',
  alignItems = 'flex-start',
}) {
  // Content from Contentful can be missing an image (e.g. an unpublished asset).
  const visibleImages = images.filter(image => image?.src);

  return (
    <section
      className={clsx(styles.section, classNames)}
      style={{ justifyContent, alignItems }}
    >
      {children}
      {visibleImages.length > 0 && (
        <ImageCarousel
          images={visibleImages}
          imageWidth={imageWidth}
          priority={priority}
        />
      )}
    </section>
  );
}
