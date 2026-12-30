import assert from 'node:assert/strict';
import test from 'node:test';
import { getSessionUserId } from '../dist/decorators/current-user-id.decorator.js';
import { getAuthorizedCompanyId } from '../dist/decorators/current-company-id.decorator.js';

test('session user id helper returns the authenticated user id', () => {
  assert.equal(getSessionUserId({ session: { userId: 'user-1' } }), 'user-1');
});

test('authorized company helper returns the guard-verified company id', () => {
  assert.equal(
    getAuthorizedCompanyId({
      companyAuthorization: { companyId: 'company-1', permissionKey: 'settings.company.view' },
    }),
    'company-1',
  );
});

test('authorized company helper rejects requests without a guard-verified company id', () => {
  assert.throws(
    () => getAuthorizedCompanyId({}),
    (error) => error.getStatus() === 403 && error.message === 'permission.denied',
  );
});

test('session user id helper rejects requests without an authenticated session', () => {
  assert.throws(
    () => getSessionUserId({ session: {} }),
    (error) => error.getStatus() === 401 && error.message === 'auth.sessionExpired',
  );
});
