import assert from 'node:assert/strict';
import test from 'node:test';
import { APP_GUARD, Reflector } from '@nestjs/core';
import { PermissionGuard } from '../dist/permissions/permission.guard.js';
import { AccessContextService } from '../dist/permissions/access-context.service.js';
import { CompaniesController } from '../dist/companies/companies.controller.js';
import { PermissionsModule } from '../dist/permissions/permissions.module.js';
import {
  REQUIRED_PERMISSION_METADATA,
  RequirePermission,
} from '../dist/permissions/require-permission.decorator.js';

const requiredPermission = 'settings.company.update';
const controller = class PermissionTestController {};
RequirePermission(requiredPermission)(controller);

function createGuard({ activeCompanyId = 'company-1', membership = null } = {}) {
  let membershipQuery;
  let permissionQuery;
  let userQuery;
  const request = { session: { userId: 'user-1', activeCompanyId: 'stale-session-company' } };
  const prisma = {
    user: {
      findUnique: async (query) => {
        userQuery = query;
        return { activeCompanyId };
      },
    },
    companyMembership: {
      findUnique: async (query) => {
        membershipQuery = query;
        return membership;
      },
    },
    companyRolePermission: {
      findFirst: async (query) => {
        permissionQuery = query;
        return query.where.roleId === 'role-1' ? { id: 'grant-1' } : null;
      },
    },
  };
  const context = {
    getHandler: () => () => undefined,
    getClass: () => controller,
    switchToHttp: () => ({ getRequest: () => request }),
  };
  const guard = new PermissionGuard(new Reflector(), prisma);
  return {
    guard,
    context,
    request,
    get membershipQuery() {
      return membershipQuery;
    },
    get userQuery() {
      return userQuery;
    },
    get permissionQuery() {
      return permissionQuery;
    },
  };
}

test('Owner access is retained without a role-permission row', async () => {
  const fixture = createGuard({
    membership: { role: { id: 'role-owner', key: 'OWNER' } },
  });

  assert.equal(await fixture.guard.canActivate(fixture.context), true);
  assert.deepEqual(fixture.request.companyAuthorization, {
    companyId: 'company-1',
    permissionKey: requiredPermission,
  });
  assert.equal(fixture.permissionQuery, undefined);
});

test('a non-Owner is allowed only when their company role has the permission grant', async () => {
  const fixture = createGuard({
    membership: { role: { id: 'role-1', key: 'ADMIN' } },
  });

  assert.equal(await fixture.guard.canActivate(fixture.context), true);
  assert.deepEqual(fixture.membershipQuery.where, {
    companyId_userId: { companyId: 'company-1', userId: 'user-1' },
  });
  assert.deepEqual(fixture.permissionQuery.where, {
    companyId: 'company-1',
    roleId: 'role-1',
    permission: { key: requiredPermission },
  });
  assert.deepEqual(fixture.request.companyAuthorization, {
    companyId: 'company-1',
    permissionKey: requiredPermission,
  });
});

test('a non-Owner without the permission is forbidden', async () => {
  const fixture = createGuard({
    membership: { role: { id: 'role-2', key: 'MANAGER' } },
  });

  await assert.rejects(fixture.guard.canActivate(fixture.context), (error) => {
    assert.equal(error.getStatus(), 403);
    assert.equal(error.getResponse().message, 'permission.denied');
    return true;
  });
});

test('a user without a database active company is denied before membership lookup', async () => {
  const fixture = createGuard({ activeCompanyId: null });

  await assert.rejects(fixture.guard.canActivate(fixture.context), (error) => {
    assert.equal(error.getStatus(), 404);
    assert.equal(error.getResponse().message, 'company.required');
    return true;
  });
  assert.deepEqual(fixture.userQuery.select, { activeCompanyId: true });
  assert.equal(fixture.membershipQuery, undefined);
});

test('the guard uses the database active company instead of a stale session value', async () => {
  const fixture = createGuard({
    membership: { role: { id: 'role-owner', key: 'OWNER' } },
  });

  assert.equal(await fixture.guard.canActivate(fixture.context), true);
  assert.deepEqual(fixture.membershipQuery.where, {
    companyId_userId: { companyId: 'company-1', userId: 'user-1' },
  });
});

test('a stale or non-member active-company selection cannot pass the guard', async () => {
  const fixture = createGuard();

  await assert.rejects(fixture.guard.canActivate(fixture.context), (error) => {
    assert.equal(error.getStatus(), 404);
    assert.equal(error.getResponse().message, 'company.notFound');
    return true;
  });
});

test('company settings update declares its permission and the guard is registered globally', () => {
  const handler = CompaniesController.prototype.updateActive;
  const reflector = new Reflector();
  const providers = Reflect.getMetadata('providers', PermissionsModule);

  assert.equal(reflector.get(REQUIRED_PERMISSION_METADATA, handler), requiredPermission);
  assert.ok(
    providers.some(
      (provider) => provider.provide === APP_GUARD && provider.useClass === PermissionGuard,
    ),
  );
});

test('active access context returns effective permissions for Owner and explicit grants for other roles', async () => {
  async function getAccessContext(roleKey, permissionAssignments = []) {
    const company = { id: 'company-1', name: 'Acme' };
    let catalogLookupCount = 0;
    const prisma = {
      user: { findUnique: async () => ({ activeCompanyId: company.id }) },
      companyMembership: {
        findUnique: async () => ({
          company,
          role: { key: roleKey, permissionAssignments },
        }),
      },
      permission: {
        findMany: async () => {
          catalogLookupCount += 1;
          return [{ key: 'settings.company.update' }, { key: 'settings.roles.view' }];
        },
      },
    };
    return {
      result: await new AccessContextService(prisma).activeForUser('user-1'),
      catalogLookupCount,
    };
  }

  const owner = await getAccessContext('OWNER');
  const grantedAdmin = await getAccessContext('ADMIN', [
    { permission: { key: 'settings.company.update' } },
    { permission: { key: 'settings.members.view' } },
  ]);
  const defaultMember = await getAccessContext('MEMBER');

  assert.deepEqual(owner.result.permissions, ['settings.company.update', 'settings.roles.view']);
  assert.equal(owner.catalogLookupCount, 1);
  assert.deepEqual(grantedAdmin.result.permissions, [
    'settings.company.update',
    'settings.members.view',
  ]);
  assert.equal(grantedAdmin.catalogLookupCount, 0);
  assert.deepEqual(defaultMember.result.permissions, []);
  assert.equal(defaultMember.catalogLookupCount, 0);
});
