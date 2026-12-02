import http from 'http';

interface TestResult {
  endpoint: string;
  method: string;
  status: number;
  success: boolean;
  message: string;
  sample?: any;
}

const results: TestResult[] = [];

function request(options: {
  path: string;
  method?: string;
  headers?: Record<string, string>;
  body?: any;
}): Promise<{ status: number; data: any }> {
  return new Promise((resolve, reject) => {
    const postData = options.body ? JSON.stringify(options.body) : null;
    const reqHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    };
    if (postData) {
      reqHeaders['Content-Length'] = Buffer.byteLength(postData).toString();
    }

    const req = http.request(
      {
        hostname: 'localhost',
        port: 5000,
        path: options.path,
        method: options.method || 'GET',
        headers: reqHeaders,
      },
      (res) => {
        let raw = '';
        res.on('data', (c) => (raw += c));
        res.on('end', () => {
          try {
            const parsed = JSON.parse(raw);
            resolve({ status: res.statusCode || 0, data: parsed });
          } catch {
            resolve({ status: res.statusCode || 0, data: raw });
          }
        });
      }
    );

    req.on('error', reject);
    if (postData) req.write(postData);
    req.end();
  });
}

async function runTests() {
  console.log('========================================================');
  console.log('🧪 TESTING DIVINE INFINITY LMS BACKEND FUNCTIONALITIES');
  console.log('========================================================\n');

  // 1. Health check
  try {
    const res = await request({ path: '/health' });
    results.push({
      endpoint: '/health',
      method: 'GET',
      status: res.status,
      success: res.status === 200 && res.data.status === 'ok',
      message: 'Health endpoint responsive',
      sample: res.data,
    });
  } catch (err: any) {
    results.push({
      endpoint: '/health',
      method: 'GET',
      status: 0,
      success: false,
      message: err.message,
    });
  }

  // 2. Auth Login (Admin)
  let adminToken = '';
  try {
    const res = await request({
      path: '/api/v1/auth/login',
      method: 'POST',
      body: { email: 'admin@divineinfinity.com', password: 'admin123' },
    });
    const ok = res.status === 200 && res.data.success && !!res.data.data?.tokens?.accessToken;
    if (ok) {
      adminToken = res.data.data.tokens.accessToken;
    }
    results.push({
      endpoint: '/api/v1/auth/login (Admin)',
      method: 'POST',
      status: res.status,
      success: ok,
      message: ok ? `Logged in as Admin (${res.data.data.user.fullName})` : 'Login failed',
      sample: ok ? { user: res.data.data.user, tokenPrefix: adminToken.slice(0, 15) + '...' } : res.data,
    });
  } catch (err: any) {
    results.push({
      endpoint: '/api/v1/auth/login (Admin)',
      method: 'POST',
      status: 0,
      success: false,
      message: err.message,
    });
  }

  // 3. Auth Login (Student)
  let studentToken = '';
  try {
    const res = await request({
      path: '/api/v1/auth/login',
      method: 'POST',
      body: { email: 'student@divineinfinity.com', password: 'student123' },
    });
    const ok = res.status === 200 && res.data.success && !!res.data.data?.tokens?.accessToken;
    if (ok) {
      studentToken = res.data.data.tokens.accessToken;
    }
    results.push({
      endpoint: '/api/v1/auth/login (Student)',
      method: 'POST',
      status: res.status,
      success: ok,
      message: ok ? `Logged in as Student (${res.data.data.user.fullName})` : 'Login failed',
      sample: ok ? { user: res.data.data.user, tokenPrefix: studentToken.slice(0, 15) + '...' } : res.data,
    });
  } catch (err: any) {
    results.push({
      endpoint: '/api/v1/auth/login (Student)',
      method: 'POST',
      status: 0,
      success: false,
      message: err.message,
    });
  }

  // 4. Students Endpoint (Protected: Admin only)
  try {
    const res = await request({
      path: '/api/v1/users/students',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const ok = res.status === 200 && res.data.success;
    results.push({
      endpoint: '/api/v1/users/students',
      method: 'GET',
      status: res.status,
      success: ok,
      message: ok ? `Returned ${res.data.data?.length || 0} student(s)` : 'Failed to retrieve students',
      sample: res.data.data,
    });
  } catch (err: any) {
    results.push({
      endpoint: '/api/v1/users/students',
      method: 'GET',
      status: 0,
      success: false,
      message: err.message,
    });
  }

  // 5. Courses Endpoint
  try {
    const res = await request({
      path: '/api/v1/courses',
    });
    const ok = res.status === 200 && res.data.success;
    results.push({
      endpoint: '/api/v1/courses',
      method: 'GET',
      status: res.status,
      success: ok,
      message: ok ? `Returned ${res.data.data?.length || 0} course(s)` : 'Failed to retrieve courses',
      sample: res.data.data,
    });
  } catch (err: any) {
    results.push({
      endpoint: '/api/v1/courses',
      method: 'GET',
      status: 0,
      success: false,
      message: err.message,
    });
  }

  // 6. Enrollments Endpoint (Protected: Student my-courses)
  try {
    const res = await request({
      path: '/api/v1/enrollments/my-courses',
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    const ok = res.status === 200 && res.data.success;
    results.push({
      endpoint: '/api/v1/enrollments/my-courses',
      method: 'GET',
      status: res.status,
      success: ok,
      message: ok ? `Returned ${res.data.data?.length || 0} enrollment(s)` : 'Failed to retrieve student enrollments',
      sample: res.data.data,
    });
  } catch (err: any) {
    results.push({
      endpoint: '/api/v1/enrollments/my-courses',
      method: 'GET',
      status: 0,
      success: false,
      message: err.message,
    });
  }

  // 6b. Enrollments Admin (Protected: Admin /all)
  try {
    const res = await request({
      path: '/api/v1/enrollments/all',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const ok = res.status === 200 && res.data.success;
    results.push({
      endpoint: '/api/v1/enrollments/all (Admin)',
      method: 'GET',
      status: res.status,
      success: ok,
      message: ok ? `Returned ${res.data.data?.length || 0} total enrollment(s)` : 'Failed to retrieve all enrollments',
      sample: res.data.data,
    });
  } catch (err: any) {
    results.push({
      endpoint: '/api/v1/enrollments/all',
      method: 'GET',
      status: 0,
      success: false,
      message: err.message,
    });
  }

  // 7. Live Classes Endpoint
  try {
    const res = await request({
      path: '/api/v1/live-classes',
    });
    const ok = res.status === 200 && (res.data.success || Array.isArray(res.data));
    results.push({
      endpoint: '/api/v1/live-classes',
      method: 'GET',
      status: res.status,
      success: ok,
      message: ok ? `Returned ${res.data.data?.length || (Array.isArray(res.data) ? res.data.length : 0)} live class(es)` : 'Failed to retrieve live classes',
    });
  } catch (err: any) {
    results.push({
      endpoint: '/api/v1/live-classes',
      method: 'GET',
      status: 0,
      success: false,
      message: err.message,
    });
  }

  // 8. CMS Blogs Endpoint
  try {
    const res = await request({
      path: '/api/v1/cms/blogs',
    });
    const ok = res.status === 200 && (res.data.success || Array.isArray(res.data));
    results.push({
      endpoint: '/api/v1/cms/blogs',
      method: 'GET',
      status: res.status,
      success: ok,
      message: ok ? `Returned ${res.data.data?.length || (Array.isArray(res.data) ? res.data.length : 0)} blog post(s)` : 'Failed to retrieve blogs',
    });
  } catch (err: any) {
    results.push({
      endpoint: '/api/v1/cms/blogs',
      method: 'GET',
      status: 0,
      success: false,
      message: err.message,
    });
  }

  // 9. Horoscopes Endpoint
  try {
    const res = await request({
      path: '/api/v1/horoscopes',
    });
    const ok = res.status === 200 && (res.data.success || Array.isArray(res.data));
    results.push({
      endpoint: '/api/v1/horoscopes',
      method: 'GET',
      status: res.status,
      success: ok,
      message: ok ? `Returned ${res.data.data?.length || (Array.isArray(res.data) ? res.data.length : 0)} horoscope(s)` : 'Failed to retrieve horoscopes',
    });
  } catch (err: any) {
    results.push({
      endpoint: '/api/v1/horoscopes',
      method: 'GET',
      status: 0,
      success: false,
      message: err.message,
    });
  }

  // Print Results Table
  console.log('RESULTS:');
  for (const r of results) {
    const icon = r.success ? '✅ PASS' : '❌ FAIL';
    console.log(`${icon} [${r.status}] ${r.method.padEnd(5)} ${r.endpoint.padEnd(45)}: ${r.message}`);
    if (r.sample && !r.success) {
      console.log('   Error Details:', r.sample);
    }
  }

  const allPassed = results.every((r) => r.success);
  console.log('\n========================================================');
  console.log(`TOTAL ENDPOINTS TESTED : ${results.length}`);
  console.log(`PASSED                 : ${results.filter((r) => r.success).length}`);
  console.log(`FAILED                 : ${results.filter((r) => !r.success).length}`);
  console.log(`OVERALL HEALTH         : ${allPassed ? 'ALL SYSTEMS OPERATIONAL ✅' : 'SOME ISSUES FOUND ⚠️'}`);
  console.log('========================================================');
}

runTests().catch(console.error);
