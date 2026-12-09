import type {ReactNode} from 'react';
import ProjectLanding from '@site/src/components/ProjectLanding';
import {getProject} from '@site/src/data/projects';

export default function TunaDesktopPage(): ReactNode {
  return <ProjectLanding project={getProject('tuna-desktop')!} />;
}
