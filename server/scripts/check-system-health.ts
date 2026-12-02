import { PrismaClient } from '@prisma/client';
import http from 'http';

const prisma = new PrismaClient();

interface HealthReport {
  dbConnected: boolean;
  dbType: string;
  tableCounts: Record<string, number | string>;
  serverRunning: boolean;
  serverHealth: any;
  errors: string[];
}

function checkHttp(url: string): Promise<{ ok: boolean; data: any; statusCode?: number }> {
  return new Promise((resolve) => {
    const req = http.get(url, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        try {
          const json = JSON.parse(body);
          resolve({ ok: res.statusCode === 200, data: json, statusCode: res.statusCode });
        } catch {
          resolve({ ok: res.statusCode === 200, data: body, statusCode: res.statusCode });
        }
      });
    });
    req.on('error', (err) => {
      resolve({ ok: false, data: err.message });
    });
    req.setTimeout(4000, () => {
      req.destroy();
      resolve({ ok: false, data: 'Timeout' });
    });
  });
}

async function runCheck() {
  console.log('========================================================');
  console.log('🔍 DIVINE INFINITY LMS: SYSTEM & DB CONNECTIVITY AUDIT');
  console.log('========================================================\n');

  const report: HealthReport = {
    dbConnected: false,
    dbType: 'PostgreSQL (Supabase)',
    tableCounts: {},
    serverRunning: false,
    serverHealth: null,
    errors: [],
  };

  // 1. Database Connectivity via Prisma
  console.log('1. Checking Database Connectivity (Prisma -> PostgreSQL)...');
  try {
    const start = Date.now();
    await prisma.$connect();
    const duration = Date.now() - start;
    report.dbConnected = true;
    console.log(`   ✅ Connected to database in ${duration}ms\n`);

    // 2. Query Table Counts
    console.log('2. Inspecting Tables & Record Counts:');
    const tables: Array<{ name: string; fn: () => Promise<number> }> = [
      { name: 'User', fn: () => prisma.user.count() },
      { name: 'Course', fn: () => prisma.course.count() },
      { name: 'CourseModule', fn: () => prisma.courseModule.count() },
      { name: 'Lesson', fn: () => prisma.lesson.count() },
      { name: 'Enrollment', fn: () => prisma.enrollment.count() },
      { name: 'LessonProgress', fn: () => prisma.lessonProgress.count() },
      { name: 'Order', fn: () => prisma.order.count() },
      { name: 'Certificate', fn: () => prisma.certificate.count() },
      { name: 'Consultation', fn: () => prisma.consultation.count() },
      { name: 'ContactEnquiry', fn: () => prisma.contactEnquiry.count() },
      { name: 'BlogPost', fn: () => prisma.blogPost.count() },
      { name: 'Horoscope', fn: () => prisma.horoscope.count() },
    ];

    for (const t of tables) {
      try {
        const count = await t.fn();
        report.tableCounts[t.name] = count;
        console.log(`   - ${t.name.padEnd(16)}: ${count} records`);
      } catch (err: any) {
        report.tableCounts[t.name] = `Error: ${err.message}`;
        report.errors.push(`${t.name}: ${err.message}`);
        console.log(`   - ${t.name.padEnd(16)}: ❌ ${err.message}`);
      }
    }
  } catch (err: any) {
    report.dbConnected = false;
    report.errors.push(`Prisma connection error: ${err.message}`);
    console.error(`   ❌ Database connection failed:`, err.message);
  } finally {
    await prisma.$disconnect();
  }

  // 3. API Server Check (Port 5000)
  console.log('\n3. Checking LMS API Server (http://localhost:5000/health)...');
  const healthRes = await checkHttp('http://localhost:5000/health');
  if (healthRes.ok) {
    report.serverRunning = true;
    report.serverHealth = healthRes.data;
    console.log('   ✅ API Server is LIVE and responsive!');
    console.log('      Response:', JSON.stringify(healthRes.data, null, 2));
  } else {
    report.serverRunning = false;
    console.log(`   ⚠️ Server health check returned:`, healthRes.data);
  }

  // 4. Sample Users in Database
  if (report.dbConnected && typeof report.tableCounts['User'] === 'number' && (report.tableCounts['User'] as number) > 0) {
    console.log('\n4. Sample Users in PostgreSQL:');
    try {
      await prisma.$connect();
      const users = await prisma.user.findMany({
        take: 5,
        select: { id: true, email: true, fullName: true, role: true, isBlocked: true },
      });
      console.table(users);
    } catch (e: any) {
      console.error('Error reading sample users:', e.message);
    } finally {
      await prisma.$disconnect();
    }
  }

  console.log('\n========================================================');
  console.log('AUDIT SUMMARY:');
  console.log(`  Database Status : ${report.dbConnected ? 'CONNECTED' : 'FAILED'}`);
  console.log(`  API Server      : ${report.serverRunning ? 'ONLINE' : 'OFFLINE'}`);
  console.log(`  Total Errors    : ${report.errors.length}`);
  console.log('========================================================');
}

runCheck().catch(console.error);
