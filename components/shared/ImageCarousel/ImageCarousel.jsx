'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import clsx from 'clsx';
import styles from './ImageCarousel.module.scss';

const SLIDE_INTERVAL_MS = 6000;

// The first image sets the frame's size, exactly as a single image would, and
// the rest fade in over it, cropped to the same shape. Dots only show when
// there is more than one image.
export default function ImageCarousel({ images, imageWidth, priority }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const hasMultipleImages = images.length > 1;

  // activeIndex is a dependency so choosing a dot restarts the timer.
  useEffect(() => {
    if (!hasMultipleImages) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }

    const timeout = window.setTimeout(() => {
      setActiveIndex(index => (index + 1) % images.length);
    }, SLIDE_INTERVAL_MS);

    return () => window.clearTimeout(timeout);
  }, [activeIndex, hasMultipleImages, images.length]);

  return (
    <div
      style={{ '--image-width': `${imageWidth}px` }}
      className={styles.frame}
    >
      {images.map((image, index) => {
        const isActive = index === activeIndex;

        return (
          <Image
            key={`${index}-${image.src}`}
            src={image.src}
            alt={image.alt || ''}
            width={image.width}
            height={image.height}
            className={clsx(
              styles.image,
              hasMultipleImages && styles.slide,
              index > 0 && styles.stackedSlide,
              isActive && styles.activeSlide,
            )}
            priority={priority && index === 0}
            aria-hidden={hasMultipleImages && !isActive ? true : undefined}
          />
        );
      })}

      {hasMultipleImages && (
        <div className={styles.dots} aria-label='Choose a photo'>
          {images.map((image, index) => (
            <button
              key={`${index}-${image.src}`}
              type='button'
              className={clsx(
                styles.dot,
                index === activeIndex && styles.activeDot,
              )}
              aria-label={`Show photo ${index + 1}`}
              aria-current={index === activeIndex ? 'true' : undefined}
              onClick={() => setActiveIndex(index)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
