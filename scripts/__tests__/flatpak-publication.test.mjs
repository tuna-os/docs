// Exercise the publish job's actual shell blocks with real local Git repos,
// OCI layouts, icon preparation and sanity checks. GHCR, the GitHub clone URL
// and the shared update-flatpak-index action are replaced, so failure cases
// cannot contact production. tuna-os/.github tests the action itself.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const workflow = readFileSync(join(repo, '.github/workflows/build-flatpaks.yml'), 'utf8');
const indexAction = 'tuna-os/.github/.github/actions/update-flatpak-index';
// Read literal run blocks, working-directory values and index action inputs
// without a YAML package.
const steps = workflow.slice(workflow.indexOf('\n  publish:')).split(/(?=^      - )/m)
  .filter(step => /^        run: \|$/m.test(step) || step.includes(`uses: ${indexAction}@`))
  .map(step => ({
    cwd: step.match(/^        working-directory: (.+)$/m)?.[1] ?? '.',
    run: step.match(/^        run: \|\n((?:^          .*\n|^\n)+)/m)?.[1]
      .replace(/^          /gm, ''),
    inputs: Object.fromEntries([...step.matchAll(/^          ([a-z-]+): (.+)$/gm)]
      .map(([, key, value]) => [key, value])),
  }));
const indexSteps = steps.filter(step => !step.run);
// The apps that the build job uploads as oci-<name> artifacts.
const builtApps = [...workflow.slice(0, workflow.indexOf('\n    steps:'))
  .matchAll(/^          - name: (\S+)\n            id: (\S+)$/gm)]
  .map(([, name, id]) => ({name, id}));
const realGit = spawnSync('which', ['git'], {encoding: 'utf8'}).stdout.trim();

function command(executable, args, cwd, env = process.env) {
  const result = spawnSync(executable, args, {cwd, env, encoding: 'utf8'});
  assert.ifError(result.error);
  return result;
}

// The fixture remote is a bare repository. Allow it even when the host sets
// safe.bareRepository=explicit.
function git(cwd, ...args) {
  const result = command(realGit, ['-c', 'safe.bareRepository=all', ...args], cwd);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}

function write(path, content) {
  mkdirSync(dirname(path), {recursive: true});
  writeFileSync(path, content);
}

function labels(id) {
  // The icon preparer checks the PNG signature and IHDR dimensions.
  const png = Buffer.alloc(24);
  Buffer.from('89504e470d0a1a0a', 'hex').copy(png);
  png.writeUInt32BE(128, 16);
  png.writeUInt32BE(128, 20);
  return {
    'org.flatpak.ref': `app/${id}/x86_64/stable`,
    'org.flatpak.metadata': '[Application]\n',
    'org.freedesktop.appstream.appdata': `<components><component><id>${id}</id></component></components>`,
    'org.freedesktop.appstream.icon-128': `data:image/png;base64,${png.toString('base64')}`,
  };
}

function oci(dir, imageLabels) {
  function blob(value) {
    const json = JSON.stringify(value);
    const hash = createHash('sha256').update(json).digest('hex');
    write(join(dir, 'blobs/sha256', hash), json);
    return `sha256:${hash}`;
  }
  const config = blob({architecture: 'amd64', os: 'linux', config: {Labels: imageLabels}});
  const digest = blob({config: {digest: config}});
  write(join(dir, 'index.json'), JSON.stringify({manifests: [{digest}]}));
  return digest;
}

// Stand-in for the shared action: one entry per call, and a nonzero status when
// the layout or a required label is missing.
function updateIndex(work, inputs) {
  const layout = join(work, inputs['oci-dir']);
  const fail = stderr => ({status: 1, stdout: '', stderr});
  if (!existsSync(join(layout, 'index.json'))) return fail(`index.json not found in ${layout}`);
  const blob = digest => JSON.parse(readFileSync(join(layout, 'blobs/sha256', digest.split(':')[1]), 'utf8'));
  const {digest} = JSON.parse(readFileSync(join(layout, 'index.json'), 'utf8')).manifests[0];
  const config = blob(blob(digest).config.digest);
  if (!config.config.Labels['org.flatpak.metadata']) return fail('Missing required label(s): org.flatpak.metadata');
  const file = join(work, inputs['index-file']);
  const index = JSON.parse(readFileSync(file, 'utf8'));
  index.Results.push({Name: inputs['repo-name'], Images: [{
    Digest: digest, MediaType: 'application/vnd.oci.image.manifest.v1+json',
    OS: config.os, Architecture: config.architecture,
    Tags: inputs.tags.split(' '), Labels: config.config.Labels,
  }]});
  writeFileSync(file, JSON.stringify(index));
  return {status: 0, stdout: '', stderr: ''};
}

function publish(options = {}) {
  const root = mkdtempSync(join(tmpdir(), 'flatpak-publication-'));
  try {
    const source = join(root, 'source');
    const work = join(root, 'work');
    const remote = join(root, 'remote.git');
    const bin = join(root, 'bin');
    mkdirSync(source);
    mkdirSync(work);
    mkdirSync(bin);
    for (const file of ['.github/scripts/check-flatpak-remote.py', 'scripts/prepare-flatpak-icons.mjs', 'scripts/flatpak-icons.mjs']) {
      mkdirSync(dirname(join(source, file)), {recursive: true});
      copyFileSync(join(repo, file), join(source, file));
    }
    const apps = builtApps.map(({name, id}) => ({
      name: `tuna-os/${name}`, id, archs: options.archs ?? ['amd64'],
    }));
    write(join(source, 'static/flatpak/expected-apps.json'), JSON.stringify({apps}));
    write(join(source, 'static/flatpak/index/static'), JSON.stringify({Registry: 'https://ghcr.io', Results: []}));
    write(join(source, 'static/flatpak/tuna-os.flatpakrepo'),
      'DefaultBranch=stable\n' + (options.noAuthenticator ? '' : 'AuthenticatorName=org.flatpak.Authenticator.Oci\n'));
    const digests = new Map();
    for (const app of apps) {
      const name = app.name.split('/')[1];
      write(join(source, `static/flatpak/appstream/${app.id}.flatpakref`), `Name=${app.id}\n`);
      if (options.noArtifacts) continue;
      const imageLabels = labels(options.wrongId ? `org.unexpected.${name}` : app.id);
      if (options.noMetadata) delete imageLabels['org.flatpak.metadata'];
      if (options.noAppstream) delete imageLabels['org.freedesktop.appstream.appdata'];
      if (options.noIcon) delete imageLabels['org.freedesktop.appstream.icon-128'];
      digests.set(app.name, oci(join(work, 'artifacts', `oci-${name}`), imageLabels));
    }
    git(source, 'init', '-b', 'main');
    git(source, 'config', 'user.name', 'Flatpak test');
    git(source, 'config', 'user.email', 'flatpak-test@example.invalid');
    git(source, 'add', '.');
    git(source, 'commit', '-m', 'Initial fixture');
    git(root, 'clone', '--bare', source, remote);
    const before = git(remote, 'rev-parse', 'main');
    write(join(bin, 'git'), `#!/usr/bin/env bash
if [ "$1" = clone ]; then
  exec "$REAL_GIT" clone --branch main "$TEST_REMOTE" index-repo
fi
exec "$REAL_GIT" "$@"
`);
    write(join(bin, 'skopeo'), `#!/usr/bin/env bash
printf '%s\\n' "$*" >> "$TEST_REGISTRY_LOG"
if [ "$1" = login ]; then cat >/dev/null; fi
if [ "$1" = copy ] && [ "$TEST_FAIL_COPY" = 1 ]; then exit 1; fi
`);
    for (const name of ['git', 'skopeo']) chmodSync(join(bin, name), 0o755);
    const env = {
      ...process.env,
      PATH: `${bin}:${process.env.PATH}`,
      REAL_GIT: realGit,
      TEST_REMOTE: remote,
      TEST_REGISTRY_LOG: join(root, 'registry.log'),
      TEST_FAIL_COPY: options.failCopy ? '1' : '0',
      GITHUB_TOKEN: 'fixture-token',
      GITHUB_ACTOR: 'fixture-actor',
      GITHUB_REPOSITORY: 'tuna-os/docs',
      GITHUB_WORKFLOW_REF: 'tuna-os/docs/.github/workflows/build-flatpaks.yml@refs/heads/main',
      GITHUB_SERVER_URL: 'https://github.com',
      GITHUB_RUN_ID: '12345',
      GITHUB_RUN_ATTEMPT: '1',
      FLATPAK_INDEX_DEPLOY_KEY: options.noDeployKey ? '' : 'fixture-deploy-key',
      GIT_CONFIG_COUNT: '1',
      GIT_CONFIG_KEY_0: `url.${remote}.insteadOf`,
      GIT_CONFIG_VALUE_0: 'git@github.com:tuna-os/docs.git',
      REGISTRY: 'ghcr.io/tuna-os',
    };
    let result;
    for (const step of steps) {
      result = step.run
        ? command('bash', ['--noprofile', '--norc', '-e', '-o', 'pipefail', '-c', step.run], join(work, step.cwd), env)
        : updateIndex(work, step.inputs);
      if (result.status !== 0) break; // Actions skips subsequent steps on failure.
    }
    const after = git(remote, 'rev-parse', 'main');
    const commitMessage = git(remote, 'log', '-1', '--format=%B', 'main');
    const pushUrl = command(realGit, ['config', '--get', 'remote.origin.pushurl'], join(work, 'index-repo')).stdout.trim();
    const candidateHead = git(join(work, 'index-repo'), 'rev-parse', 'HEAD');
    const index = JSON.parse(git(remote, 'show', 'main:static/flatpak/index/static'));
    let uploads = '';
    try { uploads = readFileSync(env.TEST_REGISTRY_LOG, 'utf8'); } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    const files = git(remote, 'ls-tree', '-r', '--name-only', 'main');
    return {result, before, after, candidateHead, commitMessage, pushUrl, index, uploads, digests, files};
  } finally {
    rmSync(root, {recursive: true, force: true});
  }
}

test('each built app has one shared index action step', () => {
  assert.ok(builtApps.length > 0, 'read the build matrix');
  assert.doesNotMatch(workflow, /update-index\.py/, 'no vendored index script');
  assert.deepEqual(indexSteps.map(step => step.inputs), builtApps.map(({name}) => ({
    'oci-dir': `artifacts/oci-${name}`,
    'index-file': 'index-repo/static/flatpak/index/static',
    'repo-name': `tuna-os/${name}`,
    tags: 'latest',
  })));
});

// The publish job has packages: write and reads the deploy key.
test('the publish job pins the shared index action to a full commit SHA', () => {
  const refs = [...workflow.slice(workflow.indexOf('\n  publish:')).matchAll(/uses: tuna-os\/\S+@(\S+)/g)]
    .map(([, ref]) => ref);
  assert.equal(refs.length, indexSteps.length, 'read each shared action reference');
  for (const ref of refs) assert.match(ref, /^[0-9a-f]{40}$/);
});

test('valid candidates publish each separate OCI layout and the enriched index', () => {
  assert.equal(steps.length, 4 + builtApps.length, 'exercise each publication phase');
  assert.doesNotMatch(workflow, /merge-multiple: true/, 'keep each OCI layout separate');
  assert.doesNotMatch(workflow, /FLATPAK_INDEX_TOKEN/, 'remove legacy PAT fallback from central builder');
  const {result, before, after, commitMessage, pushUrl, index, uploads, digests, files} = publish();
  assert.equal(result.status, 0, result.stderr);
  assert.notEqual(after, before);
  assert.equal(pushUrl, 'git@github.com:tuna-os/docs.git');
  assert.match(commitMessage, /^Source-Repository: tuna-os\/docs$/m);
  assert.match(commitMessage, /^Source-Workflow: tuna-os\/docs\/\.github\/workflows\/build-flatpaks\.yml@refs\/heads\/main$/m);
  assert.match(commitMessage, /^Source-Run: https:\/\/github\.com\/tuna-os\/docs\/actions\/runs\/12345\/attempts\/1$/m);
  assert.equal(index.Results.length, builtApps.length);
  for (const entry of index.Results) {
    assert.equal(entry.Images[0].Digest, digests.get(entry.Name));
    assert.match(entry.Images[0].Labels['org.freedesktop.appstream.appdata'], /icon type="remote"/);
    const id = entry.Images[0].Labels['org.flatpak.ref'].split('/')[1];
    assert.ok(files.includes(`static/flatpak/icons/${id}-x86_64.png`));
    assert.ok(uploads.includes(`docker://ghcr.io/${entry.Name}:latest`));
  }
});

for (const [name, options, diagnostic] of [
  ['missing required architecture', {archs: ['amd64', 'arm64']}, /missing required arch/],
  ['mismatched application ID', {wrongId: true}, /don't match expected id/],
  ['missing authenticator', {noAuthenticator: true}, /missing AuthenticatorName/],
  ['missing AppStream metadata', {noAppstream: true}, /AppStream ID does not match/],
  ['missing icon metadata', {noIcon: true}, /missing Bazaar-compatible remote icon/],
  ['failed index update', {noMetadata: true}, /Missing required label/],
  ['missing OCI artifacts', {noArtifacts: true}, /index.json not found/],
]) {
  test(`${name} leaves the published branch and registry untouched`, () => {
    const {result, before, after, candidateHead, uploads} = publish(options);
    assert.notEqual(result.status, 0);
    assert.match(result.stdout + result.stderr, diagnostic);
    assert.equal(after, before);
    assert.equal(candidateHead, before, 'candidate must not be committed');
    assert.equal(uploads, '');
  });
}

test('failed registry upload prevents committing or pushing the candidate index', () => {
  const {result, before, after, candidateHead, uploads} = publish({failCopy: true});
  assert.notEqual(result.status, 0);
  assert.match(uploads, /copy oci:/);
  assert.equal(after, before);
  assert.equal(candidateHead, before, 'candidate must not be committed');
});

test('missing deploy key fails before committing or pushing the candidate index', () => {
  const {result, before, after, candidateHead} = publish({noDeployKey: true});
  assert.notEqual(result.status, 0);
  assert.match(result.stdout + result.stderr, /FLATPAK_INDEX_DEPLOY_KEY is not available/);
  assert.equal(after, before);
  assert.equal(candidateHead, before, 'candidate must not be committed');
});
