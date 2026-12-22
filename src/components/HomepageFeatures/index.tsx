import type {ReactNode} from 'react';
import Heading from '@theme/Heading';
import Icon, {type IconName} from '@site/src/components/Icon';
import styles from './styles.module.css';

type FeatureItem = {
  icon: IconName;
  title: string;
  description: ReactNode;
};

const FeatureList: FeatureItem[] = [
  {
    icon: 'layers',
    title: 'BuildStream desktops',
    description: (
      <>
        Ohio, Athens, Tromsø, Brussels and Dakota use BuildStream for their
        desktop image recipes.
      </>
    ),
  },
  {
    icon: 'box',
    title: 'bootc OCI images',
    description: (
      <>
        Every image is a standard bootc OCI image. Pull it, boot it, or rebase{' '}
        onto it; updates are atomic and roll back to the previous image.
      </>
    ),
  },
  {
    icon: 'disc',
    title: 'Multi-boot media',
    description: (
      <>
        Tacklebox writes ISOs and USB drives holding several desktops, chosen{' '}
        at boot. File-level deduplication keeps the image size down.
      </>
    ),
  },
  {
    icon: 'grid',
    title: 'Desktop apps and CLI',
    description: (
      <>
        Tavern is a GTK4 front end for Homebrew on Linux. bluefin-cli configures{' '}
        shells and development environments from the terminal.
      </>
    ),
  },
  {
    icon: 'shield',
    title: 'Many bases, one experience',
    description: (
      <>
        GNOME, KDE and other desktops on AlmaLinux, CentOS Stream, Fedora, Ubuntu,{' '}
        Debian, Arch and openSUSE. Newer desktop versions are backported onto long-support bases.
      </>
    ),
  },
  {
    icon: 'users',
    title: 'Open source',
    description: (
      <>
        Everything here is open source, and much of the work lands upstream in{' '}
        freedesktop-sdk, GNOME OS, KDE and BuildStream.
      </>
    ),
  },
];

function Feature({icon, title, description, index}: FeatureItem & {index: string}) {
  return (
    <li className={styles.item}>
      <span className={styles.index}>{index}</span>
      <div className={styles.body}>
        <Heading as="h3" className={styles.title}>
          {title}
        </Heading>
        <p className={styles.desc}>{description}</p>
      </div>
      <span className={styles.icon}>
        <Icon name={icon} size={22} />
      </span>
    </li>
  );
}

export default function HomepageFeatures(): ReactNode {
  return (
    <ol className={styles.list}>
      {FeatureList.map((feature, idx) => (
        <Feature key={idx} {...feature} index={String(idx + 1).padStart(2, '0')} />
      ))}
    </ol>
  );
}
