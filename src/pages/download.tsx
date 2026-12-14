import type {ReactNode} from 'react';
import clsx from 'clsx';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import Link from '@docusaurus/Link';
import InstallChooser from '@site/src/components/InstallChooser';
import page from '@site/src/css/page.module.css';
import styles from './download.module.css';

// The one place on the site that says how to install TunaOS. The home page,
// the navbar, the variant pages and the docs all link here.
export default function Download(): ReactNode {
  return (
    <Layout
      title="Download and install"
      description="Install TunaOS: make a USB installer with Escape Hatch, try it from Windows and keep Windows, or switch from another Linux system.">
      <header className={page.hero}>
        <div className={page.heroInner}>
          <Heading as="h1" className={page.heroTitle}>
            Install TunaOS
          </Heading>
          <p className={page.heroLede}>
            There are three ways. Most people make a USB installer. To keep Windows, try it
            from Windows. Already on Linux? Open the third option. Coming from Windows?{' '}
            <Link to="/from-windows">One page walks through the whole move</Link>. It
            covers keeping Windows and replacing it, step by step. Ohio is Dakota with Tuna
            Desktop instead of GNOME Shell.{' '}
            <a href="#ohio">Get Ohio in the Linux section below</a>.
          </p>
        </div>
      </header>
      <main className={clsx('container', styles.main)}>
        <InstallChooser />
      </main>
    </Layout>
  );
}
