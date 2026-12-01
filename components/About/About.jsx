import AboutHero from './AboutHero/AboutHero';
import ContactForm from './ContactForm/ContactForm';
import StaffMembers from './StaffMembers/StaffMembers';
import image from 'public/about-banner.jpg';
import Image from 'next/image';
import styles from './About.module.scss';

export default function About({ about, staffMembers }) {
  return (
    <>
      <AboutHero description={about?.description} images={about?.images} />
      <StaffMembers staffMembers={staffMembers} />
      <ContactForm />
      <div className={styles.imageContainer}>
        <Image
          src={image.src}
          alt='A glass of wine beside a plate of toasted bread topped with tartare at Loopline'
          className={styles.image}
          width={image.width}
          height={image.height}
          quality={100}
        />
      </div>
    </>
  );
}
