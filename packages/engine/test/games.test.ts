import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseLine, printLine } from '../src';

const dir = new URL('../../../games/', import.meta.url);

/** The record blocks of a played game: the ```text blocks after `## Record` */
function records(file: string): string[] {
  const md = readFileSync(new URL(file, dir), 'utf8');
  const at = md.indexOf('## Record');
  return at < 0 ? [] : [...md.slice(at).matchAll(/```text\n([\s\S]*?)```/g)].map((m) => m[1]);
}

describe('games', () => {
  const files = readdirSync(dir).filter((f) => /^game\d+\.md$/.test(f));

  it('has played games', () => expect(files.length).toBeGreaterThan(5));

  it.each(files)('%s: every line of the record reads back, every play has its number', (file) => {
    const bad: string[] = [];
    // the header comes before the first play, its lines need no number, see [[Notation]] Game 1
    let header = true;
    for (const block of records(file)) {
      for (const raw of block.split('\n')) {
        const text = raw.trimEnd();
        if (!text.trim()) continue;
        try {
          const line = parseLine(text);
          if (line.number) header = false;
          if (printLine(line) !== text) bad.push(`prints back as ${printLine(line)}: ${text}`);
          else if (!header && !line.indent && !line.number && !line.comment) bad.push(`no number: ${text}`);
        } catch (e) {
          bad.push(`${(e as Error).message}: ${text}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });
});
