import { PrismaClient } from '@prisma/client';
import * as readline from 'readline';

const prisma = new PrismaClient();

const KNOWN_TABLES = [
  'BlogPost',
  'User',
  'Course',
  'CourseModule',
  'Lesson',
  'Enrollment',
  'LessonProgress',
  'Order',
  'Certificate',
  'Consultation',
  'ContactEnquiry',
];

function formatSql(sql: string): string {
  let clean = sql.replace(/;+$/, '').trim();
  // Automatically wrap unquoted table names in double quotes for PostgreSQL case sensitivity
  for (const table of KNOWN_TABLES) {
    // Only replace if not already quoted
    const regex = new RegExp(`(?<!")\\b${table}\\b(?!")`, 'gi');
    clean = clean.replace(regex, `"${table}"`);
  }
  return clean;
}

async function runQuery(sql: string) {
  try {
    const formatted = formatSql(sql);
    const start = Date.now();
    const result = await prisma.$queryRawUnsafe(formatted);
    const duration = Date.now() - start;

    if (Array.isArray(result)) {
      if (result.length === 0) {
        console.log('(0 rows returned)');
      } else {
        console.table(result);
        console.log(`(${result.length} row${result.length > 1 ? 's' : ''} returned in ${duration}ms)`);
      }
    } else {
      console.log('Result:', result);
      console.log(`(Completed in ${duration}ms)`);
    }
    console.log();
  } catch (err: any) {
    console.error('SQL Error:', err.message, '\n');
  }
}

async function main() {
  const inlineQuery = process.argv.slice(2).join(' ').trim();
  if (inlineQuery) {
    await runQuery(inlineQuery);
    await prisma.$disconnect();
    process.exit(0);
  }

  console.log('========================================================================');
  console.log('  Divine Infinity - Local Database SQL Console');
  console.log('  - Type any SQL query (e.g. SELECT id, title, status FROM BlogPost)');
  console.log('  - Type "tables" to see all available tables');
  console.log('  - Type "exit" or "quit" to leave');
  console.log('========================================================================\n');

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: 'SQL> ',
  });

  rl.prompt();

  rl.on('line', async (line) => {
    const trimmed = line.trim();
    if (!trimmed) {
      rl.prompt();
      return;
    }

    if (trimmed.toLowerCase() === 'exit' || trimmed.toLowerCase() === 'quit') {
      await prisma.$disconnect();
      process.exit(0);
    }

    if (trimmed.toLowerCase() === 'tables') {
      await runQuery(
        "SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY table_name"
      );
      rl.prompt();
      return;
    }

    await runQuery(trimmed);
    rl.prompt();
  });
}

main().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});
