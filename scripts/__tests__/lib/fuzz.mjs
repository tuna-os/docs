// Seeded input generator shared by the fuzz tests. To try other inputs, set
// FUZZ_SEED and FUZZ_RUNS.

const SEED = Number(process.env.FUZZ_SEED ?? 1020);
const RUNS = Number(process.env.FUZZ_RUNS ?? 5000);
const MAX_TOKENS = 40;
const MAX_GROUPS = 3;

// mulberry32: a small generator whose whole state is one 32-bit seed.
function prng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

// fuzzTokens calls check with RUNS inputs. Each input mixes tokens from a few
// of the groups. A failure names the seed, the run and the input.
export function fuzzTokens(groups, check) {
  const random = prng(SEED);
  const below = (n) => Math.floor(random() * n);
  for (let run = 0; run < RUNS; run++) {
    const pick = (list) => list[below(list.length)];
    const tokens = Array.from({length: 1 + below(MAX_GROUPS)}, () => pick(groups)).flat();
    const input = Array.from({length: 1 + below(MAX_TOKENS)}, () => pick(tokens)).join('');
    try {
      check(input);
    } catch (cause) {
      throw new Error(`seed ${SEED}, run ${run}, input ${JSON.stringify(input)}: ${cause.message}`, {cause});
    }
  }
}
