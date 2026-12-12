/**
 * Isolated Code Execution & Automated Test Evaluation Service
 *
 * SECURITY MODEL:
 * - Never executes submitted code inside the Express server process or via unrestricted host child processes.
 * - Supports three strict execution modes:
 *   1. `docker_sandbox` (when CODE_EXECUTION_PROVIDER=docker & CODE_EXECUTION_DOCKER_ENABLED=true & Docker daemon live)
 *      Runs ephemeral containers with:
 *      --rm --network=none --cap-drop=ALL --security-opt=no-new-privileges --read-only
 *      --tmpfs /tmp:rw,noexec,nosuid,size=64m --memory=128m --cpus=0.5 --pids-limit=64
 *   2. `remote_sandbox` (when SANDBOX_EXECUTION_URL is configured)
 *      Forwards sanitized submission payload to an isolated Judge0/microVM execution microservice over HTTP(S).
 *   3. `unavailable` (default safe state when no container/remote sandbox is active)
 *      Returns `Execution Unavailable` honestly without running untrusted code on the host.
 */

import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { isSupportedLanguage } from './codingBankService.js';
import { buildMultiLanguageHarness } from './codingHarnessDrivers.js';

const execFileAsync = promisify(execFile);

export const DEFAULT_EXEC_TIMEOUT_MS = Number(process.env.CODE_EXEC_TIMEOUT_MS) || 5000;
export const DEFAULT_MEMORY_LIMIT_MB = Number(process.env.CODE_EXEC_MEMORY_MB) || 128;
export const MAX_SOURCE_CODE_BYTES = 32768; // 32 KB ceiling

const DOCKER_LANGUAGE_IMAGES = {
  javascript: 'node:20-alpine',
  python: 'python:3.12-alpine',
  java: 'eclipse-temurin:17-jdk-alpine',
  cpp: 'gcc:13-alpine',
};

export const SANDBOX_SETUP_DOCS =
  'To enable real isolated code execution, start Docker and set CODE_EXECUTION_PROVIDER=docker and CODE_EXECUTION_DOCKER_ENABLED=true on the backend, OR set CODE_EXECUTION_PROVIDER=remote and SANDBOX_EXECUTION_URL to an external isolated runner service.';

function sanitizeOutputText(text = '') {
  return String(text || '')
    .replace(/[A-Za-z]:\\[^\s'"]+/g, '<sandbox>')
    .replace(/\/tmp\/code_eval_[^\s'"]+/g, '<sandbox>')
    .slice(0, 1200)
    .trim();
}

function normalizeComparable(val) {
  const s = String(val ?? '').trim();
  try {
    return JSON.stringify(JSON.parse(s));
  } catch {
    return s.replace(/\r\n/g, '\n');
  }
}

export function buildLanguageHarness(
  problemId,
  language,
  sourceCode,
  tests,
  nonce = crypto.randomBytes(12).toString('hex')
) {
  return buildMultiLanguageHarness({ problemId, language, sourceCode, tests, nonce });
}

/**
 * Evaluates raw per-test execution outputs against authoritative test cases,
 * strictly withholding hidden test inputs/expectedOutputs from public response shapes.
 */
export function evaluateExecutionResults({
  tests,
  rawOutputs = [],
  compileError = null,
  timedOut = false,
  memoryExceeded = false,
  executionMode = 'unavailable',
  isVerifiedExecution = false,
  includeHiddenBreakdown = false,
  maxRuntimeMs = 0,
  memoryKb = null,
}) {
  if (timedOut) {
    return {
      status: 'Time Limit Exceeded',
      executionMode,
      isVerifiedExecution,
      sandboxAvailable: true,
      publicResults: tests
        .filter((t) => !t.isHidden)
        .map((t) => ({
          id: t.id,
          input: t.input,
          expectedOutput: t.expectedOutput,
          actualOutput: '',
          passed: false,
          status: 'Time Limit Exceeded',
          runtimeMs: maxRuntimeMs,
        })),
      hiddenPassed: 0,
      hiddenTotal: tests.filter((t) => t.isHidden).length,
      totalPassed: 0,
      totalTests: tests.length,
      runtimeMs: maxRuntimeMs,
      memoryKb,
      errorMessage: 'Execution exceeded the container CPU/time limit.',
    };
  }

  if (memoryExceeded) {
    return {
      status: 'Runtime Error',
      executionMode,
      isVerifiedExecution,
      sandboxAvailable: true,
      publicResults: tests
        .filter((t) => !t.isHidden)
        .map((t) => ({
          id: t.id,
          input: t.input,
          expectedOutput: t.expectedOutput,
          actualOutput: '',
          passed: false,
          status: 'Memory Limit Exceeded',
          runtimeMs: maxRuntimeMs,
        })),
      hiddenPassed: 0,
      hiddenTotal: tests.filter((t) => t.isHidden).length,
      totalPassed: 0,
      totalTests: tests.length,
      runtimeMs: maxRuntimeMs,
      memoryKb,
      errorMessage: 'Container exceeded memory limit (128 MB).',
    };
  }

  if (compileError) {
    return {
      status: 'Compilation Error',
      executionMode,
      isVerifiedExecution,
      sandboxAvailable: true,
      publicResults: [],
      hiddenPassed: 0,
      hiddenTotal: tests.filter((t) => t.isHidden).length,
      totalPassed: 0,
      totalTests: tests.length,
      runtimeMs: 0,
      memoryKb,
      errorMessage: sanitizeOutputText(compileError),
    };
  }

  const outMap = new Map(rawOutputs.map((r) => [r.id, r]));
  const publicResults = [];
  let hiddenPassed = 0;
  let hiddenTotal = 0;
  let totalPassed = 0;
  let hasRuntimeErr = false;
  let firstRuntimeErr = null;
  let peakRuntime = maxRuntimeMs || 0;

  for (const t of tests) {
    const res = outMap.get(t.id) || { ok: false, error: 'No output produced', actualOutput: '', runtimeMs: 0 };
    peakRuntime = Math.max(peakRuntime, Number(res.runtimeMs) || 0);
    const passed = Boolean(
      res.ok && normalizeComparable(res.actualOutput) === normalizeComparable(t.expectedOutput)
    );
    if (!res.ok && res.error && !firstRuntimeErr) {
      hasRuntimeErr = true;
      firstRuntimeErr = sanitizeOutputText(res.error);
    }
    if (passed) totalPassed += 1;

    if (t.isHidden) {
      hiddenTotal += 1;
      if (passed) hiddenPassed += 1;
      // SECURITY: NEVER push hidden test input or expectedOutput into results
    } else {
      publicResults.push({
        id: t.id,
        input: t.input,
        expectedOutput: t.expectedOutput,
        actualOutput: res.ok ? String(res.actualOutput ?? '') : `Error: ${sanitizeOutputText(res.error || '')}`,
        passed,
        status: !res.ok ? 'Runtime Error' : passed ? 'Passed' : 'Wrong Answer',
        runtimeMs: Number(res.runtimeMs) || 0,
      });
    }
  }

  let status = 'Wrong Answer';
  if (hasRuntimeErr && totalPassed < tests.length) {
    status = 'Runtime Error';
  } else if (totalPassed === tests.length && tests.length > 0) {
    status = 'Accepted';
  }

  return {
    status,
    executionMode,
    isVerifiedExecution,
    sandboxAvailable: true,
    publicResults,
    ...(includeHiddenBreakdown ? { hiddenPassed, hiddenTotal } : { hiddenPassed: 0, hiddenTotal: 0 }),
    totalPassed,
    totalTests: tests.length,
    runtimeMs: peakRuntime,
    memoryKb,
    errorMessage: firstRuntimeErr,
  };
}

async function runDockerSandbox({ problemId, language, sourceCode, tests, timeoutMs = DEFAULT_EXEC_TIMEOUT_MS }) {
  const image = DOCKER_LANGUAGE_IMAGES[language];
  if (!image) throw new Error('UNSUPPORTED_DOCKER_IMAGE');

  // Ensure Docker daemon is live before launching container
  await execFileAsync('docker', ['info', '--format', '{{.ServerVersion}}'], { timeout: 2500 });

  const containerName = `eval_${crypto.randomBytes(8).toString('hex')}`;
  const nonce = crypto.randomBytes(12).toString('hex');
  const workDir = await fs.mkdtemp(path.join(os.tmpdir(), `code_eval_${crypto.randomBytes(6).toString('hex')}_`));
  try {
    const harness = buildLanguageHarness(problemId, language, sourceCode, tests, nonce);
    await fs.writeFile(path.join(workDir, harness.filename), harness.content, 'utf8');

    const args = [
      'run',
      '--rm',
      '--name',
      containerName,
      '--network=none',
      '--cap-drop=ALL',
      '--security-opt=no-new-privileges',
      '--read-only',
      '--tmpfs',
      '/tmp:rw,noexec,nosuid,size=64m',
      '--memory',
      `${DEFAULT_MEMORY_LIMIT_MB}m`,
      '--memory-swap',
      `${DEFAULT_MEMORY_LIMIT_MB}m`,
      '--cpus',
      '0.5',
      '--pids-limit',
      '64',
      '-v',
      `${workDir}:/work:ro`,
      '-w',
      '/work',
      image,
      ...harness.cmd,
    ];

    const started = Date.now();
    try {
      const { stdout } = await execFileAsync('docker', args, { timeout: timeoutMs, maxBuffer: 512 * 1024 });
      const runtimeMs = Date.now() - started;
      const markerIdx = stdout.lastIndexOf(harness.marker);
      if (markerIdx === -1) {
        return {
          rawOutputs: [],
          compileError: 'Execution did not emit structured test harness output.',
          timedOut: false,
          memoryExceeded: false,
          runtimeMs,
        };
      }
      const jsonStr = stdout.slice(markerIdx + harness.marker.length).trim().split('\n')[0];
      return {
        rawOutputs: JSON.parse(jsonStr),
        compileError: null,
        timedOut: false,
        memoryExceeded: false,
        runtimeMs,
      };
    } catch (err) {
      const runtimeMs = Date.now() - started;
      const stderr = String(err?.stderr || err?.message || '');
      if (err?.killed || err?.signal === 'SIGTERM' || /timed out/i.test(stderr)) {
        return { rawOutputs: [], compileError: null, timedOut: true, memoryExceeded: false, runtimeMs };
      }
      if (err?.code === 137 || /OOMKilled/i.test(stderr)) {
        return { rawOutputs: [], compileError: null, timedOut: false, memoryExceeded: true, runtimeMs };
      }
      return {
        rawOutputs: [],
        compileError: sanitizeOutputText(stderr || 'Compilation or container runtime error.'),
        timedOut: false,
        memoryExceeded: false,
        runtimeMs,
      };
    }
  } finally {
    await execFileAsync('docker', ['rm', '-f', containerName], { timeout: 2000 }).catch(() => {});
    await fs.rm(workDir, { recursive: true, force: true }).catch(() => {});
  }
}

async function runRemoteSandbox({
  url,
  apiKey,
  problemId,
  language,
  sourceCode,
  tests,
  fetchImpl = fetch,
  timeoutMs = DEFAULT_EXEC_TIMEOUT_MS,
}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs + 2000);
  try {
    const headers = { 'Content-Type': 'application/json' };
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

    const res = await fetchImpl(url, {
      method: 'POST',
      signal: controller.signal,
      headers,
      body: JSON.stringify({
        problemId,
        language,
        sourceCode,
        tests: tests.map((t) => ({ id: t.id, input: t.input })),
        limits: { timeoutMs, memoryMb: DEFAULT_MEMORY_LIMIT_MB, networkDisabled: true },
      }),
    });
    if (res.status === 429) throw new Error('SANDBOX_RATE_LIMITED');
    if (!res.ok) throw new Error(`SANDBOX_HTTP_${res.status}`);
    const payload = await res.json();
    if (!payload || typeof payload !== 'object') throw new Error('SANDBOX_MALFORMED');
    return {
      rawOutputs: Array.isArray(payload.results) ? payload.results : [],
      compileError: payload.compileError || null,
      timedOut: Boolean(payload.timedOut),
      memoryExceeded: Boolean(payload.memoryExceeded),
      runtimeMs: Number(payload.runtimeMs) || 0,
      memoryKb: Number.isFinite(Number(payload.memoryKb)) ? Number(payload.memoryKb) : null,
    };
  } catch (err) {
    if (err?.name === 'AbortError') throw new Error('SANDBOX_TIMEOUT');
    const known = String(err?.message || '');
    if (known.startsWith('SANDBOX_')) throw err;
    throw new Error('SANDBOX_OUTAGE');
  } finally {
    clearTimeout(timer);
  }
}

export async function getSandboxStatus(env = process.env) {
  const provider = String(env.CODE_EXECUTION_PROVIDER || 'none').toLowerCase().trim();
  const remoteUrl = env.SANDBOX_EXECUTION_URL?.trim();
  const dockerOptIn = env.CODE_EXECUTION_DOCKER_ENABLED === 'true';

  if (provider === 'remote' && remoteUrl) {
    return { available: true, mode: 'remote_sandbox', setupInstructions: SANDBOX_SETUP_DOCS };
  }
  if (provider === 'docker' && dockerOptIn) {
    try {
      await execFileAsync('docker', ['info', '--format', '{{.ServerVersion}}'], { timeout: 2000 });
      return { available: true, mode: 'docker_sandbox', setupInstructions: SANDBOX_SETUP_DOCS };
    } catch {
      return { available: false, mode: 'unavailable', reason: 'Docker daemon unavailable', setupInstructions: SANDBOX_SETUP_DOCS };
    }
  }
  return {
    available: false,
    mode: 'unavailable',
    reason: 'No isolated execution sandbox is enabled on this host.',
    setupInstructions: SANDBOX_SETUP_DOCS,
  };
}

/**
 * Main entrypoint for executing code against public/hidden tests.
 * Uses injected `sandboxRunner` / `fetchImpl` cleanly in automated tests without host execution.
 */
export async function executeCodingTests({
  problem,
  language,
  sourceCode,
  includeHidden = false,
  env = process.env,
  fetchImpl = fetch,
  sandboxRunner = null,
  timeoutMs = DEFAULT_EXEC_TIMEOUT_MS,
}) {
  if (!problem || !isSupportedLanguage(language)) {
    throw new Error('Invalid problem or unsupported language.');
  }

  if (Buffer.byteLength(String(sourceCode || ''), 'utf8') > MAX_SOURCE_CODE_BYTES) {
    return {
      status: 'Compilation Error',
      executionMode: 'unavailable',
      isVerifiedExecution: false,
      sandboxAvailable: false,
      publicResults: [],
      hiddenPassed: 0,
      hiddenTotal: includeHidden ? problem.hiddenTestCount || 0 : 0,
      totalPassed: 0,
      totalTests: 0,
      runtimeMs: 0,
      memoryKb: null,
      errorMessage: 'Source code exceeds 32 KB safety limit.',
    };
  }

  const allTests = [
    ...(problem.publicTests || []).map((t) => ({ ...t, isHidden: false })),
    ...(includeHidden ? (problem.hiddenTests || []).map((t) => ({ ...t, isHidden: true })) : []),
  ];

  // Test/injected runner path
  if (typeof sandboxRunner === 'function') {
    const sim = await sandboxRunner({ problemId: problem.id, language, sourceCode, tests: allTests });
    return evaluateExecutionResults({
      tests: allTests,
      rawOutputs: sim.rawOutputs || [],
      compileError: sim.compileError || null,
      timedOut: Boolean(sim.timedOut),
      memoryExceeded: Boolean(sim.memoryExceeded),
      executionMode: sim.executionMode || 'mock_preview',
      isVerifiedExecution: Boolean(sim.isVerifiedExecution),
      includeHiddenBreakdown: includeHidden,
      maxRuntimeMs: Number(sim.runtimeMs) || 0,
      memoryKb: sim.memoryKb ?? null,
    });
  }

  const provider = String(env.CODE_EXECUTION_PROVIDER || 'none').toLowerCase().trim();
  const remoteUrl = env.SANDBOX_EXECUTION_URL?.trim();
  const dockerOptIn = env.CODE_EXECUTION_DOCKER_ENABLED === 'true';

  if (provider === 'remote' && remoteUrl) {
    try {
      const out = await runRemoteSandbox({
        url: remoteUrl,
        apiKey: env.SANDBOX_API_KEY,
        problemId: problem.id,
        language,
        sourceCode,
        tests: allTests,
        fetchImpl,
        timeoutMs,
      });
      return evaluateExecutionResults({
        tests: allTests,
        ...out,
        executionMode: 'remote_sandbox',
        isVerifiedExecution: true,
        includeHiddenBreakdown: includeHidden,
        maxRuntimeMs: out.runtimeMs,
      });
    } catch (err) {
      return {
        status: 'Execution Unavailable',
        executionMode: 'unavailable',
        isVerifiedExecution: false,
        sandboxAvailable: false,
        publicResults: [],
        hiddenPassed: 0,
        hiddenTotal: includeHidden ? (problem.hiddenTests || []).length : 0,
        totalPassed: 0,
        totalTests: allTests.length,
        runtimeMs: 0,
        memoryKb: null,
        errorMessage: `Remote sandbox unavailable (${String(err?.message || 'provider_error')}). ${SANDBOX_SETUP_DOCS}`,
      };
    }
  }

  if (provider === 'docker' && dockerOptIn) {
    try {
      const out = await runDockerSandbox({
        problemId: problem.id,
        language,
        sourceCode,
        tests: allTests,
        timeoutMs,
      });
      return evaluateExecutionResults({
        tests: allTests,
        ...out,
        executionMode: 'docker_sandbox',
        isVerifiedExecution: true,
        includeHiddenBreakdown: includeHidden,
        maxRuntimeMs: out.runtimeMs,
      });
    } catch {
      return {
        status: 'Execution Unavailable',
        executionMode: 'unavailable',
        isVerifiedExecution: false,
        sandboxAvailable: false,
        publicResults: [],
        hiddenPassed: 0,
        hiddenTotal: includeHidden ? (problem.hiddenTests || []).length : 0,
        totalPassed: 0,
        totalTests: allTests.length,
        runtimeMs: 0,
        memoryKb: null,
        errorMessage: `Docker sandbox daemon unavailable. ${SANDBOX_SETUP_DOCS}`,
      };
    }
  }

  // Honest safe unavailable response — NEVER executes untrusted code on main server host
  return {
    status: 'Execution Unavailable',
    executionMode: 'unavailable',
    isVerifiedExecution: false,
    sandboxAvailable: false,
    setupInstructions: SANDBOX_SETUP_DOCS,
    publicResults: (problem.publicTests || []).map((t) => ({
      id: t.id,
      input: t.input,
      expectedOutput: t.expectedOutput,
      actualOutput: '',
      passed: false,
      status: 'Execution Unavailable',
      runtimeMs: 0,
    })),
    hiddenPassed: 0,
    hiddenTotal: includeHidden ? (problem.hiddenTests || []).length : 0,
    totalPassed: 0,
    totalTests: allTests.length,
    runtimeMs: 0,
    memoryKb: null,
    errorMessage:
      'Isolated code execution sandbox is not active on this server. Test verdicts cannot be computed locally without a container sandbox.',
  };
}
