// Writes goal.schema.json from the built package. Run by the root `pnpm build`.
import { writeFileSync } from 'node:fs';
import { goalJsonSchema } from '../dist/index.js';

writeFileSync(
  new URL('../goal.schema.json', import.meta.url),
  `${JSON.stringify(goalJsonSchema, null, 2)}\n`,
);
