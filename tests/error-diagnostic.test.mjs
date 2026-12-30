import { test } from 'node:test';
import assert from 'node:assert/strict';
import { errorDiagnostic } from '../dist/common/filters/http-exception.filter.js';

test('Prisma diagnostics explain stale fields without including query values', () => {
  const error = new Error(
    'where email: private@example.com password: secret\nUnknown field `firstName` for select statement',
  );
  error.name = 'PrismaClientValidationError';
  const output = errorDiagnostic(error);
  assert.match(output.diagnostic, /firstName/);
  assert.ok(!JSON.stringify(output).includes('private@example.com'));
  assert.ok(!JSON.stringify(output).includes('secret'));
});

test('unexpected exception diagnostics retain frames but redact exception messages', () => {
  const error = new Error('password=private-value');
  error.stack =
    'Error: password=private-value\n    at handler (/app/src/services/auth/auth.service.ts:42:1)';
  const output = errorDiagnostic(error);
  assert.equal(output.type, 'Error');
  assert.equal(output.frames.length, 1);
  assert.ok(!JSON.stringify(output).includes('private-value'));
});

test('500 responses carry a request reference but never exception details', async () => {
  const { HttpExceptionFilter } = await import('../dist/common/filters/http-exception.filter.js');
  const filter = new HttpExceptionFilter();
  const entries = [];
  filter.logger = { error: (value) => entries.push(JSON.parse(value)) };
  const response = {
    locals: { requestId: 'test-request-reference' },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
    },
  };
  const host = {
    switchToHttp: () => ({
      getResponse: () => response,
      getRequest: () => ({ method: 'POST', route: { path: '/api/auth/login' } }),
    }),
  };
  filter.catch(new Error('private SQL/password detail'), host);
  assert.equal(response.statusCode, 500);
  assert.deepEqual(response.body, {
    statusCode: 500,
    message: 'errors.internal',
    requestId: 'test-request-reference',
  });
  assert.equal(entries[0].requestId, response.body.requestId);
  assert.ok(!JSON.stringify(entries).includes('private SQL/password detail'));
});
