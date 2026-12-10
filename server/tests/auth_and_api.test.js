import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { verifyGoogleIdToken } from '../src/services/googleAuthService.js';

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
});
