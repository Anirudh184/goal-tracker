// Settings for the page specs. They use their own database, which is recreated on every run.
const adminUrl = process.env.TEST_DATABASE_URL || 'postgres://127.0.0.1:5432/postgres';
const url = new URL(adminUrl);
url.pathname = '/goaltracker_test_e2e';

export const ADMIN_DATABASE_URL = adminUrl;
export const E2E_DATABASE_URL = url.toString();
export const E2E_SESSION_SECRET = 'page-spec-secret-not-used-anywhere-else';
export const BASE_URL = 'http://localhost:3100';
