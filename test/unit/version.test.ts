import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { run } from '../../src/interfaces/cli/index.js';
import { VERSION } from '../../src/version.js';

const pkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')) as {
  version: string;
};

describe('version', () => {
  it('matches package.json', () => {
    expect(VERSION).toBe(pkg.version);
  });

  it('is what `dataparity --version` prints', async () => {
    const write = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
    try {
      expect(await run(['--version'])).toBe(0);
      expect(write).toHaveBeenCalledWith(`${pkg.version}\n`);
    } finally {
      write.mockRestore();
    }
  });
});
