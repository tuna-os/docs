import type {ReactNode} from 'react';
import {useId} from 'react';
import Link from '@docusaurus/Link';
import {GUIDE_STEPS} from '@site/src/data/guide-steps';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {createStore, useStore} from './store';
import styles from './guide.module.css';

// The address of a step icon. One style for all of them, drawn for this guide.
function useIconUrl(): (name: string) => string {
  const base = useBaseUrl('/img/guide/');
  return (name) => `${base}icon-${name}.svg`;
}

// The ticks of the guide. One JSON object in localStorage: step ids and
// checklist ids that the reader ticked. It stays in this browser.
const checks = createStore<Record<string, boolean>>('tunaos-guide-checks-v1', {});

function toggle(id: string, value: boolean): void {
  const next = {...checks.get()};
  if (value) next[id] = true;
  else delete next[id];
  checks.set(next);
}

// One line of a checklist. The big box is easy to tap on a phone.
export function Check({id, children}: {id: string; children: ReactNode}): ReactNode {
  const ticked = useStore(checks)[id] === true;
  const inputId = useId();
  return (
    <div className={styles.check}>
      <input id={inputId} type="checkbox" checked={ticked} onChange={(e) => toggle(id, e.target.checked)} />
      <label htmlFor={inputId}>{children}</label>
    </div>
  );
}

export function Checklist({title, children}: {title: string; children: ReactNode}): ReactNode {
  return (
    <section className={styles.checklist} aria-label={title}>
      <p className={styles.checklistTitle}>{title}</p>
      {children}
      <p className={styles.small}>Your ticks stay in this browser. Nothing is sent anywhere.</p>
    </section>
  );
}

// The big button at the end of a step. One action: it marks the step done
// and moves on. A step with no next page keeps the plain toggle, so the
// reader can still undo the tick there; the guide index can clear all ticks.
export function StepDone({id, next}: {id: string; next?: {to: string; label: string}}): ReactNode {
  const ticked = useStore(checks)[id] === true;
  if (next) {
    const dest = next.label.replace(/^Next: /, '');
    return (
      <div className={styles.stepDone}>
        <Link
          className="button button--primary button--lg"
          to={next.to}
          onClick={() => toggle(id, true)}>
          {ticked ? `Done — continue: ${dest}` : `Mark done and continue: ${dest}`}
        </Link>
      </div>
    );
  }
  return (
    <div className={styles.stepDone}>
      <button
        type="button"
        className={`button ${ticked ? 'button--success' : 'button--primary'} button--lg`}
        aria-pressed={ticked}
        onClick={() => toggle(id, !ticked)}>
        {ticked ? 'Done. Tap to undo' : 'I finished this step'}
      </button>
    </div>
  );
}

// The header of a step page: where you are in the seven steps.
export function StepHeader({n}: {n: number}): ReactNode {
  const done = useStore(checks);
  const step = GUIDE_STEPS[n - 1];
  const iconUrl = useIconUrl();
  const mark = useBaseUrl('/img/identity/emoji/tunaos.svg');
  return (
    <div className={styles.stepHeader}>
      <div className={styles.stepTop}>
        <img className={styles.stepIcon} src={iconUrl(step.icon)} width={44} height={44} alt="" />
        <p className={styles.stepKicker}>
          <img src={mark} width={18} height={18} alt="" className={styles.mark} />{' '}
          Step {n} of {GUIDE_STEPS.length}
          <span aria-hidden="true"> · </span>
          <span>{step.time}</span>
        </p>
      </div>
      <p className={styles.helpLine}>
        Stuck? <Link to="/docs/install-guide/troubleshooting">Here is help</Link>. Or{' '}
        <a href="https://matrix.to/#/%23tunaos:reilly.asia">ask in the community chat</a>.
      </p>
      <nav aria-label="Steps of the guide">
        <ol className={styles.segments}>
          {GUIDE_STEPS.map((s) => (
            <li key={s.n}>
              <Link
                to={s.to}
                className={`${styles.segment} ${s.n === n ? styles.segmentHere : ''} ${done[s.id] ? styles.segmentDone : ''}`}
                aria-current={s.n === n ? 'step' : undefined}
                title={s.title}>
                <span className={styles.srOnly}>
                  Step {s.n}: {s.short}
                  {done[s.id] ? ' (done)' : ''}
                </span>
                <span aria-hidden="true">{s.n}</span>
              </Link>
            </li>
          ))}
        </ol>
      </nav>
    </div>
  );
}

// The list of steps on the first page, with the ticks and the next step.
export function GuideProgress(): ReactNode {
  const done = useStore(checks);
  const iconUrl = useIconUrl();
  const finished = GUIDE_STEPS.filter((s) => done[s.id]).length;
  const next = GUIDE_STEPS.find((s) => !done[s.id]);
  return (
    <section className={styles.progress} aria-label="Your progress">
      <p className={styles.progressLine}>
        <strong>
          {finished} of {GUIDE_STEPS.length} steps done
        </strong>
        {next ? '' : '. All done.'}
      </p>
      <div className={styles.bar} role="progressbar" aria-valuemin={0} aria-valuemax={GUIDE_STEPS.length} aria-valuenow={finished} aria-label="Steps done">
        <span style={{width: `${(finished / GUIDE_STEPS.length) * 100}%`}} />
      </div>
      <ol className={styles.stepList}>
        {GUIDE_STEPS.map((s) => (
          <li key={s.n} className={done[s.id] ? styles.stepListDone : undefined}>
            <Link to={s.to} className={styles.stepCard}>
              <img className={styles.stepIcon} src={iconUrl(s.icon)} width={44} height={44} alt="" loading="lazy" />
              <span className={styles.stepNum} aria-hidden="true">
                {done[s.id] ? '✓' : s.n}
              </span>
              <span className={styles.stepText}>
                <strong>
                  <span className={styles.srOnly}>Step {s.n}: </span>
                  {s.title}
                </strong>
                <span className={styles.stepTime}>{s.time}{done[s.id] ? ', done' : ''}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
      <div className={styles.progressActions}>
        {next && (
          <Link className="button button--primary button--lg" to={next.to}>
            {finished === 0 ? 'Start with Step 1' : `Continue with Step ${next.n}`}
          </Link>
        )}
        {finished > 0 && (
          <button type="button" className="button button--link" onClick={() => checks.set({})}>
            Clear my ticks
          </button>
        )}
      </div>
    </section>
  );
}
