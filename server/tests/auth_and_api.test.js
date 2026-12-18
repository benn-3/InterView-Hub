import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { verifyGoogleIdToken } from '../src/services/googleAuthService.js';
import { dataService } from '../src/services/dataService.js';
import { bootstrapMasterAdmin } from '../src/services/masterAdminBootstrapService.js';

test('Backend Health & Security Test Suite', async (t) => {
  const app = createApp();

  await t.test('1. Google ID Token Verification rejects missing or empty tokens', async () => {
    await assert.rejects(
      async () => {
        await verifyGoogleIdToken('');
      },
      {
        message: 'Missing or invalid Google ID token',
      }
    );

    await assert.rejects(
      async () => {
        await verifyGoogleIdToken(null);
      },
      {
        message: 'Missing or invalid Google ID token',
      }
    );

    const prevRender = process.env.RENDER;
    try {
      process.env.RENDER = 'true';
      await assert.rejects(
        async () => {
          await verifyGoogleIdToken('mock_dev_token_attacker');
        },
        (err) => !err?.googleSub
      );
    } finally {
      if (prevRender === undefined) delete process.env.RENDER;
      else process.env.RENDER = prevRender;
    }
  });

  await t.test('2. /api/health endpoint returns 200 OK', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://localhost:${port}/api/health`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.status, 'ok');
      assert.equal(data.service, 'interview-guide-backend');
    } finally {
      server.close();
    }
  });

  await t.test('3. /api/auth/me returns unauthenticated status for anonymous visitor', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://localhost:${port}/api/auth/me`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.success, true);
      assert.equal(data.authenticated, false);
      assert.equal(data.user, null);
    } finally {
      server.close();
    }
  });

  await t.test('4. Protected endpoints reject requests without active session with 401', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      // User Profile
      const resUser = await fetch(`http://localhost:${port}/api/users/me`);
      assert.equal(resUser.status, 401);
      const dataUser = await resUser.json();
      assert.equal(dataUser.authenticated, false);

      // Study Progress
      const resProgress = await fetch(`http://localhost:${port}/api/progress`);
      assert.equal(resProgress.status, 401);

      // Quiz History
      const resQuiz = await fetch(`http://localhost:${port}/api/quizzes/history`);
      assert.equal(resQuiz.status, 401);

      // Complete Lesson action
      const resComplete = await fetch(`http://localhost:${port}/api/progress/lessons/oop_poly/complete`, {
        method: 'POST',
      });
      assert.equal(resComplete.status, 401);
    } finally {
      server.close();
    }
  });

  await t.test('5. Non-existent API routes return 404', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://localhost:${port}/api/non_existent_endpoint`);
      assert.equal(res.status, 404);
      const data = await res.json();
      assert.equal(data.success, false);
    } finally {
      server.close();
    }
  });

  await t.test('6. Dynamic streak tracking: handles first activity, same-day deduplication, consecutive days, missed days, and longest streak preservation', async () => {
    const { recordUserActivityStreak, computeActiveStreak, getCalendarDate } = await import('../src/services/streakService.js');

    const mockUser = {
      streak: {
        currentStreak: 0,
        longestStreak: 0,
        lastActivityDate: null,
        totalActivities: 0,
      },
    };

    // 1. Initial state (brand new user with no activity)
    const initialActive = computeActiveStreak(mockUser.streak, 'UTC');
    assert.equal(initialActive.currentStreak, 0);
    assert.equal(initialActive.longestStreak, 0);
    assert.equal(initialActive.isActiveToday, false);

    // 2. Day 1: User completes first qualifying activity
    // Simulate Day 1 as '2026-10-01'
    mockUser.streak.lastActivityDate = null;
    const day1Streak = recordUserActivityStreak(mockUser, 'UTC');
    assert.equal(mockUser.streak.currentStreak, 1);
    assert.equal(mockUser.streak.longestStreak, 1);
    assert.equal(mockUser.streak.totalActivities, 1);

    // 3. Day 1: Second activity on the exact same day (must not increment streak)
    recordUserActivityStreak(mockUser, 'UTC');
    assert.equal(mockUser.streak.currentStreak, 1);
    assert.equal(mockUser.streak.longestStreak, 1);
    assert.equal(mockUser.streak.totalActivities, 2);

    // 4. Consecutive day: Yesterday was Day 1, today is Day 2
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
    mockUser.streak.lastActivityDate = getCalendarDate(yesterday, 'UTC');
    // Before studying today, streak remains active (grace period)
    const morningActive = computeActiveStreak(mockUser.streak, 'UTC');
    assert.equal(morningActive.currentStreak, 1);
    assert.equal(morningActive.isActiveToday, false);

    // Now user completes activity today
    recordUserActivityStreak(mockUser, 'UTC');
    assert.equal(mockUser.streak.currentStreak, 2);
    assert.equal(mockUser.streak.longestStreak, 2);

    // 5. Missed calendar day: User missed yesterday (e.g. last active 3 days ago)
    const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
    mockUser.streak.lastActivityDate = getCalendarDate(threeDaysAgo, 'UTC');
    const brokenActive = computeActiveStreak(mockUser.streak, 'UTC');
    assert.equal(brokenActive.currentStreak, 0, 'Missed day must drop active streak to 0');
    assert.equal(brokenActive.longestStreak, 2, 'Longest streak must be preserved');

    // 6. User resumes today after broken streak: restarts at 1, longest preserved at 2
    recordUserActivityStreak(mockUser, 'UTC');
    assert.equal(mockUser.streak.currentStreak, 1);
    assert.equal(mockUser.streak.longestStreak, 2, 'Longest streak must never decrease');
  });

  await t.test('7. /api/progress/dashboard rejects unauthenticated requests with 401', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://localhost:${port}/api/progress/dashboard`);
      assert.equal(res.status, 401);
      const data = await res.json();
      assert.equal(data.authenticated, false);
    } finally {
      server.close();
    }
  });

  await t.test('8. Root endpoints (GET /, HEAD /, GET /api) return 200 OK for Render and load balancers', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      // Test GET /
      const resGetRoot = await fetch(`http://localhost:${port}/`);
      assert.equal(resGetRoot.status, 200);
      const rootData = await resGetRoot.json();
      assert.equal(rootData.status, 'ok');

      // Test HEAD / (Render health check probe)
      const resHeadRoot = await fetch(`http://localhost:${port}/`, { method: 'HEAD' });
      assert.equal(resHeadRoot.status, 200);

      // Test GET /api
      const resGetApi = await fetch(`http://localhost:${port}/api`);
      assert.equal(resGetApi.status, 200);
      const apiData = await resGetApi.json();
      assert.equal(apiData.status, 'ok');
      assert.ok(apiData.endpoints);
    } finally {
      server.close();
    }
  });

  await t.test('9. Reverse proxy headers (X-Forwarded-For) pass through rate limiter without error', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://localhost:${port}/api/health`, {
        headers: {
          'X-Forwarded-For': '203.0.113.195, 70.41.3.18',
          'X-Forwarded-Proto': 'https',
        },
      });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.status, 'ok');
    } finally {
      server.close();
    }
  });

  await t.test('10. End-to-end SSO session cycle, user data isolation, and logout invalidation', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      // 1. Authenticate Alice with verified Google token
      const aliceLoginRes = await fetch(`http://localhost:${port}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: 'mock_dev_token_alice' }),
      });
      assert.equal(aliceLoginRes.status, 200);
      const aliceLoginData = await aliceLoginRes.json();
      assert.equal(aliceLoginData.authenticated, true);
      assert.equal(aliceLoginData.user.email, 'dev.alice@gmail.com');

      // Extract Alice's session cookie
      const rawAliceCookie = aliceLoginRes.headers.get('set-cookie');
      assert.ok(rawAliceCookie, 'Session cookie must be returned on login');
      const aliceCookie = rawAliceCookie.split(';')[0];

      // 2. Restore session via /api/auth/me with Alice's cookie
      const aliceMeRes = await fetch(`http://localhost:${port}/api/auth/me`, {
        headers: { Cookie: aliceCookie },
      });
      assert.equal(aliceMeRes.status, 200);
      const aliceMeData = await aliceMeRes.json();
      assert.equal(aliceMeData.authenticated, true);
      assert.equal(aliceMeData.user.email, 'dev.alice@gmail.com');

      // 3. Save Alice's progress (sync completed lessons)
      const syncRes = await fetch(`http://localhost:${port}/api/progress`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Cookie: aliceCookie,
        },
        body: JSON.stringify({
          completedLessonIds: ['dsa_binary_search', 'sql_joins'],
          bookmarkedLessonIds: ['aws_ec2'],
        }),
      });
      assert.equal(syncRes.status, 200);

      // Verify Alice's saved progress
      const aliceProgRes = await fetch(`http://localhost:${port}/api/progress`, {
        headers: { Cookie: aliceCookie },
      });
      assert.equal(aliceProgRes.status, 200);
      const aliceProgData = await aliceProgRes.json();
      assert.deepEqual(aliceProgData.progress.completedLessonIds, ['dsa_binary_search', 'sql_joins']);

      // 4. Authenticate Bob with distinct Google account
      const bobLoginRes = await fetch(`http://localhost:${port}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: 'mock_dev_token_bob' }),
      });
      assert.equal(bobLoginRes.status, 200);
      const bobLoginData = await bobLoginRes.json();
      assert.equal(bobLoginData.user.email, 'dev.bob@gmail.com');

      const rawBobCookie = bobLoginRes.headers.get('set-cookie');
      const bobCookie = rawBobCookie.split(';')[0];

      // 5. Verify User Isolation: Bob must NOT see Alice's data
      const bobProgRes = await fetch(`http://localhost:${port}/api/progress`, {
        headers: { Cookie: bobCookie },
      });
      assert.equal(bobProgRes.status, 200);
      const bobProgData = await bobProgRes.json();
      assert.deepEqual(bobProgData.progress.completedLessonIds, [], 'Bob cannot access Alice private progress');

      // 6. Sign out Alice via /api/auth/logout
      const aliceLogoutRes = await fetch(`http://localhost:${port}/api/auth/logout`, {
        method: 'POST',
        headers: { Cookie: aliceCookie },
      });
      assert.equal(aliceLogoutRes.status, 200);

      // 7. Verify Alice session is revoked: subsequent request must return 401
      const aliceRevokedRes = await fetch(`http://localhost:${port}/api/progress`, {
        headers: { Cookie: aliceCookie },
      });
      assert.equal(aliceRevokedRes.status, 401, 'Logged out session must reject requests with 401');
    } finally {
      server.close();
    }
  });

  await t.test('11. Input validation, coding/SQL progress endpoints, bookmark separation, and progress reset', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      // Login as Charlie
      const loginRes = await fetch(`http://localhost:${port}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: 'mock_dev_token_charlie' }),
      });
      assert.equal(loginRes.status, 200);
      const cookie = loginRes.headers.get('set-cookie').split(';')[0];

      // 1. Validation rejects invalid flashcard status (400)
      const invalidFcRes = await fetch(`http://localhost:${port}/api/progress/flashcards/fc_1`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({ status: 'invalid_state' }),
      });
      assert.equal(invalidFcRes.status, 400);

      // 2. Validation rejects invalid preferences (400)
      const invalidPrefRes = await fetch(`http://localhost:${port}/api/users/me/preferences`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({ dailyGoalTopics: 999 }),
      });
      assert.equal(invalidPrefRes.status, 400);

      // 3. Coding problem status & note persistence
      const codingRes = await fetch(`http://localhost:${port}/api/progress/coding/code_1`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({ status: 'solved', note: 'Use HashMap for O(n)' }),
      });
      assert.equal(codingRes.status, 200);
      const codingData = await codingRes.json();
      assert.deepEqual(codingData.codingProgress.solved, ['code_1']);
      assert.equal(codingData.codingProgress.notes.code_1, 'Use HashMap for O(n)');

      // 4. SQL problem solved & query persistence
      const sqlRes = await fetch(`http://localhost:${port}/api/progress/sql/sql_1`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({ query: 'SELECT MAX(salary) FROM Employee;' }),
      });
      assert.equal(sqlRes.status, 200);
      const sqlData = await sqlRes.json();
      assert.deepEqual(sqlData.sqlProgress.solved, ['sql_1']);
      assert.equal(sqlData.sqlProgress.savedQueries.sql_1, 'SELECT MAX(salary) FROM Employee;');

      // 5. Question vs Lesson bookmarks separation and clear-all
      await fetch(`http://localhost:${port}/api/progress/bookmarks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({ contentId: 'mock_1', type: 'question' }),
      });
      const progRes = await fetch(`http://localhost:${port}/api/progress`, {
        headers: { Cookie: cookie },
      });
      const progData = await progRes.json();
      assert.deepEqual(progData.progress.bookmarkedQuestionIds, ['mock_1']);

      const clearBmRes = await fetch(`http://localhost:${port}/api/progress/bookmarks`, {
        method: 'DELETE',
        headers: { Cookie: cookie },
      });
      assert.equal(clearBmRes.status, 200);

      // 6. Reset progress clears solved arrays
      const resetRes = await fetch(`http://localhost:${port}/api/progress`, {
        method: 'DELETE',
        headers: { Cookie: cookie },
      });
      assert.equal(resetRes.status, 200);

      const afterResetRes = await fetch(`http://localhost:${port}/api/progress`, {
        headers: { Cookie: cookie },
      });
      const afterResetData = await afterResetRes.json();
      assert.deepEqual(afterResetData.progress.codingProgress.solved, []);
      assert.deepEqual(afterResetData.progress.sqlProgress.solved, []);
    } finally {
      server.close();
    }
  });

  await t.test('12. Phase 3B: Server-side MCQ grading, anti-spoofing, unknown IDs, history filtering, ownership, analytics, and legacy compatibility', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      // Login Alice and Bob (single token segment after mock_dev_token_)
      const aliceRes = await fetch(`http://localhost:${port}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: 'mock_dev_token_quizalice' }),
      });
      const aliceCookie = aliceRes.headers.get('set-cookie').split(';')[0];

      const bobRes = await fetch(`http://localhost:${port}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: 'mock_dev_token_quizbob' }),
      });
      const bobCookie = bobRes.headers.get('set-cookie').split(';')[0];

      // A. Single-question browse mode does NOT create a QuizAttempt record
      const browseRes = await fetch(`http://localhost:${port}/api/quizzes/attempts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: aliceCookie },
        body: JSON.stringify({
          quizId: 'mcq_1',
          subject: 'OOP',
          mode: 'practice',
          totalQuestions: 1,
          answers: [{ questionId: 'mcq_1', selectedOption: 1 }],
        }),
      });
      assert.equal(browseRes.status, 200);
      const browseData = await browseRes.json();
      assert.equal(browseData.recordedAsPractice, true);
      assert.equal(browseData.attempt, null);

      const emptyHistRes = await fetch(`http://localhost:${port}/api/quizzes/history`, {
        headers: { Cookie: aliceCookie },
      });
      const emptyHistData = await emptyHistRes.json();
      assert.equal(emptyHistData.total, 0);

      // B. Authoritative server-side grading overrides spoofed client correctAnswers & isCorrect
      // mcq_1 answer=1 (easy, OOP), ai_mcq_1 answer=1 (medium, Artificial Intelligence)
      const spoofRes = await fetch(`http://localhost:${port}/api/quizzes/attempts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: aliceCookie },
        body: JSON.stringify({
          quizId: 'assessment_oop_1',
          subject: 'OOP',
          mode: 'assessment',
          difficultyFilter: 'all',
          totalQuestions: 2,
          correctAnswers: 2, // spoofed: client claims 100%
          durationSeconds: 45,
          answers: [
            { questionId: 'mcq_1', selectedOption: 1, isCorrect: true },   // actually correct
            { questionId: 'mcq_2', selectedOption: 0, isCorrect: true },   // actually wrong (correct is 1)
          ],
        }),
      });
      assert.equal(spoofRes.status, 201);
      const spoofData = await spoofRes.json();
      assert.equal(spoofData.attempt.correctAnswers, 1);
      assert.equal(spoofData.attempt.scorePercentage, 50);
      assert.equal(spoofData.attempt.gradingStatus, 'verified');
      const aliceAttemptId = spoofData.attempt.id;

      // C. Duplicate questionId anti-inflation check
      const dupRes = await fetch(`http://localhost:${port}/api/quizzes/attempts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: bobCookie },
        body: JSON.stringify({
          quizId: 'dup_test_bob',
          subject: 'OOP',
          mode: 'assessment',
          totalQuestions: 2,
          correctAnswers: 2,
          answers: [
            { questionId: 'mcq_1', selectedOption: 1, isCorrect: true },
            { questionId: 'mcq_1', selectedOption: 1, isCorrect: true },
          ],
        }),
      });
      assert.equal(dupRes.status, 201);
      const dupData = await dupRes.json();
      assert.equal(dupData.attempt.correctAnswers, 1);
      assert.equal(dupData.attempt.scorePercentage, 50);
      assert.deepEqual(dupData.duplicateQuestionIds, ['mcq_1']);

      // D. Unknown question IDs never receive client-asserted credit
      const unknownRes = await fetch(`http://localhost:${port}/api/quizzes/attempts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: aliceCookie },
        body: JSON.stringify({
          quizId: 'timed_ai_1',
          subject: 'Artificial Intelligence',
          mode: 'timed',
          timeLimitSeconds: 120,
          totalQuestions: 2,
          correctAnswers: 2,
          durationSeconds: 30,
          answers: [
            { questionId: 'ai_mcq_1', selectedOption: 1, isCorrect: false }, // actually right
            { questionId: 'nonexistent_q_999', selectedOption: 2, isCorrect: true }, // unknown -> forced false
          ],
        }),
      });
      assert.equal(unknownRes.status, 201);
      const unknownData = await unknownRes.json();
      assert.equal(unknownData.attempt.correctAnswers, 1);
      assert.equal(unknownData.attempt.scorePercentage, 50);
      assert.equal(unknownData.attempt.gradingStatus, 'partial');
      assert.deepEqual(unknownData.unknownQuestionIds, ['nonexistent_q_999']);

      // Fully unverified attempt should not distort verified analytics
      const unverifiedRes = await fetch(`http://localhost:${port}/api/quizzes/attempts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: aliceCookie },
        body: JSON.stringify({
          quizId: 'unverified_only_1',
          subject: 'OOP',
          mode: 'assessment',
          totalQuestions: 2,
          correctAnswers: 2,
          answers: [
            { questionId: 'fake_x', selectedOption: 0, isCorrect: true },
            { questionId: 'fake_y', selectedOption: 1, isCorrect: true },
          ],
        }),
      });
      assert.equal(unverifiedRes.status, 201);
      const unverifiedData = await unverifiedRes.json();
      assert.equal(unverifiedData.attempt.gradingStatus, 'unverified');
      assert.equal(unverifiedData.attempt.correctAnswers, 0);
      assert.equal(unverifiedData.attempt.scorePercentage, 0);

      // E. Subject filtering in history (memory fallback)
      const oopHistRes = await fetch(`http://localhost:${port}/api/quizzes/history?subject=OOP`, {
        headers: { Cookie: aliceCookie },
      });
      assert.equal(oopHistRes.status, 200);
      const oopHist = await oopHistRes.json();
      assert.equal(oopHist.total, 2);
      assert.equal(oopHist.attempts[0].subject, 'OOP');

      // F. Attempt ownership & strict user isolation (Bob cannot read Alice's attempt)
      const ownerDetailRes = await fetch(`http://localhost:${port}/api/quizzes/attempts/${aliceAttemptId}`, {
        headers: { Cookie: aliceCookie },
      });
      assert.equal(ownerDetailRes.status, 200);
      const ownerDetail = await ownerDetailRes.json();
      assert.equal(ownerDetail.attempt.answers.length, 2);
      assert.equal(ownerDetail.attempt.answers[0].subject, 'OOP');

      const bobDetailRes = await fetch(`http://localhost:${port}/api/quizzes/attempts/${aliceAttemptId}`, {
        headers: { Cookie: bobCookie },
      });
      assert.equal(bobDetailRes.status, 404);

      // G. Legacy QuizAttempt compatibility (pre-Phase 3B shape without mode or answer metadata)
      const { dataService } = await import('../src/services/dataService.js');
      const { QuizAttempt } = await import('../src/models/QuizAttempt.js');
      const aliceProfileRes = await fetch(`http://localhost:${port}/api/users/me`, {
        headers: { Cookie: aliceCookie },
      });
      const aliceUser = (await aliceProfileRes.json()).user;

      const legacyAttempt = await dataService.recordQuizAttempt({
        userId: aliceUser.id,
        quizId: 'legacy_quiz_1',
        subject: 'DBMS',
        totalQuestions: 2,
        correctAnswers: 2,
        scorePercentage: 100,
        answers: [], // legacy attempt stored without per-answer breakdown
        completedAt: new Date(),
      });
      assert.ok(legacyAttempt._id);

      // Ensure Mongoose schema also validates legacy-style document fields cleanly
      const legacyDoc = new QuizAttempt({
        userId: '507f1f77bcf86cd799439011',
        quizId: 'legacy_mongo_1',
        subject: 'SQL',
        totalQuestions: 5,
        correctAnswers: 4,
        scorePercentage: 80,
      });
      await legacyDoc.validate();
      assert.equal(legacyDoc.mode, 'practice');
      assert.equal(legacyDoc.difficultyFilter, 'all');

      // H. Analytics calculation (excludes unverified attempt & unknown questions from distorting accuracy)
      const analyticsRes = await fetch(`http://localhost:${port}/api/quizzes/analytics`, {
        headers: { Cookie: aliceCookie },
      });
      assert.equal(analyticsRes.status, 200);
      const { analytics } = await analyticsRes.json();
      assert.equal(analytics.totalAttempts, 4);
      assert.equal(analytics.verifiedAttempts, 2); // spoofRes + legacyAttempt
      assert.equal(analytics.partialAttempts, 1);  // unknownRes
      assert.equal(analytics.unverifiedAttempts, 1); // unverifiedRes excluded from score/accuracy
      assert.equal(analytics.bestScore, 100);
      // Verified scores: spoofRes (50%), partial verified ai_mcq_1 (100%), legacyAttempt (100%) -> avg (50+100+100)/3 = 83%
      assert.equal(analytics.averageScore, 83);
      assert.equal(analytics.totalQuestionsAnswered, 5); // 2 + 1 verified + 2 legacy
      assert.equal(analytics.totalCorrectAnswers, 4);    // 1 + 1 + 2
      assert.equal(analytics.overallAccuracy, 80);       // 4/5 = 80%
      assert.ok(analytics.subjectBreakdown.some((s) => s.subject === 'OOP' && s.accuracy === 50));
      assert.ok(analytics.subjectBreakdown.some((s) => s.subject === 'Artificial Intelligence' && s.attempted === 1 && s.accuracy === 100));
      assert.ok(analytics.subjectBreakdown.some((s) => s.subject === 'DBMS' && s.accuracy === 100));
      assert.equal(analytics.difficultyBreakdown.easy.attempted, 1);
      assert.equal(analytics.difficultyBreakdown.easy.correct, 1);
      assert.equal(analytics.difficultyBreakdown.medium.attempted, 2);
      assert.equal(analytics.difficultyBreakdown.medium.correct, 1);
    } finally {
      server.close();
    }
  });

  await t.test('13. Phase 3D: Idempotency, QuizSession validation, server timer verification, and unanswered handling', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const charlieRes = await fetch(`http://localhost:${port}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: 'mock_dev_token_phase3dcharlie' }),
      });
      const charlieCookie = charlieRes.headers.get('set-cookie').split(';')[0];

      const daveRes = await fetch(`http://localhost:${port}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: 'mock_dev_token_phase3ddave' }),
      });
      const daveCookie = daveRes.headers.get('set-cookie').split(';')[0];

      // A. Reject starting session with no valid canonical questionIds
      const badStartRes = await fetch(`http://localhost:${port}/api/quizzes/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: charlieCookie },
        body: JSON.stringify({
          submissionId: 'sub_invalid_qset_1',
          subject: 'OOP',
          mode: 'timed',
          timeLimitSeconds: 90,
          questionIds: ['fake_id_1', 'fake_id_2'],
        }),
      });
      assert.equal(badStartRes.status, 400);

      // B. Valid tracked timed session creation with 3 canonical questions (90s limit)
      // Canonical answers: mcq_1 -> 1, mcq_2 -> 1, mcq_9 -> 1 (all 3 OOP)
      const startRes = await fetch(`http://localhost:${port}/api/quizzes/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: charlieCookie },
        body: JSON.stringify({
          submissionId: 'sub_charlie_timed_1',
          subject: 'OOP',
          mode: 'timed',
          difficultyFilter: 'all',
          timeLimitSeconds: 90,
          questionIds: ['mcq_1', 'mcq_2', 'mcq_9'],
        }),
      });
      assert.equal(startRes.status, 201);
      const startData = await startRes.json();
      assert.equal(startData.session.submissionId, 'sub_charlie_timed_1');
      assert.equal(startData.session.questionCount, 3);
      assert.equal(startData.session.timeLimitSeconds, 90);

      // Cross-user reuse of same submissionId is blocked on /sessions
      const stealSessionRes = await fetch(`http://localhost:${port}/api/quizzes/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: daveCookie },
        body: JSON.stringify({
          submissionId: 'sub_charlie_timed_1',
          subject: 'OOP',
          mode: 'timed',
          timeLimitSeconds: 90,
          questionIds: ['mcq_1'],
        }),
      });
      assert.equal(stealSessionRes.status, 403);

      // C. Submit tracked session with 1 correct, 1 wrong, 1 unanswered + extra injected ID + impossible client duration
      const submitRes = await fetch(`http://localhost:${port}/api/quizzes/attempts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: charlieCookie },
        body: JSON.stringify({
          submissionId: 'sub_charlie_timed_1',
          quizId: 'assess_oop_1',
          subject: 'OOP',
          mode: 'timed',
          difficultyFilter: 'all',
          timeLimitSeconds: 90,
          timedOut: false,
          totalQuestions: 1, // spoofed smaller denominator; server MUST enforce 3 from session
          durationSeconds: 999999, // spoofed impossible duration; server MUST derive from session start & clamp to 90
          answers: [
            { questionId: 'mcq_1', selectedOption: 1 }, // correct
            { questionId: 'mcq_2', selectedOption: 0 }, // incorrect
            { questionId: 'ai_mcq_1', selectedOption: 1 }, // extra injected ID not in session
          ],
        }),
      });
      assert.equal(submitRes.status, 201);
      const submitData = await submitRes.json();
      assert.equal(submitData.idempotentReplay, false);
      assert.equal(submitData.attempt.totalQuestions, 3);
      assert.equal(submitData.attempt.correctAnswers, 1);
      assert.equal(submitData.attempt.scorePercentage, 33); // 1/3
      assert.equal(submitData.attempt.isTimed, true);
      assert.equal(submitData.attempt.gradingStatus, 'verified');
      assert.ok(submitData.attempt.durationSeconds >= 0 && submitData.attempt.durationSeconds <= 90);
      assert.ok(submitData.rejectedQuestionIds.includes('ai_mcq_1'));
      assert.equal(submitData.attempt.answers.length, 3);
      const unansweredEntry = submitData.attempt.answers.find((a) => a.questionId === 'mcq_9');
      assert.equal(unansweredEntry.isUnanswered, true);
      assert.equal(unansweredEntry.selectedOption, -1);
      assert.equal(unansweredEntry.isCorrect, false);

      // D. Idempotent retry with exact same submissionId returns 200 idempotentReplay and creates NO duplicate
      const replayRes = await fetch(`http://localhost:${port}/api/quizzes/attempts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: charlieCookie },
        body: JSON.stringify({
          submissionId: 'sub_charlie_timed_1',
          quizId: 'assess_oop_1',
          subject: 'OOP',
          mode: 'timed',
          totalQuestions: 3,
          durationSeconds: 10,
          answers: [{ questionId: 'mcq_1', selectedOption: 1 }],
        }),
      });
      assert.equal(replayRes.status, 200);
      const replayData = await replayRes.json();
      assert.equal(replayData.idempotentReplay, true);
      assert.equal(replayData.attempt.id, submitData.attempt.id);

      // Cross-user submissionId replay/overwrite is forbidden (403)
      const hijackRes = await fetch(`http://localhost:${port}/api/quizzes/attempts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: daveCookie },
        body: JSON.stringify({
          submissionId: 'sub_charlie_timed_1',
          quizId: 'assess_oop_1',
          subject: 'OOP',
          mode: 'timed',
          totalQuestions: 3,
          answers: [{ questionId: 'mcq_1', selectedOption: 1 }],
        }),
      });
      assert.equal(hijackRes.status, 403);

      // E. Offline-started untimed submission (no prior /sessions call) derives validated questionIds & ignores timedOut=true
      const startedAgo = new Date(Date.now() - 25000).toISOString();
      const offlineSyncRes = await fetch(`http://localhost:${port}/api/quizzes/attempts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: charlieCookie },
        body: JSON.stringify({
          submissionId: 'sub_charlie_offline_untimed_1',
          quizId: 'assess_offline_1',
          subject: 'OOP',
          mode: 'assessment',
          difficultyFilter: 'all',
          timeLimitSeconds: 0,
          startedAt: startedAgo,
          timedOut: true, // should be forced false because assessment is untimed
          questionIds: ['mcq_1', 'mcq_2', 'mcq_1'], // duplicate ID inside questionIds
          totalQuestions: 2,
          durationSeconds: 5,
          answers: [
            { questionId: 'mcq_1', selectedOption: 1 },
            { questionId: 'mcq_2', selectedOption: 1 },
          ],
        }),
      });
      assert.equal(offlineSyncRes.status, 201);
      const offlineSyncData = await offlineSyncRes.json();
      assert.equal(offlineSyncData.attempt.totalQuestions, 2);
      assert.equal(offlineSyncData.attempt.correctAnswers, 2);
      assert.equal(offlineSyncData.attempt.scorePercentage, 100);
      assert.equal(offlineSyncData.attempt.isTimed, false);
      assert.equal(offlineSyncData.attempt.timedOut, false);
      assert.ok(offlineSyncData.attempt.durationSeconds >= 20 && offlineSyncData.attempt.durationSeconds <= 35);

      // Verify Charlie's history contains exactly 2 attempts (no duplicate from replay)
      const charlieHistRes = await fetch(`http://localhost:${port}/api/quizzes/history`, {
        headers: { Cookie: charlieCookie },
      });
      const charlieHistData = await charlieHistRes.json();
      assert.equal(charlieHistData.total, 2);
    } finally {
      server.close();
    }
  });

  await t.test('14. Phase 4: Spaced-repetition SM-2 backend scheduling, idempotent sync, sessions, stats, and ownership', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      // A. Unauthenticated requests rejected with 401
      const unauthDue = await fetch(`http://localhost:${port}/api/flashcards/due`);
      assert.equal(unauthDue.status, 401);

      // Login two separate users
      const eveRes = await fetch(`http://localhost:${port}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: 'mock_dev_token_phase4eve' }),
      });
      const eveCookie = eveRes.headers.get('set-cookie').split(';')[0];

      const frankRes = await fetch(`http://localhost:${port}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: 'mock_dev_token_phase4frank' }),
      });
      const frankCookie = frankRes.headers.get('set-cookie').split(';')[0];

      // B. Reject unknown flashcardId & invalid ratings
      const badCardRes = await fetch(`http://localhost:${port}/api/flashcards/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: eveCookie },
        body: JSON.stringify({ flashcardId: 'does_not_exist_999', rating: 'good' }),
      });
      assert.equal(badCardRes.status, 400);

      const badRatingRes = await fetch(`http://localhost:${port}/api/flashcards/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: eveCookie },
        body: JSON.stringify({ flashcardId: 'fc_1', rating: 'perfect_cheat' }),
      });
      assert.equal(badRatingRes.status, 400);

      // C. Server computes SM-2 schedule authoritatively & ignores tampered client easeFactor/intervalDays
      const r1Res = await fetch(`http://localhost:${port}/api/flashcards/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: eveCookie },
        body: JSON.stringify({
          flashcardId: 'fc_1',
          rating: 'good',
          clientEventId: 'fcev_eve_good_1',
          easeFactor: 99,
          intervalDays: 365,
        }),
      });
      assert.equal(r1Res.status, 201);
      const r1Data = await r1Res.json();
      assert.equal(r1Data.idempotentReplay, false);
      assert.equal(r1Data.review.intervalDays, 1);
      assert.equal(r1Data.review.easeFactor, 2.5);
      assert.equal(r1Data.review.repetitionCount, 1);
      assert.equal(r1Data.review.reviewCount, 1);
      assert.equal(r1Data.review.relatedTopicId, 'oop_oop-interview-study-material');

      // D. Duplicate review prevention using same clientEventId
      const dupReviewRes = await fetch(`http://localhost:${port}/api/flashcards/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: eveCookie },
        body: JSON.stringify({
          flashcardId: 'fc_1',
          rating: 'good',
          clientEventId: 'fcev_eve_good_1',
        }),
      });
      assert.equal(dupReviewRes.status, 200);
      const dupReviewData = await dupReviewRes.json();
      assert.equal(dupReviewData.idempotentReplay, true);
      assert.equal(dupReviewData.review.reviewCount, 1); // unchanged!

      // E. Second review ("good") schedules 6 days; third ("again") resets repetitionCount & increments lapseCount
      const r2Res = await fetch(`http://localhost:${port}/api/flashcards/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: eveCookie },
        body: JSON.stringify({
          flashcardId: 'fc_1',
          rating: 'good',
          clientEventId: 'fcev_eve_good_2',
        }),
      });
      assert.equal(r2Res.status, 201);
      const r2Data = await r2Res.json();
      assert.equal(r2Data.review.intervalDays, 6);
      assert.equal(r2Data.review.repetitionCount, 2);
      assert.equal(r2Data.review.reviewCount, 2);

      const r3Res = await fetch(`http://localhost:${port}/api/flashcards/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: eveCookie },
        body: JSON.stringify({
          flashcardId: 'fc_1',
          rating: 'again',
          clientEventId: 'fcev_eve_again_3',
        }),
      });
      assert.equal(r3Res.status, 201);
      const r3Data = await r3Res.json();
      assert.equal(r3Data.review.repetitionCount, 0);
      assert.equal(r3Data.review.intervalDays, 1);
      assert.equal(r3Data.review.lapseCount, 1);
      assert.equal(r3Data.review.status, 'relearning');
      assert.ok(r3Data.flashcardProgress.needsRevision.includes('fc_1'));

      // F. Offline batch sync endpoint applies new events and ignores already-synced clientEventId duplicates
      const syncRes = await fetch(`http://localhost:${port}/api/flashcards/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: eveCookie },
        body: JSON.stringify({
          events: [
            {
              flashcardId: 'fc_1',
              rating: 'good',
              clientEventId: 'fcev_eve_good_1', // already recorded above -> must be replayed, not duplicated!
              reviewedAt: '2026-05-01T10:00:00.000Z',
            },
            {
              flashcardId: 'fc_2',
              rating: 'easy',
              clientEventId: 'fcev_eve_sync_fc2',
              reviewedAt: '2026-05-02T10:00:00.000Z',
            },
          ],
        }),
      });
      assert.equal(syncRes.status, 200);
      const syncData = await syncRes.json();
      assert.equal(syncData.appliedCount, 1);
      assert.equal(syncData.replayedCount, 1);
      assert.equal(syncData.schedules.fc_2.intervalDays, 4);

      // G. Start, pause, resume, complete review session & verify cross-user isolation
      const startSessRes = await fetch(`http://localhost:${port}/api/flashcards/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: eveCookie },
        body: JSON.stringify({
          sessionId: 'fcs_eve_session_1',
          subject: 'OOP',
          mode: 'due',
          cardIds: ['fc_1', 'fc_2'],
        }),
      });
      assert.equal(startSessRes.status, 201);

      const pauseRes = await fetch(`http://localhost:${port}/api/flashcards/sessions/fcs_eve_session_1`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: eveCookie },
        body: JSON.stringify({ status: 'paused', currentIndex: 1 }),
      });
      assert.equal(pauseRes.status, 200);
      const pauseData = await pauseRes.json();
      assert.equal(pauseData.session.status, 'paused');

      // Frank cannot modify or see Eve's session or review stats
      const frankTamperRes = await fetch(`http://localhost:${port}/api/flashcards/sessions/fcs_eve_session_1`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: frankCookie },
        body: JSON.stringify({ status: 'completed' }),
      });
      assert.equal(frankTamperRes.status, 404);

      const frankStatsRes = await fetch(`http://localhost:${port}/api/flashcards/stats`, {
        headers: { Cookie: frankCookie },
      });
      const frankStatsData = await frankStatsRes.json();
      assert.equal(frankStatsData.stats.reviewedToday, 0);
      assert.equal(frankStatsData.stats.newCards, 225);

      // Stats, subjects, and history endpoints for Eve
      const [statsRes, subjRes, histRes, dueRes] = await Promise.all([
        fetch(`http://localhost:${port}/api/flashcards/stats`, { headers: { Cookie: eveCookie } }),
        fetch(`http://localhost:${port}/api/flashcards/subjects`, { headers: { Cookie: eveCookie } }),
        fetch(`http://localhost:${port}/api/flashcards/history`, { headers: { Cookie: eveCookie } }),
        fetch(`http://localhost:${port}/api/flashcards/due?subject=OOP`, { headers: { Cookie: eveCookie } }),
      ]);
      assert.equal(statsRes.status, 200);
      assert.equal(subjRes.status, 200);
      assert.equal(histRes.status, 200);
      assert.equal(dueRes.status, 200);

      const statsJson = await statsRes.json();
      const histJson = await histRes.json();
      const dueJson = await dueRes.json();
      assert.equal(statsJson.stats.totalCards, 225);
      assert.equal(statsJson.stats.relearningCards, 1);
      assert.equal(histJson.total, 4); // 3 reviews on fc_1 + 1 synced review on fc_2
      assert.ok(dueJson.dueCards.length > 0);
      assert.equal(dueJson.activeSession.sessionId, 'fcs_eve_session_1');
    } finally {
      server.close();
    }
  });

  await t.test('15. Phase 5: Personalized learning profile, readiness score, recommendations, daily plan, career role prep, and diagnostic', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      // A. Unauthenticated protection
      const unauthReadiness = await fetch(`http://localhost:${port}/api/learning/readiness`);
      assert.equal(unauthReadiness.status, 401);

      const ginaRes = await fetch(`http://localhost:${port}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: 'mock_dev_token_phase5gina' }),
      });
      const ginaCookie = ginaRes.headers.get('set-cookie').split(';')[0];

      const hankRes = await fetch(`http://localhost:${port}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: 'mock_dev_token_phase5hank' }),
      });
      const hankCookie = hankRes.headers.get('set-cookie').split(';')[0];

      // B. Brand new user -> readiness score = 0 and all categories marked insufficient_data
      const initReadinessRes = await fetch(`http://localhost:${port}/api/learning/readiness`, {
        headers: { Cookie: ginaCookie },
      });
      assert.equal(initReadinessRes.status, 200);
      const initReadinessData = await initReadinessRes.json();
      assert.equal(initReadinessData.readiness.overallScore, 0);
      assert.equal(initReadinessData.readiness.insufficientCategoriesCount, 7);

      // C. Record unverified attempt -> must NOT raise readiness score or OOP classification
      const unverifiedRes = await fetch(`http://localhost:${port}/api/quizzes/attempts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: ginaCookie },
        body: JSON.stringify({
          quizId: 'unverified_phase5_1',
          subject: 'OOP',
          mode: 'assessment',
          totalQuestions: 5,
          correctAnswers: 5,
          answers: [{ questionId: 'unknown_fake_1', selectedOption: 0, isCorrect: true }],
        }),
      });
      assert.equal(unverifiedRes.status, 201);

      const postUnverifiedReadiness = await (
        await fetch(`http://localhost:${port}/api/learning/readiness`, { headers: { Cookie: ginaCookie } })
      ).json();
      assert.equal(postUnverifiedReadiness.readiness.overallScore, 0);

      // D. Complete diagnostic start -> tracked QuizSession -> authoritative grading updates profile & readiness
      const diagRes = await fetch(`http://localhost:${port}/api/learning/diagnostic`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: ginaCookie },
        body: JSON.stringify({
          subjects: ['oop'],
          difficulty: 'all',
          questionCount: 5,
          submissionId: 'diag_gina_oop_1',
        }),
      });
      assert.equal(diagRes.status, 201);
      const diagData = await diagRes.json();
      assert.equal(diagData.diagnostic.questionIds.length, 5);

      // Submit canonical correct answers via existing /api/quizzes/attempts engine
      const submitDiagRes = await fetch(`http://localhost:${port}/api/quizzes/attempts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: ginaCookie },
        body: JSON.stringify({
          submissionId: 'diag_gina_oop_1',
          quizId: 'diag_gina_oop_1',
          subject: 'OOP',
          mode: 'assessment',
          questionIds: diagData.diagnostic.questionIds,
          totalQuestions: 5,
          answers: diagData.diagnostic.questionIds.map((qid) => ({ questionId: qid, selectedOption: 1 })),
        }),
      });
      assert.equal(submitDiagRes.status, 201);

      // Also solve coding, SQL, lessons, and mock interview for Gina
      await Promise.all([
        fetch(`http://localhost:${port}/api/progress/lessons/oop_polymorphism/complete`, {
          method: 'POST',
          headers: { Cookie: ginaCookie },
        }),
        fetch(`http://localhost:${port}/api/progress/lessons/oop_oop-interview-study-material/complete`, {
          method: 'POST',
          headers: { Cookie: ginaCookie },
        }),
        fetch(`http://localhost:${port}/api/progress/coding/code_1`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Cookie: ginaCookie },
          body: JSON.stringify({ status: 'solved' }),
        }),
        fetch(`http://localhost:${port}/api/progress/sql/sql_1`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Cookie: ginaCookie },
          body: JSON.stringify({ query: 'SELECT MAX(salary) FROM Employee;' }),
        }),
        fetch(`http://localhost:${port}/api/progress/mock`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: ginaCookie },
          body: JSON.stringify({ sessionId: 'mock_gina_1', category: 'oop', scores: [8, 9] }),
        }),
      ]);

      // Readiness should now reflect real evidence across Core Tech, Coding, DBMS/SQL, Study Material, and Mock Interview
      const updatedReadiness = await (
        await fetch(`http://localhost:${port}/api/learning/readiness`, { headers: { Cookie: ginaCookie } })
      ).json();
      assert.ok(updatedReadiness.readiness.overallScore > 15);
      assert.ok(updatedReadiness.readiness.readyCategoriesCount >= 4);

      // E. Recommendations & Daily Study Plan lifecycle + task completion + regeneration preserving completed task
      const recsRes = await fetch(`http://localhost:${port}/api/learning/recommendations`, {
        headers: { Cookie: ginaCookie },
      });
      const recsData = await recsRes.json();
      assert.ok(recsData.recommendations.length > 0);
      const ids = recsData.recommendations.map((r) => r.id);
      assert.equal(new Set(ids).size, ids.length);

      const planCreateRes = await fetch(`http://localhost:${port}/api/learning/plan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: ginaCookie },
        body: JSON.stringify({ durationMinutes: 60 }),
      });
      assert.ok([200, 201].includes(planCreateRes.status));
      const planCreateData = await planCreateRes.json();
      assert.ok(planCreateData.plan.tasks.length >= 2);
      const firstTaskId = planCreateData.plan.tasks[0].taskId;

      // Mark first task completed
      const toggleRes = await fetch(
        `http://localhost:${port}/api/learning/plan/tasks/${encodeURIComponent(firstTaskId)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Cookie: ginaCookie },
          body: JSON.stringify({ completed: true, actualMinutes: 20 }),
        }
      );
      assert.equal(toggleRes.status, 200);
      const toggleData = await toggleRes.json();
      assert.equal(toggleData.plan.completedCount, 1);
      assert.equal(toggleData.plan.actualStudyMinutes, 20);

      // Cross-user isolation: Hank cannot update Gina's task
      const hankTaskRes = await fetch(
        `http://localhost:${port}/api/learning/plan/tasks/${encodeURIComponent(firstTaskId)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Cookie: hankCookie },
          body: JSON.stringify({ completed: true }),
        }
      );
      assert.equal(hankTaskRes.status, 404);

      // Regenerating Gina's plan for 120 mins preserves completed task
      const regenRes = await fetch(`http://localhost:${port}/api/learning/plan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: ginaCookie },
        body: JSON.stringify({ durationMinutes: 120, preserveCompleted: true }),
      });
      const regenData = await regenRes.json();
      assert.equal(regenData.plan.completedCount, 1);

      // F. Role preparation + Analytics endpoints
      const [profileRes, analyticsRes, roleRes, badRoleRes] = await Promise.all([
        fetch(`http://localhost:${port}/api/learning/profile`, { headers: { Cookie: ginaCookie } }),
        fetch(`http://localhost:${port}/api/learning/analytics`, { headers: { Cookie: ginaCookie } }),
        fetch(`http://localhost:${port}/api/learning/roles/java-dev?companyId=google&saveTarget=true`, {
          headers: { Cookie: ginaCookie },
        }),
        fetch(`http://localhost:${port}/api/learning/roles/nonexistent_role`, {
          headers: { Cookie: ginaCookie },
        }),
      ]);
      assert.equal(profileRes.status, 200);
      assert.equal(analyticsRes.status, 200);
      assert.equal(roleRes.status, 200);
      assert.equal(badRoleRes.status, 400);

      const analyticsData = await analyticsRes.json();
      assert.equal(analyticsData.subjects.length, 22);
      assert.ok(analyticsData.trends.dailyActivitySeries.length === 14);

      const roleData = await roleRes.json();
      assert.equal(roleData.rolePreparation.role.id, 'java-dev');
      assert.equal(roleData.rolePreparation.companyContext.id, 'google');
    } finally {
      server.close();
    }
  });

  await t.test('16. Phase 6 AI Mock Interviews: lifecycle, ownership, idempotency, follow-up, analytics & readiness sync', async () => {
    const app = createApp();
    const server = await new Promise((resolve) => {
      const s = app.listen(0, () => resolve(s));
    });
    const { port } = server.address();

    try {
      // A. Auth guard check
      const unauthStart = await fetch(`http://localhost:${port}/api/interviews/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ interviewType: 'technical' }),
      });
      assert.equal(unauthStart.status, 401);

      const unauthAnalytics = await fetch(`http://localhost:${port}/api/interviews/analytics`);
      assert.equal(unauthAnalytics.status, 401);

      // Login Ian & Jane
      const ianLogin = await fetch(`http://localhost:${port}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: 'mock_dev_token_phase6ian' }),
      });
      assert.equal(ianLogin.status, 200);
      const ianCookie = ianLogin.headers.get('set-cookie').split(';')[0];

      const janeLogin = await fetch(`http://localhost:${port}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: 'mock_dev_token_phase6jane' }),
      });
      assert.equal(janeLogin.status, 200);
      const janeCookie = janeLogin.headers.get('set-cookie').split(';')[0];

      // B. Validation errors
      const badTypeRes = await fetch(`http://localhost:${port}/api/interviews/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: ianCookie },
        body: JSON.stringify({ interviewType: 'invalid_type_xyz' }),
      });
      assert.equal(badTypeRes.status, 400);

      // C. Start adaptive session (must NOT leak idealAnswer or expectedConcepts on unanswered Q1)
      const startRes = await fetch(`http://localhost:${port}/api/interviews/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: ianCookie },
        body: JSON.stringify({
          targetRoleId: 'swe',
          interviewType: 'technical',
          difficulty: 'intermediate',
          questionCount: 4,
          subject: 'oop',
          experienceLevel: 'mid',
        }),
      });
      assert.equal(startRes.status, 201);
      const startData = await startRes.json();
      assert.equal(startData.success, true);
      const sessId = startData.session.sessionId;
      assert.equal(startData.session.status, 'in_progress');
      assert.equal(startData.session.questions.length, 1);
      const q1 = startData.session.questions[0];
      assert.equal(q1.expectedConcepts, undefined);
      assert.equal(q1.idealAnswer, undefined);

      // D. Ownership isolation: Jane gets 404 reading or answering Ian's session
      const janeGetRes = await fetch(`http://localhost:${port}/api/interviews/sessions/${sessId}`, {
        headers: { Cookie: janeCookie },
      });
      assert.equal(janeGetRes.status, 404);

      const janeAnsRes = await fetch(`http://localhost:${port}/api/interviews/sessions/${sessId}/answers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: janeCookie },
        body: JSON.stringify({ questionId: q1.questionId, answerText: 'Unauthorized probe' }),
      });
      assert.equal(janeAnsRes.status, 404);

      // E. Empty answerText without skip=true returns 400
      const emptyAnsRes = await fetch(`http://localhost:${port}/api/interviews/sessions/${sessId}/answers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: ianCookie },
        body: JSON.stringify({ questionId: q1.questionId, answerText: '   ' }),
      });
      assert.equal(emptyAnsRes.status, 400);

      // F. Submit Q1 answer & verify server-side evaluation + next adaptive question (no repeats)
      const submit1Res = await fetch(`http://localhost:${port}/api/interviews/sessions/${sessId}/answers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: ianCookie },
        body: JSON.stringify({
          questionId: q1.questionId,
          answerText:
            'Polymorphism allows objects to take multiple forms through compile-time method overloading with distinct signatures and runtime method overriding via dynamic dispatch across inheritance.',
          submissionEventId: 'ev_ian_q1_01',
        }),
      });
      assert.equal(submit1Res.status, 200);
      const submit1Data = await submit1Res.json();
      assert.equal(submit1Data.idempotentReplay, false);
      assert.equal(submit1Data.latestAnswer.evaluation.evaluationSource, 'rule_based_fallback');
      assert.ok(submit1Data.latestAnswer.evaluation.overallScore > 0);
      assert.equal(submit1Data.session.questions.length, 2);
      const q2 = submit1Data.session.questions[1];
      assert.notEqual(q2.questionId, q1.questionId);
      assert.equal(q2.expectedConcepts, undefined);

      // G. Duplicate submission with same submissionEventId returns idempotentReplay=true
      const replayRes = await fetch(`http://localhost:${port}/api/interviews/sessions/${sessId}/answers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: ianCookie },
        body: JSON.stringify({
          questionId: q1.questionId,
          answerText: 'Retried network payload',
          submissionEventId: 'ev_ian_q1_01',
        }),
      });
      assert.equal(replayRes.status, 200);
      const replayData = await replayRes.json();
      assert.equal(replayData.idempotentReplay, true);
      assert.equal(replayData.session.answers.length, 1);

      // H. Conversational follow-up preserves Q1 original evaluation
      const origScoreQ1 = submit1Data.latestAnswer.evaluation.overallScore;
      const followRes = await fetch(`http://localhost:${port}/api/interviews/sessions/${sessId}/follow-up`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: ianCookie },
        body: JSON.stringify({
          questionId: q1.questionId,
          followUpAnswer: 'For example, static methods use compile-time method hiding rather than runtime dynamic dispatch.',
        }),
      });
      assert.equal(followRes.status, 200);
      const followData = await followRes.json();
      assert.equal(followData.session.answers[0].evaluation.overallScore, origScoreQ1);
      assert.ok(followData.followUpFeedback.clarityScore >= 5);

      // I. Skip Q2 cleanly
      const skipRes = await fetch(`http://localhost:${port}/api/interviews/sessions/${sessId}/evaluate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: ianCookie },
        body: JSON.stringify({
          questionId: q2.questionId,
          skip: true,
          submissionEventId: 'ev_ian_q2_skip',
        }),
      });
      assert.equal(skipRes.status, 200);
      const skipData = await skipRes.json();
      assert.equal(skipData.latestAnswer.skipped, true);
      assert.equal(skipData.latestAnswer.evaluation.overallScore, 0);

      // J. Pause & Resume session
      const pauseRes = await fetch(`http://localhost:${port}/api/interviews/sessions/${sessId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: ianCookie },
        body: JSON.stringify({ status: 'paused' }),
      });
      assert.equal(pauseRes.status, 200);
      assert.equal((await pauseRes.json()).session.status, 'paused');

      const resumeRes = await fetch(`http://localhost:${port}/api/interviews/sessions/${sessId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: ianCookie },
        body: JSON.stringify({ status: 'in_progress' }),
      });
      assert.equal(resumeRes.status, 200);
      assert.equal((await resumeRes.json()).session.status, 'in_progress');

      // G2. Concurrent duplicate answer request (simulating double-click / simultaneous retry)
      const q3 = skipData.session.questions[2];
      assert.ok(q3 && q3.expectedConcepts === undefined && q3.idealAnswer === undefined);
      const [concAnsA, concAnsB] = await Promise.all([
        fetch(`http://localhost:${port}/api/interviews/sessions/${sessId}/answers`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: ianCookie },
          body: JSON.stringify({
            questionId: q3.questionId,
            answerText: 'Concurrent answer check for OOP encapsulation and invariants.',
            submissionEventId: 'ev_ian_q3_conc',
          }),
        }),
        fetch(`http://localhost:${port}/api/interviews/sessions/${sessId}/answers`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: ianCookie },
          body: JSON.stringify({
            questionId: q3.questionId,
            answerText: 'Concurrent answer check for OOP encapsulation and invariants.',
            submissionEventId: 'ev_ian_q3_conc',
          }),
        }),
      ]);
      assert.equal(concAnsA.status, 200);
      assert.equal(concAnsB.status, 200);
      const [concJsonA, concJsonB] = await Promise.all([concAnsA.json(), concAnsB.json()]);
      assert.equal(concJsonA.session.answers.length, 3);
      assert.equal(concJsonB.session.answers.length, 3);
      assert.ok(concJsonA.idempotentReplay || concJsonB.idempotentReplay);

      // K. Complete session concurrently -> updates mockProgress, StudyActivity & Phase 5 Readiness strictly ONCE
      const [completeRes1, completeRes2] = await Promise.all([
        fetch(`http://localhost:${port}/api/interviews/sessions/${sessId}/status`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Cookie: ianCookie },
          body: JSON.stringify({ status: 'completed' }),
        }),
        fetch(`http://localhost:${port}/api/interviews/sessions/${sessId}/status`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Cookie: ianCookie },
          body: JSON.stringify({ status: 'completed' }),
        }),
      ]);
      assert.equal(completeRes1.status, 200);
      assert.equal(completeRes2.status, 200);
      const [completeData1, completeData2] = await Promise.all([
        completeRes1.json(),
        completeRes2.json(),
      ]);
      assert.equal(completeData1.session.status, 'completed');
      assert.equal(completeData2.session.status, 'completed');
      assert.equal(completeData1.mockProgress.completedSessions, 1);
      assert.equal(completeData2.mockProgress.completedSessions, 1);

      // L. Analytics, StudyActivity single-entry check & Phase 5 Readiness reflect Ian's completed interview cleanly
      const [analyticsRes, readinessRes, historyRes, learningProfileRes] = await Promise.all([
        fetch(`http://localhost:${port}/api/interviews/analytics`, { headers: { Cookie: ianCookie } }),
        fetch(`http://localhost:${port}/api/learning/readiness`, { headers: { Cookie: ianCookie } }),
        fetch(`http://localhost:${port}/api/interviews/sessions`, { headers: { Cookie: ianCookie } }),
        fetch(`http://localhost:${port}/api/learning/profile`, { headers: { Cookie: ianCookie } }),
      ]);
      assert.equal(analyticsRes.status, 200);
      assert.equal(readinessRes.status, 200);
      assert.equal(historyRes.status, 200);
      assert.equal(learningProfileRes.status, 200);

      const analyticsJson = await analyticsRes.json();
      assert.equal(analyticsJson.analytics.completedSessions, 1);
      assert.ok(analyticsJson.analytics.fallbackEvaluatedAnswers >= 3);

      const profileJson = await learningProfileRes.json();
      assert.equal(profileJson.profile.totals.mockCompletedSessions, 1);

      const readinessJson = await readinessRes.json();
      const mockCat = readinessJson.readiness.categories.find((c) => c.key === 'mockInterview');
      assert.equal(mockCat.hasEnoughData, true);
      assert.ok(mockCat.evidenceSummary.includes('1 session(s)'));
      assert.ok(mockCat.evidenceSummary.includes('rule-based'));

      const historyJson = await historyRes.json();
      assert.equal(historyJson.sessions.length, 1);
      assert.equal(historyJson.sessions[0].sessionId, sessId);
    } finally {
      server.close();
    }
  });

  await t.test('17. Phase 7 Coding Workspace: public/hidden isolation, sandbox unavailability, verified vs mock submission, interviews & ownership', async () => {
    const app = createApp();
    const server = await new Promise((resolve) => {
      const s = app.listen(0, () => resolve(s));
    });
    const { port } = server.address();

    try {
      // A. Auth guards
      const [unauthProbs, unauthExec, unauthSubmit] = await Promise.all([
        fetch(`http://localhost:${port}/api/coding/problems`),
        fetch(`http://localhost:${port}/api/coding/execute`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ problemId: 'code_1', language: 'javascript', sourceCode: 'return 1;' }),
        }),
        fetch(`http://localhost:${port}/api/coding/submit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ problemId: 'code_1', language: 'javascript', sourceCode: 'return 1;' }),
        }),
      ]);
      assert.equal(unauthProbs.status, 401);
      assert.equal(unauthExec.status, 401);
      assert.equal(unauthSubmit.status, 401);

      // Login Karl & Lena
      const karlRes = await fetch(`http://localhost:${port}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: 'mock_dev_token_phase7karl' }),
      });
      const karlCookie = karlRes.headers.get('set-cookie').split(';')[0];

      const lenaRes = await fetch(`http://localhost:${port}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: 'mock_dev_token_phase7lena' }),
      });
      const lenaCookie = lenaRes.headers.get('set-cookie').split(';')[0];

      // B. Validation errors
      const badLang = await fetch(`http://localhost:${port}/api/coding/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: karlCookie },
        body: JSON.stringify({ problemId: 'code_1', language: 'rust', sourceCode: 'fn main(){}' }),
      });
      assert.equal(badLang.status, 400);

      // C. Problems endpoint returns 12 problems WITHOUT hidden test inputs/expectedOutputs
      const probsRes = await fetch(`http://localhost:${port}/api/coding/problems`, {
        headers: { Cookie: karlCookie },
      });
      assert.equal(probsRes.status, 200);
      const probsJson = await probsRes.json();
      assert.equal(probsJson.problems.length, 12);
      assert.equal(probsJson.sandboxStatus.available, false);
      assert.equal(probsJson.problems[0].hiddenTests, undefined);

      // D. Default unavailable execution returns Execution Unavailable honestly & NEVER marks solved
      const unavailExec = await fetch(`http://localhost:${port}/api/coding/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: karlCookie },
        body: JSON.stringify({
          problemId: 'code_1',
          language: 'javascript',
          sourceCode: 'function solve() { return [0,1]; }',
          submissionEventId: 'csub_karl_unavail_1',
        }),
      });
      assert.equal(unavailExec.status, 201);
      const unavailJson = await unavailExec.json();
      assert.equal(unavailJson.submission.status, 'Execution Unavailable');
      assert.equal(unavailJson.submission.isVerifiedExecution, false);
      assert.equal(unavailJson.markedSolved, false);
      assert.equal(unavailJson.codingProgress.solved.length, 0);

      // E. Mock preview Accepted (isVerifiedExecution=false) MUST NOT count as solved
      app.locals.codingSandboxRunner = async ({ tests }) => ({
        executionMode: 'mock_preview',
        isVerifiedExecution: false,
        runtimeMs: 5,
        rawOutputs: tests.map((t) => ({ id: t.id, ok: true, actualOutput: t.expectedOutput, runtimeMs: 2 })),
      });
      const mockSub = await fetch(`http://localhost:${port}/api/coding/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: karlCookie },
        body: JSON.stringify({
          problemId: 'code_1',
          language: 'javascript',
          sourceCode: 'function solve() { return [0,1]; }',
          submissionEventId: 'csub_karl_mock_1',
        }),
      });
      assert.equal(mockSub.status, 201);
      const mockJson = await mockSub.json();
      assert.equal(mockJson.submission.status, 'Accepted');
      assert.equal(mockJson.submission.isVerifiedExecution, false);
      assert.equal(mockJson.markedSolved, false);
      assert.equal(mockJson.codingProgress.solved.length, 0);

      // F. Verified sandbox runner: Wrong Answer then Accepted -> marks solved ONCE + idempotency + hidden isolation
      app.locals.codingSandboxRunner = async ({ tests }) => ({
        executionMode: 'remote_sandbox',
        isVerifiedExecution: true,
        runtimeMs: 11,
        rawOutputs: tests.map((t) => ({ id: t.id, ok: true, actualOutput: '[9,9]', runtimeMs: 3 })),
      });
      const wrongSub = await fetch(`http://localhost:${port}/api/coding/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: karlCookie },
        body: JSON.stringify({
          problemId: 'code_1',
          language: 'python',
          sourceCode: 'def solve(d): return [9,9]',
          submissionEventId: 'csub_karl_wrong_1',
        }),
      });
      assert.equal(wrongSub.status, 201);
      const wrongJson = await wrongSub.json();
      assert.equal(wrongJson.submission.status, 'Wrong Answer');
      assert.equal(wrongJson.markedSolved, false);
      assert.equal(wrongJson.submission.hiddenTotal, 2);
      assert.equal(wrongJson.submission.hiddenPassed, 0);
      assert.equal(JSON.stringify(wrongJson).includes('-3,4,3,90'), false);

      app.locals.codingSandboxRunner = async ({ tests }) => ({
        executionMode: 'remote_sandbox',
        isVerifiedExecution: true,
        runtimeMs: 9,
        rawOutputs: tests.map((t) => ({ id: t.id, ok: true, actualOutput: t.expectedOutput, runtimeMs: 2 })),
      });
      const accSub = await fetch(`http://localhost:${port}/api/coding/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: karlCookie },
        body: JSON.stringify({
          problemId: 'code_1',
          language: 'python',
          sourceCode: 'def solve(d): return [0,1]',
          submissionEventId: 'csub_karl_acc_1',
        }),
      });
      assert.equal(accSub.status, 201);
      const accJson = await accSub.json();
      assert.equal(accJson.submission.status, 'Accepted');
      assert.equal(accJson.markedSolved, true);
      assert.deepEqual(accJson.codingProgress.solved, ['code_1']);
      assert.ok(accJson.submission.aiReview.cannotOverrideVerdict);

      // Duplicate submissionEventId replay (sequential & concurrent) returns existing record without duplicating
      const dupSub = await fetch(`http://localhost:${port}/api/coding/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: karlCookie },
        body: JSON.stringify({
          problemId: 'code_1',
          language: 'python',
          sourceCode: 'def solve(d): return [0,1]',
          submissionEventId: 'csub_karl_acc_1',
        }),
      });
      assert.equal(dupSub.status, 200);
      assert.equal((await dupSub.json()).idempotentReplay, true);

      const [concSub1, concSub2] = await Promise.all([
        fetch(`http://localhost:${port}/api/coding/submit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: karlCookie },
          body: JSON.stringify({
            problemId: 'code_2',
            language: 'javascript',
            sourceCode: 'function solve({head}) { return [...head].reverse(); }',
            submissionEventId: 'csub_karl_conc_2',
          }),
        }),
        fetch(`http://localhost:${port}/api/coding/submit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: karlCookie },
          body: JSON.stringify({
            problemId: 'code_2',
            language: 'javascript',
            sourceCode: 'function solve({head}) { return [...head].reverse(); }',
            submissionEventId: 'csub_karl_conc_2',
          }),
        }),
      ]);
      assert.ok([200, 201].includes(concSub1.status));
      assert.ok([200, 201].includes(concSub2.status));
      const [cj1, cj2] = await Promise.all([concSub1.json(), concSub2.json()]);
      assert.ok(cj1.idempotentReplay || cj2.idempotentReplay, 'Concurrent retry must trigger idempotentReplay cleanly');

      // G. Timed Coding Interview lifecycle, server-authoritative timer & ownership isolation
      const startIv = await fetch(`http://localhost:${port}/api/coding/interviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: karlCookie },
        body: JSON.stringify({ targetRoleId: 'swe', difficulty: 'easy', problemCount: 2, durationMinutes: 30 }),
      });
      assert.equal(startIv.status, 201);
      const ivData = await startIv.json();
      const ivId = ivData.session.sessionId;
      assert.equal(ivData.session.problems.length, 2);

      // Ownership isolation: Lena gets 404 on Karl's coding interview
      const lenaIv = await fetch(`http://localhost:${port}/api/coding/interviews/${ivId}`, {
        headers: { Cookie: lenaCookie },
      });
      assert.equal(lenaIv.status, 404);

      const firstProbId = ivData.session.problems[0].problemId;
      // Attempt client timer spoofing (elapsedSeconds: 50000) — server MUST compute authoritative elapsed time instead
      const ivSubmit = await fetch(`http://localhost:${port}/api/coding/interviews/${ivId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: karlCookie },
        body: JSON.stringify({
          submitProblemId: firstProbId,
          submitLanguage: 'javascript',
          submitCode: 'function solve() { return true; }',
          elapsedSeconds: 50000,
        }),
      });
      assert.equal(ivSubmit.status, 200);
      const ivSubmitJson = await ivSubmit.json();
      assert.ok(ivSubmitJson.session.elapsedSeconds < 60, `Server timer should ignore spoofed 50000 client elapsedSeconds (got ${ivSubmitJson.session.elapsedSeconds})`);

      // Pause then Resume
      const ivPause = await fetch(`http://localhost:${port}/api/coding/interviews/${ivId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: karlCookie },
        body: JSON.stringify({ status: 'paused', draftProblemId: firstProbId, draftLanguage: 'python', draftCode: 'def solve(d): return d' }),
      });
      assert.equal((await ivPause.json()).session.status, 'paused');

      const ivResume = await fetch(`http://localhost:${port}/api/coding/interviews/${ivId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: karlCookie },
        body: JSON.stringify({ status: 'in_progress' }),
      });
      assert.equal((await ivResume.json()).session.status, 'in_progress');

      // Concurrent completion calls -> strictly 1 updates, second is idempotentReplay=true
      const [ivDone1, ivDone2] = await Promise.all([
        fetch(`http://localhost:${port}/api/coding/interviews/${ivId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Cookie: karlCookie },
          body: JSON.stringify({ status: 'completed', elapsedSeconds: 50000 }),
        }),
        fetch(`http://localhost:${port}/api/coding/interviews/${ivId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Cookie: karlCookie },
          body: JSON.stringify({ status: 'completed', elapsedSeconds: 50000 }),
        }),
      ]);
      assert.equal(ivDone1.status, 200);
      assert.equal(ivDone2.status, 200);
      const [doneJson1, doneJson2] = await Promise.all([ivDone1.json(), ivDone2.json()]);
      assert.equal(doneJson1.session.status, 'completed');
      assert.equal(doneJson2.session.status, 'completed');
      assert.equal(doneJson1.session.finalScore, 50); // 1 of 2 solved = 50%
      assert.ok(doneJson1.idempotentReplay || doneJson2.idempotentReplay, 'Concurrent interview completion must trigger idempotentReplay');

      // H. Coding analytics & Phase 5 Readiness integration reflect Karl's verified work cleanly
      const [cAnalyticsRes, lReadinessRes] = await Promise.all([
        fetch(`http://localhost:${port}/api/coding/analytics`, { headers: { Cookie: karlCookie } }),
        fetch(`http://localhost:${port}/api/learning/readiness`, { headers: { Cookie: karlCookie } }),
      ]);
      assert.equal(cAnalyticsRes.status, 200);
      assert.equal(lReadinessRes.status, 200);

      const cAnalytics = (await cAnalyticsRes.json()).analytics;
      assert.equal(cAnalytics.verifiedSubmissionsCount, 4); // wrong code_1 + acc code_1 + acc code_2 + interview acc
      assert.equal(cAnalytics.acceptedSubmissionsCount, 3);
      assert.equal(cAnalytics.completedCodingInterviews, 1);

      const readiness = (await lReadinessRes.json()).readiness;
      const codingCat = readiness.categories.find((c) => c.key === 'codingDsa');
      assert.equal(codingCat.hasEnoughData, true);
      assert.ok(codingCat.evidenceSummary.includes('verified submit accuracy'));
    } finally {
      server.close();
    }
  });

  await t.test('18. Phase 8 End-to-End Student Journey & Strict Cross-User Isolation Across Sign-Out', async () => {
    const app = createApp();
    app.locals.codingSandboxRunner = async ({ tests }) => ({
      executionMode: 'remote_sandbox',
      isVerifiedExecution: true,
      runtimeMs: 8,
      rawOutputs: tests.map((tItem) => ({
        id: tItem.id,
        ok: true,
        actualOutput: tItem.expectedOutput,
        runtimeMs: 2,
      })),
    });

    const server = await new Promise((resolve) => {
      const s = app.listen(0, () => resolve(s));
    });
    const { port } = server.address();

    try {
      // 1. Sign in as student Maya
      const mayaLogin = await fetch(`http://localhost:${port}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: 'mock_dev_token_phase8maya' }),
      });
      assert.equal(mayaLogin.status, 200);
      const mayaCookie = mayaLogin.headers.get('set-cookie').split(';')[0];

      // 2. Profile preferences
      const prefRes = await fetch(`http://localhost:${port}/api/users/me/preferences`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: mayaCookie },
        body: JSON.stringify({ dailyGoalTopics: 4, dailyGoalQuestions: 10 }),
      });
      assert.equal(prefRes.status, 200);

      // 3. Complete two study guides + bookmark
      await Promise.all([
        fetch(`http://localhost:${port}/api/progress/lessons/oop_polymorphism/complete`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: mayaCookie },
          body: JSON.stringify({}),
        }),
        fetch(`http://localhost:${port}/api/progress/lessons/dsa_hash-tables/complete`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: mayaCookie },
          body: JSON.stringify({}),
        }),
        fetch(`http://localhost:${port}/api/progress/bookmarks`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: mayaCookie },
          body: JSON.stringify({ contentId: 'oop_polymorphism', type: 'lesson' }),
        }),
      ]);

      // 4. Start & submit verified timed MCQ assessment via diagnostic endpoint + canonical grading
      const diagRes = await fetch(`http://localhost:${port}/api/learning/diagnostic`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: mayaCookie },
        body: JSON.stringify({ subjects: ['oop'], difficulty: 'all', questionCount: 5, submissionId: 'e2e_maya_diag_1' }),
      });
      assert.equal(diagRes.status, 201);
      const diagJson = await diagRes.json();

      const quizRes = await fetch(`http://localhost:${port}/api/quizzes/attempts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: mayaCookie },
        body: JSON.stringify({
          quizId: 'e2e_maya_diag_1',
          sessionId: diagJson.diagnostic.sessionId,
          submissionId: 'e2e_maya_sub_1',
          subject: 'OOP',
          mode: 'timed',
          totalQuestions: diagJson.diagnostic.questionIds.length,
          correctAnswers: 0,
          answers: diagJson.diagnostic.questionIds.map((qid) => ({ questionId: qid, selectedOption: 0 })),
        }),
      });
      assert.equal(quizRes.status, 201);

      // 5. Review 5 flashcards (spaced repetition)
      for (const cardId of ['fc_1', 'fc_2', 'oop_fc_3', 'fc_4', 'fc_5']) {
        const fcRes = await fetch(`http://localhost:${port}/api/flashcards/reviews`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: mayaCookie },
          body: JSON.stringify({ flashcardId: cardId, rating: 'good', clientEventId: `e2e_${cardId}` }),
        });
        assert.equal(fcRes.status, 201);
      }

      // 6. Solve Coding problem via verified sandbox & SQL problem
      const codeSub = await fetch(`http://localhost:${port}/api/coding/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: mayaCookie },
        body: JSON.stringify({
          problemId: 'code_1',
          language: 'javascript',
          sourceCode: 'function solve() { return [0,1]; }',
          submissionEventId: 'e2e_maya_code_1',
        }),
      });
      assert.equal(codeSub.status, 201);
      assert.equal((await codeSub.json()).markedSolved, true);

      const sqlRes = await fetch(`http://localhost:${port}/api/progress/sql/sql_1`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: mayaCookie },
        body: JSON.stringify({ query: 'SELECT MAX(salary) FROM Employee;' }),
      });
      assert.equal(sqlRes.status, 200);

      // 7. Complete AI Mock Interview session
      const ivStart = await fetch(`http://localhost:${port}/api/interviews/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: mayaCookie },
        body: JSON.stringify({ targetRoleId: 'swe', interviewType: 'technical', questionCount: 3, subject: 'oop' }),
      });
      const ivSessId = (await ivStart.json()).session.sessionId;
      const ivGet = await (await fetch(`http://localhost:${port}/api/interviews/sessions/${ivSessId}`, { headers: { Cookie: mayaCookie } })).json();
      await fetch(`http://localhost:${port}/api/interviews/sessions/${ivSessId}/answers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: mayaCookie },
        body: JSON.stringify({
          questionId: ivGet.session.questions[0].questionId,
          answerText: 'Method overloading compiles statically via signatures while overriding uses dynamic dispatch in subclasses.',
          submissionEventId: 'e2e_iv_q1',
        }),
      });
      await fetch(`http://localhost:${port}/api/interviews/sessions/${ivSessId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: mayaCookie },
        body: JSON.stringify({ status: 'completed' }),
      });

      // 8. Verify Dashboard + Progress + Learning Hub + Readiness + Recommendations + Study Plan all reflect cross-module progress
      const [dashRes, progRes, readinessRes, recRes, planRes] = await Promise.all([
        fetch(`http://localhost:${port}/api/progress/dashboard`, { headers: { Cookie: mayaCookie } }),
        fetch(`http://localhost:${port}/api/progress`, { headers: { Cookie: mayaCookie } }),
        fetch(`http://localhost:${port}/api/learning/readiness`, { headers: { Cookie: mayaCookie } }),
        fetch(`http://localhost:${port}/api/learning/recommendations`, { headers: { Cookie: mayaCookie } }),
        fetch(`http://localhost:${port}/api/learning/plan`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: mayaCookie },
          body: JSON.stringify({ durationMinutes: 60 }),
        }),
      ]);
      assert.equal(dashRes.status, 200);
      assert.equal(progRes.status, 200);
      assert.equal(readinessRes.status, 200);
      assert.equal(recRes.status, 200);
      assert.ok([200, 201].includes(planRes.status));

      const dashJson = await dashRes.json();
      const progJson = await progRes.json();
      assert.ok(dashJson.streak.currentStreak >= 1);
      assert.equal(progJson.progress.completedLessonIds.length, 2);
      assert.deepEqual(progJson.progress.codingProgress.solved, ['code_1']);
      assert.deepEqual(progJson.progress.sqlProgress.solved, ['sql_1']);

      const readJson = await readinessRes.json();
      assert.ok(readJson.readiness.readyCategoriesCount >= 5);
      assert.ok(readJson.readiness.overallScore >= 10, `Expected real non-inflated score >= 10, got ${readJson.readiness.overallScore}`);
      assert.ok(readJson.readiness.evidenceNormalizedScore >= 15);

      // 9. Logout & Sign in as User Noah -> assert zero cross-user data leakage
      await fetch(`http://localhost:${port}/api/auth/logout`, {
        method: 'POST',
        headers: { Cookie: mayaCookie },
      });

      const noahLogin = await fetch(`http://localhost:${port}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: 'mock_dev_token_phase8noah' }),
      });
      const noahCookie = noahLogin.headers.get('set-cookie').split(';')[0];

      const [noahProg, noahRead] = await Promise.all([
        (await fetch(`http://localhost:${port}/api/progress`, { headers: { Cookie: noahCookie } })).json(),
        (await fetch(`http://localhost:${port}/api/learning/readiness`, { headers: { Cookie: noahCookie } })).json(),
      ]);
      assert.equal(noahProg.progress.completedLessonIds.length, 0);
      assert.equal(noahProg.progress.codingProgress.solved.length, 0);
      assert.equal(noahRead.readiness.overallScore, 0);
      assert.equal(noahRead.readiness.readyCategoriesCount, 0);
    } finally {
      server.close();
    }
  });

  await t.test('19. Master Admin Control Center: bootstrap, RBAC, CSRF, session invalidation, CMS, audit logs & settings', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      // 1. Create Master Owner + Delegated Admin + Regular Student via Google SSO
      const ownerLogin = await fetch(`http://localhost:${port}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: 'mock_dev_token_masterowner' }),
      });
      const ownerJson = await ownerLogin.json();
      assert.equal(ownerJson.user.role, 'user');

      const adminLogin = await fetch(`http://localhost:${port}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: 'mock_dev_token_subadmin' }),
      });
      const adminCookieInitial = adminLogin.headers.get('set-cookie').split(';')[0];
      const adminUserJson = await adminLogin.json();

      const studentLogin = await fetch(`http://localhost:${port}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: 'mock_dev_token_studentgov' }),
      });
      const studentCookieInitial = studentLogin.headers.get('set-cookie').split(';')[0];
      const studentJson = await studentLogin.json();

      // 2. Unauthenticated & regular user rejected on Master Admin routes
      const unauthDash = await fetch(`http://localhost:${port}/api/master-admin/dashboard`);
      assert.equal(unauthDash.status, 401);

      const userDash = await fetch(`http://localhost:${port}/api/master-admin/dashboard`, {
        headers: { Cookie: studentCookieInitial },
      });
      assert.equal(userDash.status, 403);

      // 3. One-time Master Admin bootstrap + duplicate Master Admin prevention
      const promotedOwner = await bootstrapMasterAdmin({ email: ownerJson.user.email });
      assert.equal(promotedOwner.role, 'master_admin');

      await assert.rejects(
        async () => bootstrapMasterAdmin({ email: adminUserJson.user.email }),
        (err) => err.statusCode === 409
      );

      // Re-login as Master Admin to obtain fresh session + CSRF token
      const masterSessionLogin = await fetch(`http://localhost:${port}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: 'mock_dev_token_masterowner' }),
      });
      const masterCookie = masterSessionLogin.headers.get('set-cookie').split(';')[0];
      const masterJson = await masterSessionLogin.json();
      assert.equal(masterJson.user.role, 'master_admin');
      const csrf = masterJson.csrfToken;
      assert.ok(csrf && csrf.length >= 16);

      // 4. CSRF protection blocks cookie-authenticated Master Admin mutations without X-CSRF-Token
      const noCsrfPromote = await fetch(`http://localhost:${port}/api/master-admin/admins/promote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: masterCookie },
        body: JSON.stringify({ userId: adminUserJson.user.id, permissions: ['view_analytics'] }),
      });
      assert.equal(noCsrfPromote.status, 403);

      // 5. Promote Admin -> invalidates subadmin old session & blocks regular admin from Master Admin routes
      const promoteRes = await fetch(`http://localhost:${port}/api/master-admin/admins/promote`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: masterCookie,
          'X-CSRF-Token': csrf,
        },
        body: JSON.stringify({ userId: adminUserJson.user.id, permissions: ['view_analytics', 'manage_content'] }),
      });
      assert.equal(promoteRes.status, 200);

      const staleAdminCheck = await fetch(`http://localhost:${port}/api/progress`, {
        headers: { Cookie: adminCookieInitial },
      });
      assert.equal(staleAdminCheck.status, 401);

      const freshAdminLogin = await fetch(`http://localhost:${port}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: 'mock_dev_token_subadmin' }),
      });
      const freshAdminCookie = freshAdminLogin.headers.get('set-cookie').split(';')[0];
      const freshAdminJson = await freshAdminLogin.json();
      assert.equal(freshAdminJson.user.role, 'admin');

      const adminBlockedMaster = await fetch(`http://localhost:${port}/api/master-admin/users`, {
        headers: { Cookie: freshAdminCookie },
      });
      assert.equal(adminBlockedMaster.status, 403);

      // Primary Master Admin cannot be deactivated or demoted
      const selfDeactivate = await fetch(
        `http://localhost:${port}/api/master-admin/users/${masterJson.user.id}/status`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Cookie: masterCookie, 'X-CSRF-Token': csrf },
          body: JSON.stringify({ isActive: false }),
        }
      );
      assert.equal(selfDeactivate.status, 403);

      const revokePrimary = await fetch(`http://localhost:${port}/api/master-admin/admins/revoke`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: masterCookie, 'X-CSRF-Token': csrf },
        body: JSON.stringify({}),
      });
      // Route requires :userId param; test direct revoke on master ID:
      const revokeMasterId = await fetch(
        `http://localhost:${port}/api/master-admin/admins/${masterJson.user.id}/revoke`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: masterCookie, 'X-CSRF-Token': csrf },
        }
      );
      assert.equal(revokeMasterId.status, 403);
      assert.ok([403, 404].includes(revokePrimary.status));

      // Revoke regular admin -> back to user
      const revokeAdminRes = await fetch(
        `http://localhost:${port}/api/master-admin/admins/${adminUserJson.user.id}/revoke`,
        {
          method: 'POST',
          headers: { Cookie: masterCookie, 'X-CSRF-Token': csrf },
        }
      );
      assert.equal(revokeAdminRes.status, 200);
      assert.equal((await revokeAdminRes.json()).user.role, 'user');

      // 6. User deactivation blocks active session + login; reactivation restores login
      const deactRes = await fetch(
        `http://localhost:${port}/api/master-admin/users/${studentJson.user.id}/status`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Cookie: masterCookie, 'X-CSRF-Token': csrf },
          body: JSON.stringify({ isActive: false }),
        }
      );
      assert.equal(deactRes.status, 200);

      const studentAfterDeact = await fetch(`http://localhost:${port}/api/progress`, {
        headers: { Cookie: studentCookieInitial },
      });
      assert.equal(studentAfterDeact.status, 403);

      const blockedRelogin = await fetch(`http://localhost:${port}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: 'mock_dev_token_studentgov' }),
      });
      assert.equal(blockedRelogin.status, 403);

      const reactivateRes = await fetch(
        `http://localhost:${port}/api/master-admin/users/${studentJson.user.id}/status`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Cookie: masterCookie, 'X-CSRF-Token': csrf },
          body: JSON.stringify({ isActive: true }),
        }
      );
      assert.equal(reactivateRes.status, 200);

      const restoredLogin = await fetch(`http://localhost:${port}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: 'mock_dev_token_studentgov' }),
      });
      assert.equal(restoredLogin.status, 200);
      const restoredStudentCookie = restoredLogin.headers.get('set-cookie').split(';')[0];

      // 7. Content CMS CRUD, Publish, Soft Delete, Restore, Versioning & Student Safety
      const createMcqRes = await fetch(`http://localhost:${port}/api/master-admin/content/mcqs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: masterCookie, 'X-CSRF-Token': csrf },
        body: JSON.stringify({
          itemId: 'mcq_master_cms_1',
          subject: 'DSA',
          difficulty: 'easy',
          question: 'Master Admin created question?',
          options: ['Yes', 'No'],
          answer: 0,
        }),
      });
      assert.equal(createMcqRes.status, 201);

      const pubCheck = await fetch(`http://localhost:${port}/api/learning/published-content/mcqs`, {
        headers: { Cookie: restoredStudentCookie },
      });
      assert.equal(pubCheck.status, 200);
      const pubJson = await pubCheck.json();
      assert.equal(pubJson.items.some((m) => m.itemId === 'mcq_master_cms_1'), true);
      assert.equal(pubJson.items.some((m) => 'answer' in m), false);

      const delMcqRes = await fetch(
        `http://localhost:${port}/api/master-admin/content/mcqs/mcq_master_cms_1`,
        {
          method: 'DELETE',
          headers: { Cookie: masterCookie, 'X-CSRF-Token': csrf },
        }
      );
      assert.equal(delMcqRes.status, 200);

      const verRes = await fetch(
        `http://localhost:${port}/api/master-admin/content/mcqs/mcq_master_cms_1/versions`,
        { headers: { Cookie: masterCookie } }
      );
      assert.equal(verRes.status, 200);
      assert.ok((await verRes.json()).versions.length >= 2);

      // 8. Analytics, Monitoring, Audit Logs & Platform Settings
      const [dashOk, analyticsOk, monOk, auditOk, settingsPatch] = await Promise.all([
        fetch(`http://localhost:${port}/api/master-admin/dashboard`, { headers: { Cookie: masterCookie } }),
        fetch(`http://localhost:${port}/api/master-admin/analytics`, { headers: { Cookie: masterCookie } }),
        fetch(`http://localhost:${port}/api/master-admin/monitoring`, { headers: { Cookie: masterCookie } }),
        fetch(`http://localhost:${port}/api/master-admin/audit-logs`, { headers: { Cookie: masterCookie } }),
        fetch(`http://localhost:${port}/api/master-admin/settings`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Cookie: masterCookie, 'X-CSRF-Token': csrf },
          body: JSON.stringify({ allowNewRegistrations: false }),
        }),
      ]);
      assert.equal(dashOk.status, 200);
      assert.equal(analyticsOk.status, 200);
      assert.equal(monOk.status, 200);
      assert.equal(auditOk.status, 200);
      assert.equal(settingsPatch.status, 200);
      assert.ok((await auditOk.json()).logs.length >= 4);

      const blockedSignup = await fetch(`http://localhost:${port}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: 'mock_dev_token_brandnewuser99' }),
      });
      assert.equal(blockedSignup.status, 403);

      await fetch(`http://localhost:${port}/api/master-admin/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: masterCookie, 'X-CSRF-Token': csrf },
        body: JSON.stringify({ allowNewRegistrations: true }),
      });
      // Prevent unused import lint warning on dataService
      assert.ok(await dataService.findMasterAdmin());
    } finally {
      server.close();
    }
  });

  await t.test('20. Phase 7: Student Published-Content Runtime APIs, Leakage Protection, Grading & CMS Sync', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      // 1. Unauthenticated access rejected
      const unauthList = await fetch(`http://localhost:${port}/api/learning/published-content/mcqs`);
      assert.equal(unauthList.status, 401);

      const unauthItem = await fetch(`http://localhost:${port}/api/learning/published-content/materials/oop_encapsulation`);
      assert.equal(unauthItem.status, 401);

      // Sign in as established Master Admin (from Test 19) or bootstrap cleanly
      const masterUser = await dataService.findMasterAdmin();
      const masterToken = 'mock_dev_token_masterowner';
      if (!masterUser) {
        await fetch(`http://localhost:${port}/api/auth/google`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken: masterToken }),
        });
        await bootstrapMasterAdmin({ email: 'dev.masterowner@gmail.com' });
      }
      const adminLoginRes = await fetch(`http://localhost:${port}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: masterToken }),
      });
      assert.equal(adminLoginRes.status, 200);
      const adminCookie = adminLoginRes.headers.get('set-cookie').split(';')[0];
      const adminLoginJson = await adminLoginRes.json();
      const csrfToken = adminLoginJson.csrfToken;
      assert.ok(csrfToken && csrfToken.length >= 16);

        // Sign in a regular student
        const studentLoginRes = await fetch(`http://localhost:${port}/api/auth/google`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken: 'mock_dev_token_phase7student' }),
        });
        assert.equal(studentLoginRes.status, 200);
        const studentCookie = studentLoginRes.headers.get('set-cookie').split(';')[0];

        // 2. Pagination & canonical filtering across published-content endpoints
        const pagedMcqRes = await fetch(
          `http://localhost:${port}/api/learning/published-content/mcqs?page=1&limit=5&subject=oop`,
          { headers: { Cookie: studentCookie } }
        );
        assert.equal(pagedMcqRes.status, 200);
        const pagedMcqJson = await pagedMcqRes.json();
        assert.equal(pagedMcqJson.success, true);
        assert.equal(pagedMcqJson.page, 1);
        assert.equal(pagedMcqJson.limit, 5);
        assert.ok(pagedMcqJson.total >= 5);
        assert.equal(pagedMcqJson.items.length, 5);

        // Zero MCQ answer or explanation leakage before submission
        for (const item of pagedMcqJson.items) {
          assert.equal('answer' in item, false, 'Published MCQ list must not leak answer');
          assert.equal('explanation' in item, false, 'Published MCQ list must not leak pre-submission explanation');
        }

        // Verify coding endpoint strips hidden test cases
        const codingListRes = await fetch(
          `http://localhost:${port}/api/learning/published-content/coding?limit=12`,
          { headers: { Cookie: studentCookie } }
        );
        assert.equal(codingListRes.status, 200);
        const codingListJson = await codingListRes.json();
        assert.ok(codingListJson.items.length >= 12);
        for (const prob of codingListJson.items) {
          assert.equal('hiddenTestCases' in prob, false, 'Hidden tests must never leak to students');
          assert.equal('hiddenTests' in prob, false, 'Hidden tests must never leak to students');
          assert.ok(Number(prob.hiddenTestCount) >= 1);
        }

        // 3. Create published + draft CMS items and verify immediate student sync without rebuild
        const pubMcqId = 'mcq_phase7_live_pub';
        const draftMcqId = 'mcq_phase7_live_draft';

        const createPubMcq = await fetch(`http://localhost:${port}/api/master-admin/content/mcqs`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: adminCookie, 'X-CSRF-Token': csrfToken },
          body: JSON.stringify({
            itemId: pubMcqId,
            subject: 'DBMS',
            difficulty: 'medium',
            question: 'Which normal form eliminates transitive dependency?',
            options: ['1NF', '3NF', '2NF', 'UNF'],
            answer: 1,
            explanation: '3NF removes transitive functional dependencies of non-prime attributes.',
            status: 'published',
          }),
        });
        assert.equal(createPubMcq.status, 201);

        const createDraftMcq = await fetch(`http://localhost:${port}/api/master-admin/content/mcqs`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: adminCookie, 'X-CSRF-Token': csrfToken },
          body: JSON.stringify({
            itemId: draftMcqId,
            subject: 'DBMS',
            difficulty: 'hard',
            question: 'Hidden draft MCQ question?',
            options: ['A', 'B'],
            answer: 0,
            explanation: 'Draft explanation.',
            status: 'draft',
          }),
        });
        assert.equal(createDraftMcq.status, 201);

        // Student sees published CMS MCQ (without answer/explanation) and NEVER sees draft MCQ
        const dbmsMcqsRes = await fetch(
          `http://localhost:${port}/api/learning/published-content/mcqs?subject=dbms&limit=100`,
          { headers: { Cookie: studentCookie } }
        );
        const dbmsMcqsJson = await dbmsMcqsRes.json();
        const foundPub = dbmsMcqsJson.items.find((m) => m.itemId === pubMcqId);
        assert.ok(foundPub, 'Published CMS MCQ should appear immediately');
        assert.equal('answer' in foundPub, false);
        assert.equal('explanation' in foundPub, false);
        assert.equal(
          dbmsMcqsJson.items.some((m) => m.itemId === draftMcqId),
          false,
          'Draft MCQ must not appear in student published list'
        );

        const draftSingleRes = await fetch(
          `http://localhost:${port}/api/learning/published-content/mcqs/${draftMcqId}`,
          { headers: { Cookie: studentCookie } }
        );
        assert.equal(draftSingleRes.status, 404);

        // 4. Server grading in practice mode reveals explanation & correctOption strictly AFTER submission
        const practiceAttemptRes = await fetch(`http://localhost:${port}/api/quizzes/attempts`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
          body: JSON.stringify({
            quizId: `mcq_${pubMcqId}`,
            subject: 'DBMS',
            mode: 'practice',
            totalQuestions: 1,
            answers: [{ questionId: pubMcqId, selectedOption: 1 }],
          }),
        });
        assert.equal(practiceAttemptRes.status, 200);
        const practiceJson = await practiceAttemptRes.json();
        assert.equal(practiceJson.recordedAsPractice, true);
        assert.equal(practiceJson.grading.isCorrect, true);
        assert.equal(practiceJson.grading.correctOption, 1);
        assert.match(practiceJson.grading.explanation, /transitive functional dependencies/);

        // Assessment grading ignores spoofed correctAnswers & returns correctOption/explanation post-submit
        const assessSubId = `sub_p7_${Date.now()}`;
        const startSess = await fetch(`http://localhost:${port}/api/quizzes/sessions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
          body: JSON.stringify({
            submissionId: assessSubId,
            subject: 'DBMS',
            mode: 'assessment',
            questionIds: [pubMcqId],
          }),
        });
        assert.equal(startSess.status, 201);

        const submitAssess = await fetch(`http://localhost:${port}/api/quizzes/attempts`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
          body: JSON.stringify({
            submissionId: assessSubId,
            quizId: `assess_dbms_${assessSubId}`,
            subject: 'DBMS',
            mode: 'assessment',
            totalQuestions: 1,
            correctAnswers: 1, // spoofed attempt
            answers: [{ questionId: pubMcqId, selectedOption: 0, isCorrect: true }], // wrong option
          }),
        });
        assert.equal(submitAssess.status, 201);
        const assessJson = await submitAssess.json();
        assert.equal(assessJson.attempt.correctAnswers, 0);
        assert.equal(assessJson.attempt.scorePercentage, 0);
        assert.equal(assessJson.attempt.answers[0].correctOption, 1);
        assert.match(assessJson.attempt.answers[0].explanation, /transitive functional dependencies/);

        // 5. Unpublish (draft) & soft-delete immediately hide items from student APIs and quiz bank
        const unpubRes = await fetch(
          `http://localhost:${port}/api/master-admin/content/mcqs/${pubMcqId}/publish`,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', Cookie: adminCookie, 'X-CSRF-Token': csrfToken },
            body: JSON.stringify({ status: 'draft' }),
          }
        );
        assert.equal(unpubRes.status, 200);

        const hiddenAfterUnpub = await fetch(
          `http://localhost:${port}/api/learning/published-content/mcqs/${pubMcqId}`,
          { headers: { Cookie: studentCookie } }
        );
        assert.equal(hiddenAfterUnpub.status, 404);

        const blockedSessRes = await fetch(`http://localhost:${port}/api/quizzes/sessions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
          body: JSON.stringify({
            submissionId: `sub_p7_blocked_${Date.now()}`,
            subject: 'DBMS',
            mode: 'assessment',
            questionIds: [pubMcqId],
          }),
        });
        assert.equal(blockedSessRes.status, 400);

        // Republish & confirm immediate availability again
        const repubRes = await fetch(
          `http://localhost:${port}/api/master-admin/content/mcqs/${pubMcqId}/publish`,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', Cookie: adminCookie, 'X-CSRF-Token': csrfToken },
            body: JSON.stringify({ status: 'published' }),
          }
        );
        assert.equal(repubRes.status, 200);

        const visibleAfterRepub = await fetch(
          `http://localhost:${port}/api/learning/published-content/mcqs/${pubMcqId}`,
          { headers: { Cookie: studentCookie } }
        );
        assert.equal(visibleAfterRepub.status, 200);

        // Verify Flashcard & StudyMaterial single-item + soft-delete synchronization
        const matId = 'dbms_phase7_runtime_guide';
        const createMat = await fetch(`http://localhost:${port}/api/master-admin/content/materials`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: adminCookie, 'X-CSRF-Token': csrfToken },
          body: JSON.stringify({
            itemId: matId,
            title: 'Phase 7 Runtime Study Guide',
            subject: 'DBMS',
            subjectId: 'dbms',
            markdownBody: '# Runtime Guide\nLoaded straight from CMS.',
            status: 'published',
          }),
        });
        assert.equal(createMat.status, 201);

        const matFetch = await fetch(
          `http://localhost:${port}/api/learning/published-content/materials/${matId}`,
          { headers: { Cookie: studentCookie } }
        );
        assert.equal(matFetch.status, 200);
        const matJson = await matFetch.json();
        assert.equal(matJson.item.title, 'Phase 7 Runtime Study Guide');

        const softDelMat = await fetch(
          `http://localhost:${port}/api/master-admin/content/materials/${matId}`,
          {
            method: 'DELETE',
            headers: { Cookie: adminCookie, 'X-CSRF-Token': csrfToken },
          }
        );
        assert.equal(softDelMat.status, 200);

        const matGone = await fetch(
          `http://localhost:${port}/api/learning/published-content/materials/${matId}`,
          { headers: { Cookie: studentCookie } }
        );
        assert.equal(matGone.status, 404);
    } finally {
      server.close();
    }
  });
});
