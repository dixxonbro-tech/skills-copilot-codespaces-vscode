import { register } from 'node:module';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

if (!process.env.NODE_ENV) {
  process.env.NODE_ENV = 'test';
}

const hooksCode = `
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = ${JSON.stringify(process.cwd())};

function tryResolveTs(absBase) {
  const candidates = [absBase, absBase + '.ts', absBase + '.tsx', path.join(absBase, 'index.ts')];
  for (const c of candidates) {
    if (fs.existsSync(c) && fs.statSync(c).isFile()) {
      return pathToFileURL(c).href;
    }
  }
  return null;
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith('@/')) {
    const resolved = tryResolveTs(path.resolve(root, specifier.slice(2)));
    if (resolved) return { url: resolved, shortCircuit: true };
  }
  if (specifier === 'next/server' || specifier === 'next/cache') {
    const nextFile = path.resolve(root, 'node_modules', specifier + '.js');
    return { url: pathToFileURL(nextFile).href, shortCircuit: true };
  }
  if ((specifier.startsWith('./') || specifier.startsWith('../')) && context.parentURL?.startsWith('file:')) {
    const parentDir = path.dirname(fileURLToPath(context.parentURL));
    const resolved = tryResolveTs(path.resolve(parentDir, specifier));
    if (resolved) return { url: resolved, shortCircuit: true };
  }
  return nextResolve(specifier, context);
}
`;

register(`data:text/javascript;base64,${Buffer.from(hooksCode).toString('base64')}`, pathToFileURL(path.join(process.cwd(), 'package.json')));
