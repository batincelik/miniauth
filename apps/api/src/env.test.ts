import { describe, expect, it } from 'vitest';
import { z } from 'zod';

describe('env schema', () => {
  it('parses minimal env', () => {
    const schema = z.object({
      JWT_SECRET: z.string().min(32),
    });
    const out = schema.parse({ JWT_SECRET: 'x'.repeat(32) });
    expect(out.JWT_SECRET.length).toBe(32);
  });
});
