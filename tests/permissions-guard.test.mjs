import assert from 'node:assert/strict';
import test from 'node:test';
import { APP_GUARD, Reflector } from '@nestjs/core';
import { PermissionGuard } from '../dist/guards/permission.guard.js';
import { AccessContextService } from '../dist/services/permissions/access-context.service.js';
import { PermissionController } from '../dist/controllers/permissions/permission.controller.js';
import { CompaniesController } from '../dist/controllers/companies/companies.controller.js';
import { CompaniesService } from '../dist/services/companies/companies.service.js';
import { PermissionsModule } from '../dist/modules/permissions/permissions.module.js';
import {
  REQUIRED_PERMISSION_METADATA,
  RequirePermission,
} from '../dist/decorators/require-permission.decorator.js';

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

test('the actual company owner bypasses role grants even when assigned another role', async () => {
  const fixture = createGuard({
    membership: { company: { ownerId: 'user-1' }, role: { id: 'role-member', key: 'MEMBER' } },
  });

  assert.equal(await fixture.guard.canActivate(fixture.context), true);
  assert.deepEqual(fixture.request.companyAuthorization, {
    companyId: 'company-1',
    permissionKey: requiredPermission,
  });
  assert.equal(fixture.permissionQuery, undefined);
});

test('a member assigned the Owner role needs the role permission grant', async () => {
  const fixture = createGuard({
    membership: { company: { ownerId: 'company-owner' }, role: { id: 'role-1', key: 'OWNER' } },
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
    membership: { company: { ownerId: 'company-owner' }, role: { id: 'role-2', key: 'MANAGER' } },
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
    membership: { company: { ownerId: 'user-1' }, role: { id: 'role-owner', key: 'OWNER' } },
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
  const viewHandler = CompaniesController.prototype.getActiveSettings;
  const reflector = new Reflector();
  const providers = Reflect.getMetadata('providers', PermissionsModule);

  assert.equal(reflector.get(REQUIRED_PERMISSION_METADATA, handler), requiredPermission);
  assert.equal(reflector.get(REQUIRED_PERMISSION_METADATA, viewHandler), 'settings.company.view');
  assert.ok(
    providers.some(
      (provider) => provider.provide === APP_GUARD && provider.useClass === PermissionGuard,
    ),
  );
});

test('role permission read and update routes require the role permission and stay company-scoped', async () => {
  const reflector = new Reflector();
  assert.equal(
    reflector.get(REQUIRED_PERMISSION_METADATA, PermissionController.prototype.rolePermissions),
    'settings.roles.view',
  );
  assert.equal(
    reflector.get(
      REQUIRED_PERMISSION_METADATA,
      PermissionController.prototype.updateRolePermissions,
    ),
    'settings.roles.view',
  );

  let membershipQuery;
  let roleQuery;
  let grantDeleteQuery;
  let grantCreateData;
  const tx = {
    companyMembership: {
      findUnique: async (query) => {
        membershipQuery = query;
        return { company: { ownerId: 'owner-1' } };
      },
    },
    companyRole: {
      findFirst: async (query) => {
        roleQuery = query;
        return { id: 'role-owner', key: 'OWNER' };
      },
    },
    permission: {
      findMany: async () => [{ id: 'permission-view', key: 'settings.invitations.view' }],
    },
    companyRolePermission: {
      deleteMany: async (query) => {
        grantDeleteQuery = query;
      },
      createMany: async ({ data }) => {
        grantCreateData = data;
      },
    },
  };
  const service = new AccessContextService({ $transaction: async (callback) => callback(tx) });

  const result = await service.updateRolePermissions('owner-1', 'company-1', 'OWNER', [
    'settings.invitations.view',
  ]);

  assert.deepEqual(membershipQuery.where, {
    companyId_userId: { companyId: 'company-1', userId: 'owner-1' },
  });
  assert.deepEqual(roleQuery.where, { companyId: 'company-1', key: 'OWNER' });
  assert.deepEqual(grantDeleteQuery.where, { companyId: 'company-1', roleId: 'role-owner' });
  assert.deepEqual(grantCreateData, [
    { companyId: 'company-1', roleId: 'role-owner', permissionId: 'permission-view' },
  ]);
  assert.deepEqual(result, { role: 'OWNER', permissionKeys: ['settings.invitations.view'] });
});

test('active-company member list declares its view permission and scopes selected fields to one company', async () => {
  const handler = CompaniesController.prototype.listActiveMembers;
  const reflector = new Reflector();
  assert.equal(reflector.get(REQUIRED_PERMISSION_METADATA, handler), 'settings.members.view');

  let query;
  const service = new CompaniesService({
    companyMembership: {
      findMany: async (value) => {
        query = value;
        return [
          {
            user: { id: 'user-1', name: 'Taylor Example', email: 'taylor@example.com' },
            role: { key: 'MEMBER' },
          },
        ];
      },
    },
  });
  const result = await service.listMembersForCompany('company-1');

  assert.deepEqual(query.where, { companyId: 'company-1' });
  assert.deepEqual(query.select, {
    user: { select: { id: true, name: true, email: true } },
    role: { select: { key: true } },
  });
  assert.deepEqual(result, {
    members: [
      { id: 'user-1', name: 'Taylor Example', email: 'taylor@example.com', role: 'MEMBER' },
    ],
  });
});

test('company settings read selects only profile fields for the authorized company', async () => {
  let query;
  const company = {
    id: 'company-1',
    name: 'Acme',
    businessEmail: 'contact@acme.test',
    website: 'https://acme.test',
    description: 'Example company',
  };
  const service = new CompaniesService({
    company: {
      findUnique: async (value) => {
        query = value;
        return company;
      },
    },
  });

  assert.deepEqual(await service.getSettingsForCompany('company-1'), { company });
  assert.deepEqual(query, {
    where: { id: 'company-1' },
    select: {
      id: true,
      name: true,
      businessEmail: true,
      website: true,
      description: true,
    },
  });
});

test('company invitation creation requires the create permission, hashes its token, and emails a seven-day link', async () => {
  const handler = CompaniesController.prototype.inviteToActiveCompany;
  const reflector = new Reflector();
  assert.equal(reflector.get(REQUIRED_PERMISSION_METADATA, handler), 'settings.invitations.create');

  let createdData;
  let emailArgs;
  let transactionOptions;
  const prisma = {
    $transaction: async (callback, options) => {
      transactionOptions = options;
      return callback({
        company: { findUnique: async () => ({ name: 'Acme' }) },
        companyMembership: { findFirst: async () => null },
        companyInvitation: {
          findFirst: async () => null,
          create: async ({ data }) => {
            createdData = data;
            return {
              id: 'invitation-1',
              email: data.email,
              expiresAt: data.expiresAt,
              role: { key: 'ADMIN', name: 'Admin' },
            };
          },
        },
        companyRole: { findFirst: async () => ({ id: 'role-admin' }) },
      });
    },
    user: { findUnique: async () => ({ language: 'en' }) },
    companyInvitation: { deleteMany: async () => ({ count: 0 }) },
  };
  const mail = { sendLink: async (...args) => (emailArgs = args) };
  const service = new CompaniesService(prisma, mail);
  const now = Date.now();
  const result = await service.inviteToCompany('owner-1', 'company-1', {
    email: '  ADMIN@example.com ',
    role: 'ADMIN',
  });

  assert.deepEqual(transactionOptions, { isolationLevel: 'Serializable' });
  assert.equal(createdData.email, 'admin@example.com');
  assert.equal(createdData.roleId, 'role-admin');
  assert.equal(createdData.invitedById, 'owner-1');
  assert.match(createdData.tokenHash, /^[a-f0-9]{64}$/);
  assert.ok(createdData.expiresAt.getTime() >= now + 7 * 24 * 60 * 60 * 1000 - 1000);
  assert.equal(emailArgs[0], 'admin@example.com');
  assert.equal(emailArgs[2], 'invite');
  assert.equal(emailArgs[3], 'en');
  assert.notEqual(emailArgs[1], createdData.tokenHash);
  assert.equal('token' in result.invitation, false);
});

test('company invitation resend and revoke endpoints require separate permissions', () => {
  const reflector = new Reflector();
  assert.equal(
    reflector.get(
      REQUIRED_PERMISSION_METADATA,
      CompaniesController.prototype.resendActiveInvitation,
    ),
    'settings.invitations.resend',
  );
  assert.equal(
    reflector.get(
      REQUIRED_PERMISSION_METADATA,
      CompaniesController.prototype.revokeActiveInvitation,
    ),
    'settings.invitations.revoke',
  );
});

test('resending a company invitation rotates its token and renews its expiry', async () => {
  const previousExpiry = new Date(Date.now() - 24 * 60 * 60 * 1000);
  let updateQuery;
  let sentEmail;
  const service = new CompaniesService(
    {
      companyInvitation: {
        findFirst: async () => ({
          id: 'invitation-1',
          email: 'member@example.com',
          tokenHash: 'previous-token-hash',
          expiresAt: previousExpiry,
        }),
        updateMany: async (query) => {
          updateQuery = query;
          return { count: 1 };
        },
      },
      user: { findUnique: async () => ({ language: 'en' }) },
    },
    { sendLink: async (...args) => (sentEmail = args) },
  );

  const result = await service.resendInvitation('company-1', 'invitation-1');

  assert.deepEqual(updateQuery.where, {
    id: 'invitation-1',
    companyId: 'company-1',
    tokenHash: 'previous-token-hash',
    acceptedAt: null,
    revokedAt: null,
  });
  assert.notEqual(updateQuery.data.tokenHash, 'previous-token-hash');
  assert.ok(updateQuery.data.expiresAt.getTime() > Date.now() + 6 * 24 * 60 * 60 * 1000);
  assert.equal(sentEmail[0], 'member@example.com');
  assert.equal(sentEmail[1].length, 64);
  assert.equal(sentEmail[2], 'invite');
  assert.equal(sentEmail[3], 'en');
  assert.equal(result.invitation.id, 'invitation-1');
});

test('revoking a company invitation is scoped to the active company', async () => {
  let updateQuery;
  const service = new CompaniesService(
    {
      companyInvitation: {
        updateMany: async (query) => {
          updateQuery = query;
          return { count: 1 };
        },
      },
    },
    {},
  );

  const result = await service.revokeInvitation('company-1', 'invitation-1');

  assert.deepEqual(updateQuery.where, {
    id: 'invitation-1',
    companyId: 'company-1',
    acceptedAt: null,
    revokedAt: null,
  });
  assert.ok(updateQuery.data.revokedAt instanceof Date);
  assert.deepEqual(result, { revoked: true });
});

test('active access context distinguishes company ownership from the Owner role', async () => {
  async function getAccessContext(
    roleKey,
    permissionAssignments = [],
    companyOwnerId = 'company-owner',
  ) {
    const company = { id: 'company-1', name: 'Acme', ownerId: companyOwnerId };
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

  const companyOwner = await getAccessContext('MEMBER', [], 'user-1');
  const ownerRoleMember = await getAccessContext('OWNER', [
    { permission: { key: 'settings.invitations.view' } },
  ]);
  const grantedAdmin = await getAccessContext('ADMIN', [
    { permission: { key: 'settings.company.update' } },
    { permission: { key: 'settings.members.view' } },
  ]);
  const defaultMember = await getAccessContext('MEMBER');

  assert.deepEqual(companyOwner.result.permissions, [
    'settings.company.update',
    'settings.roles.view',
  ]);
  assert.equal(companyOwner.result.isCompanyOwner, true);
  assert.equal(companyOwner.catalogLookupCount, 1);
  assert.deepEqual(ownerRoleMember.result.permissions, ['settings.invitations.view']);
  assert.equal(ownerRoleMember.result.isCompanyOwner, false);
  assert.deepEqual(grantedAdmin.result.permissions, [
    'settings.company.update',
    'settings.members.view',
  ]);
  assert.equal(grantedAdmin.catalogLookupCount, 0);
  assert.deepEqual(defaultMember.result.permissions, []);
  assert.equal(defaultMember.catalogLookupCount, 0);
  assert.deepEqual(Object.keys(grantedAdmin.result).sort(), [
    'isCompanyOwner',
    'permissions',
    'role',
  ]);
});
