const config = require('config');
const jwt = require('jsonwebtoken');
const { AccessControl } = require('accesscontrol');

const MOCK_GRANTS = [
  { role: 'admin_role', resource: 'products', action: 'create:any', attributes: '*' },
  { role: 'admin_role', resource: 'products', action: 'read:any', attributes: '*' },
  { role: 'admin_role', resource: 'products', action: 'update:any', attributes: '*' },
  { role: 'admin_role', resource: 'products', action: 'delete:any', attributes: '*' },
  { role: 'admin_role', resource: 'orders', action: 'read:any', attributes: '*' },
  { role: 'admin_role', resource: 'orders', action: 'update:any', attributes: '*' },
  { role: 'sales_role', resource: 'products', action: 'read:any', attributes: '*' },
  { role: 'sales_role', resource: 'orders', action: 'read:any', attributes: '*' },
  { role: 'sales_role', resource: 'orders', action: 'update:any', attributes: '*' },
  { role: 'customer_role', resource: 'orders', action: 'read:own', attributes: '*' },
];

const MOCK_USERS = {
  1: {
    id: 1,
    first_name: 'Admin',
    last_name: 'Demo',
    email: 'admin@stride.co',
    role_id: 1,
    active: true,
    password_hash: '$2b$10$secret_hash_must_never_leak',
    salt_key: '$2b$10$secret_salt_must_never_leak',
    toJSON() {
      return {
        id: this.id,
        first_name: this.first_name,
        last_name: this.last_name,
        email: this.email,
        role_id: this.role_id,
        active: this.active,
      };
    },
  },
  2: {
    id: 2,
    first_name: 'Ventas',
    last_name: 'Demo',
    email: 'sales@stride.co',
    role_id: 2,
    active: true,
    password_hash: '$2b$10$secret_hash_sales',
    salt_key: '$2b$10$secret_salt_sales',
    toJSON() {
      return {
        id: this.id,
        first_name: this.first_name,
        last_name: this.last_name,
        email: this.email,
        role_id: this.role_id,
        active: this.active,
      };
    },
  },
  3: {
    id: 3,
    first_name: 'Cliente',
    last_name: 'Demo',
    email: 'user@stride.co',
    role_id: 3,
    active: true,
    password_hash: '$2b$10$secret_hash_user',
    salt_key: '$2b$10$secret_salt_user',
    toJSON() {
      return {
        id: this.id,
        first_name: this.first_name,
        last_name: this.last_name,
        email: this.email,
        role_id: this.role_id,
        active: this.active,
      };
    },
  },
};

function buildMockAccessControl() {
  const ac = new AccessControl(MOCK_GRANTS);
  const roleNamesById = new Map([
    ['1', 'admin_role'],
    ['2', 'sales_role'],
    ['3', 'customer_role'],
  ]);
  return { ac, roleNamesById };
}

function createMockRbacModule() {
  return {
    getAccessControl: async () => buildMockAccessControl(),
    invalidateAccessControl: () => {},
    can: async (roleId, resource, action, possession) => {
      const { ac, roleNamesById } = buildMockAccessControl();
      const roleName = roleNamesById.get(String(roleId));
      if (!roleName || !ac.hasRole(roleName)) return false;
      const method = `${action}${possession === 'any' ? 'Any' : 'Own'}`;
      return ac.can(roleName)[method](resource).granted;
    },
  };
}

function cookieForUserId(userId) {
  const token = jwt.sign({ sub: String(userId) }, config.get('jwt.secret'), {
    expiresIn: config.get('jwt.expiresIn'),
    issuer: config.get('jwt.issuer'),
    audience: config.get('jwt.audience'),
    algorithm: config.get('jwt.algorithm'),
  });
  return `access_token=${token}`;
}

module.exports = {
  MOCK_USERS,
  buildMockAccessControl,
  createMockRbacModule,
  cookieForUserId,
};
