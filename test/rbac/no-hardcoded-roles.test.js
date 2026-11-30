const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', '..');

function readRecursive(relDir) {
  const absDir = path.join(root, relDir);
  if (!fs.existsSync(absDir)) return [];
  let results = [];
  for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
    const childRel = `${relDir}/${entry.name}`;
    if (entry.isDirectory()) {
      results = results.concat(readRecursive(childRel));
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      results.push({ file: childRel, source: fs.readFileSync(path.join(root, childRel), 'utf8') });
    }
  }
  return results;
}

describe('Sin roles ni permisos hardcodeados', () => {
  const sources = [...readRecursive('routes'), ...readRecursive('controllers'), ...readRecursive('rbac')];

  test.each(sources.map((s) => [s.file, s.source]))('%s no compara nombres de rol', (_file, source) => {
    expect(source).not.toMatch(/role(\.name|Name)?\s*[!=]==?\s*['"`]/i);
    expect(source).not.toMatch(/['"`](admin|sales)['"`]\s*[!=]==?/);
    expect(source).not.toMatch(/\[\s*['"`](admin|sales)['"`][^\]]*\]\s*\.includes\(/);
  });

  test.each(readRecursive('controllers').map((s) => [s.file, s.source]))('%s no contiene lógica de autorización', (_file, source) => {
    expect(source).not.toMatch(/403|Forbidden|authorize|AccessControl|req\.rbac/);
  });

  test('todas las rutas API de recursos pasan por authenticate y authorize', () => {
    const resources = ['products', 'variants', 'inventory', 'customers', 'orders', 'users', 'roles', 'permissions'];
    for (const name of resources) {
      const source = fs.readFileSync(path.join(root, 'routes', 'api', `${name}.js`), 'utf8');
      expect(source).toMatch(/router\.use\(authenticate\)/);
      const handlers = source.match(/router\.(get|post|put|delete)\(/g) || [];
      const guarded = source.match(/router\.(get|post|put|delete)\([^;]*?authorize\(/gs) || [];
      expect(handlers.length).toBeGreaterThanOrEqual(5);
      expect(guarded).toHaveLength(handlers.length);
    }
  });
});
