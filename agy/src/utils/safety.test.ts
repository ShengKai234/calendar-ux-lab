import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC_ROOT = path.resolve(__dirname, '..');

function walkFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else if (/\.(ts|tsx|css|html)$/.test(entry.name) && !entry.name.endsWith('.test.ts')) {
      results.push(full);
    }
  }
  return results;
}

describe('prototype safety and i18n invariants', () => {
  const allSrcFiles = walkFiles(SRC_ROOT);

  it('forbids dangerouslySetInnerHTML and innerHTML across src', () => {
    for (const file of allSrcFiles) {
      const content = fs.readFileSync(file, 'utf8');
      expect(content, file).not.toMatch(/dangerouslySetInnerHTML/);
      expect(content, file).not.toMatch(/\.innerHTML\b/);
    }
  });

  it('forbids runtime network calls and web storage across src', () => {
    for (const file of allSrcFiles) {
      const content = fs.readFileSync(file, 'utf8');
      expect(content, file).not.toMatch(/\bfetch\s*\(/);
      expect(content, file).not.toMatch(/\bXMLHttpRequest\b/);
      expect(content, file).not.toMatch(/\bnew\s+WebSocket\b/);
      expect(content, file).not.toMatch(/\blocalStorage\b/);
      expect(content, file).not.toMatch(/\bsessionStorage\b/);
      expect(content, file).not.toMatch(/fonts\.googleapis\.com/);
    }
  });

  it('keeps all CJK UI text inside src/i18n/zhTW.ts (none hard-coded in components or screens)', () => {
    const uiFiles = [
      ...walkFiles(path.join(SRC_ROOT, 'components')),
      ...walkFiles(path.join(SRC_ROOT, 'screens')),
    ];
    for (const file of uiFiles) {
      const content = fs.readFileSync(file, 'utf8');
      expect(content, `Hard-coded CJK text in ${path.relative(SRC_ROOT, file)}`).not.toMatch(
        /[\u4e00-\u9fff]/,
      );
    }
  });
});
