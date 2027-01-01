import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { goalJsonSchema } from './schema.js';

/** The example under "Goal format" in docs/requirements.md. */
function exampleGoal(): Record<string, unknown> {
  const doc = readFileSync(new URL('../../../docs/requirements.md', import.meta.url), 'utf8');
  const block = /### Goal format\s+```json\n([\s\S]*?)\n```/.exec(doc)?.[1];
  if (!block) throw new Error('example goal not found');
  return JSON.parse(block) as Record<string, unknown>;
}

const committed = JSON.parse(
  readFileSync(new URL('../goal.schema.json', import.meta.url), 'utf8'),
) as object;
const validator = z.fromJSONSchema(committed as Parameters<typeof z.fromJSONSchema>[0]);

describe('goal.schema.json (TEC-04)', () => {
  it('is up to date with the Zod shape', () => {
    expect(committed).toEqual(goalJsonSchema);
  });

  it('accepts the example goal from the requirements', () => {
    expect(validator.safeParse(exampleGoal()).success).toBe(true);
  });

  it('rejects a goal with no questions', () => {
    const goal = exampleGoal();
    delete goal.questions;
    expect(validator.safeParse(goal).success).toBe(false);
  });
});
