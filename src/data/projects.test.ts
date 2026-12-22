import {describe, expect, it} from 'vitest';
import {existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {
  BUILDSTREAM_VARIANTS,
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  PROJECTS,
  STATUS_LABELS,
  getProject,
} from './projects';

const repoRoot = resolve(__dirname, '../..');

describe('PROJECTS registry', () => {
  it('gives every project a unique, URL-safe id', () => {
    const ids = PROJECTS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it('uses only known statuses and categories, and every category has a project', () => {
    for (const p of PROJECTS) {
      expect(Object.keys(STATUS_LABELS), `${p.id} status`).toContain(p.status);
      expect(CATEGORY_ORDER, `${p.id} category`).toContain(p.category);
    }
    for (const category of CATEGORY_ORDER) {
      expect(CATEGORY_LABELS[category]).toBeDefined();
      expect(PROJECTS.some((p) => p.category === category), `category ${category}`).toBe(true);
    }
  });

  it('points docs only at a tree or page the sync has created', () => {
    for (const p of PROJECTS.filter((x) => x.docs)) {
      const rel = p.docs!.replace(/^\/docs\//, '');
      expect(p.docs, `${p.id} docs`).toMatch(/^\/docs\/[a-z0-9][\w/-]*$/);
      const found = ['', '.md', '.mdx'].some((ext) => existsSync(resolve(repoRoot, 'docs', rel + ext)));
      expect(found, `${p.id} docs ${p.docs}`).toBe(true);
    }
  });

  it('links in-org projects to a tuna-os repository and external ones to their own link', () => {
    for (const p of PROJECTS) {
      expect(p.repo, `${p.id} repo`).toMatch(/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/);
      if (p.external) {
        expect(p.externalLink, `${p.id} externalLink`).toMatch(/^https:\/\//);
      } else {
        expect(p.repo.toLowerCase(), `${p.id} repo`).toMatch(/^https:\/\/github\.com\/tuna-os\//);
      }
    }
  });

  it('gives every project 6-digit hex accents and at least one feature', () => {
    for (const p of PROJECTS) {
      expect(p.accent, `${p.id} accent`).toMatch(/^#[0-9a-f]{6}$/i);
      expect(p.accent2, `${p.id} accent2`).toMatch(/^#[0-9a-f]{6}$/i);
      expect(p.features.length, `${p.id} features`).toBeGreaterThan(0);
    }
  });

  it('writes Flatpak ids as reverse-DNS app ids', () => {
    for (const p of PROJECTS) {
      for (const id of [p.flathub, p.flatpakRust].filter((x): x is string => Boolean(x))) {
        expect(id, `${p.id} flatpak id`).toMatch(/^[A-Za-z0-9_-]+(\.[A-Za-z0-9_-]+){2,}$/);
      }
    }
  });
});

describe('getProject', () => {
  it('finds a project by id and returns undefined for an unknown id', () => {
    for (const p of PROJECTS) expect(getProject(p.id)).toBe(p);
    expect(getProject('no-such-project')).toBeUndefined();
    expect(getProject('')).toBeUndefined();
  });
});

describe('BUILDSTREAM_VARIANTS', () => {
  it('is exactly the projects that declare a buildstream block, in registry order', () => {
    const expected = PROJECTS.filter((p) => p.buildstream !== undefined).map((p) => p.id);
    expect(BUILDSTREAM_VARIANTS.map((p) => p.id)).toEqual(expected);
    expect(expected.length).toBeGreaterThan(0);
  });

  it('names a base and desktop, and a published image or a build target, for each', () => {
    for (const p of BUILDSTREAM_VARIANTS) {
      expect(p.buildstream.base, `${p.id} base`).toBeTruthy();
      expect(p.buildstream.desktop, `${p.id} desktop`).toBeTruthy();
      expect(Boolean(p.buildstream.image || p.buildstream.target), `${p.id} image or target`).toBe(true);
    }
  });

  it('lists Ohio as an alpha image with the Tuna desktop, and says how to get it', () => {
    const ohio = BUILDSTREAM_VARIANTS.find((p) => p.id === 'ohio');
    expect(ohio?.status).toBe('alpha');
    expect(ohio?.buildstream.desktop).toBe('Tuna Desktop');
    expect(ohio?.buildstream.image).toBe('ghcr.io/tuna-os/ohio:stable');
    expect(ohio?.cta?.to).toBe('/download#ohio');
  });
});
