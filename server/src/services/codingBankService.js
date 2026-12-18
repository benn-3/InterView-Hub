/**
 * Authoritative Server Coding Problem Bank Service
 * - Keeps hidden test cases strictly on the backend (never serialized to client APIs or shared/ bundles).
 */

import { codingProblemsCatalog, SUPPORTED_LANGUAGES } from '../../../shared/data/codingBank.js';

const HIDDEN_TEST_CASES = new Map([
  [
    'code_1',
    [
      { id: 'hid_1', input: '{"nums":[3,3],"target":6}', expectedOutput: '[0,1]' },
      { id: 'hid_2', input: '{"nums":[-3,4,3,90],"target":0}', expectedOutput: '[0,2]' },
    ],
  ],
  [
    'code_2',
    [
      { id: 'hid_1', input: '{"head":[42]}', expectedOutput: '[42]' },
      { id: 'hid_2', input: '{"head":[-1,0,1,2]}', expectedOutput: '[2,1,0,-1]' },
    ],
  ],
  [
    'code_3',
    [
      {
        id: 'hid_1',
        input: '{"capacity":1,"ops":[{"op":"put","key":2,"value":1},{"op":"get","key":2},{"op":"put","key":3,"value":2},{"op":"get","key":2},{"op":"get","key":3}]}',
        expectedOutput: '[null,1,null,-1,2]',
      },
      {
        id: 'hid_2',
        input: '{"capacity":2,"ops":[{"op":"put","key":1,"value":10},{"op":"put","key":1,"value":20},{"op":"get","key":1}]}',
        expectedOutput: '[null,null,20]',
      },
    ],
  ],
  [
    'code_4',
    [
      { id: 'hid_1', input: '{"calls":1}', expectedOutput: 'true' },
      { id: 'hid_2', input: '{"calls":25}', expectedOutput: 'true' },
    ],
  ],
  [
    'code_5',
    [
      { id: 'hid_1', input: '{"V":2,"edges":[[0,1],[1,0]]}', expectedOutput: 'true' },
      { id: 'hid_2', input: '{"V":4,"edges":[[0,1],[0,2],[1,3],[2,3]]}', expectedOutput: 'false' },
    ],
  ],
  [
    'code_6',
    [
      { id: 'pub_h1', input: '{"s":"(({}[()]))"}', expectedOutput: 'true' },
      { id: 'pub_h2', input: '{"s":"["}', expectedOutput: 'false' },
    ],
  ],
  [
    'code_7',
    [
      { id: 'hid_1', input: '{"nums":[1],"target":0}', expectedOutput: '-1' },
      { id: 'hid_2', input: '{"nums":[5,1,3],"target":5}', expectedOutput: '0' },
    ],
  ],
  [
    'code_8',
    [
      { id: 'hid_1', input: '{"intervals":[[1,10],[2,5],[3,7]]}', expectedOutput: '[[1,10]]' },
      { id: 'hid_2', input: '{"intervals":[[5,7],[1,3]]}', expectedOutput: '[[1,3],[5,7]]' },
    ],
  ],
  [
    'code_9',
    [
      { id: 'hid_1', input: '{"tree":[1,2,3,4,null,null,5]}', expectedOutput: '[[1],[2,3],[4,5]]' },
    ],
  ],
  [
    'code_10',
    [
      { id: 'hid_1', input: '{"coins":[1,3,4],"amount":6}', expectedOutput: '2' },
      { id: 'hid_2', input: '{"coins":[1],"amount":0}', expectedOutput: '0' },
    ],
  ],
  [
    'code_11',
    [
      { id: 'hid_1', input: '{"strs":[""]}', expectedOutput: '[[""]]' },
      { id: 'hid_2', input: '{"strs":["a","b","a"]}', expectedOutput: '[["a","a"],["b"]]' },
    ],
  ],
  [
    'code_12',
    [
      { id: 'hid_1', input: '{"nums":[4,1,-1,2,-1,2,3],"k":2}', expectedOutput: '[-1,2]' },
      { id: 'hid_2', input: '{"nums":[1],"k":1}', expectedOutput: '[1]' },
    ],
  ],
]);

const publicCodingMap = new Map(codingProblemsCatalog.map((p) => [p.id, p]));

export function isSupportedLanguage(lang) {
  return SUPPORTED_LANGUAGES.some((l) => l.id === lang);
}

/**
 * Returns coding problems sanitized for frontend consumption (zero hidden test data).
 */
export function getPublicCodingProblems() {
  return Array.from(publicCodingMap.values()).map((p) => {
    const hidden = HIDDEN_TEST_CASES.get(p.id) || [];
    return {
      ...p,
      hiddenTestCount: hidden.length,
    };
  });
}

export function getPublicCodingProblemById(problemId) {
  const found = publicCodingMap.get(problemId);
  if (!found) return null;
  const hidden = HIDDEN_TEST_CASES.get(found.id) || [];
  return {
    ...found,
    hiddenTestCount: hidden.length,
  };
}

/**
 * Backend-only helper returning public + hidden test cases for evaluation.
 */
export function getAuthoritativeProblemForExecution(problemId, includeHidden = false) {
  const found = publicCodingMap.get(problemId);
  if (!found) return null;
  const hiddenTests = HIDDEN_TEST_CASES.get(found.id) || [];
  return {
    ...found,
    publicTests: found.publicTestCases || [],
    hiddenTests: includeHidden ? hiddenTests : [],
    hiddenTestCount: hiddenTests.length,
  };
}

export function upsertCodingBankItem(item) {
  if (!item?.itemId) return;
  if (item.isDeleted || item.status !== 'published') {
    publicCodingMap.delete(item.itemId);
    HIDDEN_TEST_CASES.delete(item.itemId);
    return;
  }
  const { hiddenTestCases = [], ...rest } = item;
  publicCodingMap.set(item.itemId, {
    ...rest,
    id: item.itemId,
  });
  HIDDEN_TEST_CASES.set(item.itemId, Array.isArray(hiddenTestCases) ? hiddenTestCases : []);
}

export function replaceCodingBankFromDb(publishedDocs = []) {
  publicCodingMap.clear();
  HIDDEN_TEST_CASES.clear();
  for (const doc of publishedDocs) {
    upsertCodingBankItem(doc);
  }
}
