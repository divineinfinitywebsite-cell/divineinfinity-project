import { PrismaClient } from '@prisma/client';
import { HoroscopesService } from '../src/modules/horoscopes/horoscopes.service';

const prisma = new PrismaClient();

async function runHoroscopeDatabaseTests() {
  console.log('====================================================');
  console.log('🧪 RUNNING HOROSCOPES POSTGRESQL DATABASE TEST SUITE');
  console.log('====================================================\n');

  const testKey = 'test_aries_daily_2026-11-28';
  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string, details?: any) {
    if (condition) {
      console.log(`  ✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${testName}`);
      if (details) console.error('     Details:', details);
      failed++;
    }
  }

  try {
    // ----------------------------------------------------
    // TEST 1: Database Connection & Table Verification
    // ----------------------------------------------------
    console.log('--- TEST 1: Prisma Connection & Table Check ---');
    const startConn = Date.now();
    const countBefore = await prisma.horoscope.count();
    const connDuration = Date.now() - startConn;
    assert(typeof countBefore === 'number', `Connected to PostgreSQL table "Horoscope" in ${connDuration}ms (current count: ${countBefore})`);

    // Clean up any leftover test record
    await prisma.horoscope.deleteMany({
      where: { forecastKey: testKey },
    });

    // ----------------------------------------------------
    // TEST 2: CREATE / UPSERT Initial Forecast
    // ----------------------------------------------------
    console.log('\n--- TEST 2: Create / Upsert Initial Forecast Record ---');
    const initialData = {
      forecastKey: testKey,
      signId: 'aries',
      period: 'daily',
      targetDate: '2026-11-28',
      status: 'Draft',
      overview: 'A fiery day of action, bold enterprise, and renewed vitality.',
      career: 'High-focus productivity before early afternoon brings major breakthroughs.',
      love: 'Warm, candid communication clarifies mutual intentions.',
      finance: 'Prudent budgeting maintains solid stability for future ventures.',
      luckyNumber: '9',
      luckyColor: 'Coral Red',
      luckyDirection: 'East',
      luckyTime: '09:00 am – 10:30 am',
    };

    const created = await HoroscopesService.upsertHoroscope(initialData);
    assert(Boolean(created && created.id), 'Record created with unique UUID', { id: created?.id });
    assert(created.forecastKey === testKey, 'forecastKey persisted correctly', created.forecastKey);
    assert(created.status === 'Draft', 'status persisted as "Draft"', created.status);
    assert(created.luckyNumber === '9', 'luckyNumber is "9"', created.luckyNumber);
    assert(created.luckyTime === '09:00 am – 10:30 am', 'luckyTime is "09:00 am – 10:30 am"', created.luckyTime);
    assert(created.luckyColor === 'Coral Red', 'luckyColor is "Coral Red"', created.luckyColor);
    assert(created.luckyDirection === 'East', 'luckyDirection is "East"', created.luckyDirection);

    // ----------------------------------------------------
    // TEST 3: READ Back from Database
    // ----------------------------------------------------
    console.log('\n--- TEST 3: Read Back from PostgreSQL ---');
    const fetched = await prisma.horoscope.findUnique({
      where: { forecastKey: testKey },
    });

    assert(Boolean(fetched), 'Fetched record by unique forecastKey from DB');
    assert(fetched?.overview === initialData.overview, 'Overview text matches 100%');
    assert(fetched?.career === initialData.career, 'Career text matches 100%');
    assert(fetched?.love === initialData.love, 'Love text matches 100%');
    assert(fetched?.finance === initialData.finance, 'Finance text matches 100%');

    // ----------------------------------------------------
    // TEST 4: UPDATE Forecast (Edit text, change times, Mark Live)
    // ----------------------------------------------------
    console.log('\n--- TEST 4: Update Existing Forecast (Mark Live & Change Times) ---');
    const updatedData = {
      forecastKey: testKey,
      signId: 'aries',
      period: 'daily',
      targetDate: '2026-11-28',
      status: 'Live', // Updated from Draft -> Live
      overview: 'Updated overview: Aries shines brightly today with tremendous momentum.',
      career: 'Career momentum accelerates with stellar strategic presentations.',
      love: 'Romantic ties deepen through spontaneous heartfelt gestures.',
      finance: 'Financial clarity allows for calculated bold investments.',
      luckyNumber: '1', // Updated from 9 -> 1
      luckyColor: 'Gold', // Updated
      luckyDirection: 'North-East', // Updated
      luckyTime: '11:30 am – 01:00 pm', // Updated time window
    };

    const updated = await HoroscopesService.upsertHoroscope(updatedData);
    assert(updated.id === created.id, 'Record updated in-place with identical UUID', { id: updated.id });
    assert(updated.status === 'Live', 'Status successfully updated to "Live"', updated.status);
    assert(updated.luckyNumber === '1', 'Lucky number updated to "1"', updated.luckyNumber);
    assert(updated.luckyTime === '11:30 am – 01:00 pm', 'Lucky time updated to "11:30 am – 01:00 pm"', updated.luckyTime);
    assert(updated.luckyColor === 'Gold', 'Lucky color updated to "Gold"', updated.luckyColor);
    assert(updated.luckyDirection === 'North-East', 'Lucky direction updated to "North-East"', updated.luckyDirection);
    assert(updated.overview === updatedData.overview, 'Updated overview text confirmed in DB');

    // ----------------------------------------------------
    // TEST 5: FILTERED QUERY (listHoroscopes by period & targetDate)
    // ----------------------------------------------------
    console.log('\n--- TEST 5: Query Filter by Horizon Period & Target Date ---');
    const list = await HoroscopesService.listHoroscopes({
      period: 'daily',
      targetDate: '2026-11-28',
    });

    const foundInList = list.find((item) => item.forecastKey === testKey);
    assert(Boolean(foundInList), 'Filter query successfully retrieved the updated test horoscope');
    assert(foundInList?.status === 'Live', 'Filtered item reflects live status', foundInList?.status);

    // ----------------------------------------------------
    // TEST 6: AUTOMATIC SCHEDULED -> LIVE PROMOTION AT 12:00 AM IST
    // ----------------------------------------------------
    console.log('\n--- TEST 6: Automatic Scheduled -> Live Promotion as soon as Day Changes (12:00 AM IST) ---');

    const istDate = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
    console.log(`  ℹ️ Current Indian Standard Time (IST) Date: ${istDate}`);

    const keyDuePast = 'test_sched_due_past';
    const keyDueToday = 'test_sched_due_today';
    const keyFuture = 'test_sched_future';
    const keyDraftPast = 'test_draft_past';
    const keyQueryTime = 'test_query_time_sched';

    // Clean up any stale test records first
    await prisma.horoscope.deleteMany({
      where: {
        forecastKey: { in: [keyDuePast, keyDueToday, keyFuture, keyDraftPast, keyQueryTime] },
      },
    });

    // 6a: Seed test records
    await HoroscopesService.upsertHoroscope({
      forecastKey: keyDuePast,
      signId: 'taurus',
      period: 'daily',
      targetDate: '2026-11-20',
      status: 'Scheduled',
      overview: 'Due scheduled post from past date',
      career: 'Career',
      love: 'Love',
      finance: 'Finance',
      luckyNumber: '2',
      luckyColor: 'Emerald',
      luckyDirection: 'North',
      luckyTime: '10:00 am – 11:00 am',
    });

    await HoroscopesService.upsertHoroscope({
      forecastKey: keyDueToday,
      signId: 'gemini',
      period: 'daily',
      targetDate: istDate, // TODAY in IST (12:00 AM IST arrived!)
      status: 'Scheduled',
      overview: 'Due scheduled post for current day',
      career: 'Career',
      love: 'Love',
      finance: 'Finance',
      luckyNumber: '5',
      luckyColor: 'Yellow',
      luckyDirection: 'West',
      luckyTime: '02:00 pm – 03:00 pm',
    });

    await HoroscopesService.upsertHoroscope({
      forecastKey: keyFuture,
      signId: 'cancer',
      period: 'daily',
      targetDate: '2099-01-01', // Far future date
      status: 'Scheduled',
      overview: 'Future scheduled post',
      career: 'Career',
      love: 'Love',
      finance: 'Finance',
      luckyNumber: '7',
      luckyColor: 'Silver',
      luckyDirection: 'South',
      luckyTime: '04:00 pm – 05:00 pm',
    });

    await HoroscopesService.upsertHoroscope({
      forecastKey: keyDraftPast,
      signId: 'leo',
      period: 'daily',
      targetDate: '2026-11-20',
      status: 'Draft', // Draft post with past targetDate
      overview: 'Draft post that must NOT be auto-promoted',
      career: 'Career',
      love: 'Love',
      finance: 'Finance',
      luckyNumber: '1',
      luckyColor: 'Gold',
      luckyDirection: 'East',
      luckyTime: '09:00 am – 10:00 am',
    });

    // 6b: Trigger promoteDueScheduledHoroscopes()
    const promotedCount = await HoroscopesService.promoteDueScheduledHoroscopes();
    assert(promotedCount >= 2, `promoteDueScheduledHoroscopes() promoted at least 2 due records (count: ${promotedCount})`);

    // Verify keyDuePast is now Live
    const recPast = await prisma.horoscope.findUnique({ where: { forecastKey: keyDuePast } });
    assert(recPast?.status === 'Live', 'Past scheduled post was transitioned to "Live"', recPast?.status);

    // Verify keyDueToday is now Live
    const recToday = await prisma.horoscope.findUnique({ where: { forecastKey: keyDueToday } });
    assert(recToday?.status === 'Live', 'Today scheduled post transitioned to "Live" as soon as day arrived', recToday?.status);

    // Verify keyFuture remains Scheduled
    const recFuture = await prisma.horoscope.findUnique({ where: { forecastKey: keyFuture } });
    assert(recFuture?.status === 'Scheduled', 'Future scheduled post remains strictly "Scheduled"', recFuture?.status);

    // Verify keyDraftPast remains Draft
    const recDraft = await prisma.horoscope.findUnique({ where: { forecastKey: keyDraftPast } });
    assert(recDraft?.status === 'Draft', 'Draft post was NOT promoted (remains "Draft")', recDraft?.status);

    // 6c: Test Query-Time Instant Promotion
    await HoroscopesService.upsertHoroscope({
      forecastKey: keyQueryTime,
      signId: 'virgo',
      period: 'daily',
      targetDate: istDate,
      status: 'Scheduled',
      overview: 'Query-time auto promotion test',
      career: 'Career',
      love: 'Love',
      finance: 'Finance',
      luckyNumber: '6',
      luckyColor: 'Navy Blue',
      luckyDirection: 'North-West',
      luckyTime: '01:00 pm – 02:00 pm',
    });

    // Calling listHoroscopes() triggers query-time promotion before results return
    const queryResults = await HoroscopesService.listHoroscopes({ targetDate: istDate, signId: 'virgo' });
    const queryItem = queryResults.find((r) => r.forecastKey === keyQueryTime);
    assert(queryItem?.status === 'Live', 'Query-time listHoroscopes() immediately promoted scheduled record to "Live"', queryItem?.status);

    const recQueryInDb = await prisma.horoscope.findUnique({ where: { forecastKey: keyQueryTime } });
    assert(recQueryInDb?.status === 'Live', 'Database record confirmed updated to "Live" by query-time promotion');

    // ----------------------------------------------------
    // TEST 7: CLEANUP
    // ----------------------------------------------------
    console.log('\n--- TEST 7: Teardown & Clean Up All Test Records ---');
    const deleteResult = await prisma.horoscope.deleteMany({
      where: {
        forecastKey: {
          in: [testKey, keyDuePast, keyDueToday, keyFuture, keyDraftPast, keyQueryTime],
        },
      },
    });
    assert(deleteResult.count >= 1, `Cleaned up ${deleteResult.count} test record(s) from database`);

    // ----------------------------------------------------
    // SUMMARY
    // ----------------------------------------------------
    console.log('\n====================================================');
    console.log(`📊 TEST RESULTS: ${passed} PASSED | ${failed} FAILED`);
    console.log('====================================================\n');

    if (failed === 0) {
      console.log('🎉 ALL HOROSCOPE DATABASE OPERATIONS ARE WORKING PERFECTLY!\n');
    } else {
      console.error('⚠️ SOME TESTS ENCOUNTERED FAILURES.\n');
    }
  } catch (err: any) {
    console.error('💥 Fatal error during horoscope database tests:', err);
  } finally {
    await prisma.$disconnect();
  }
}

runHoroscopeDatabaseTests();
