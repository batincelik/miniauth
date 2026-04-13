import { describe, expect, it } from 'vitest';
import { validatePasswordPolicy, PASSWORD_MIN_LENGTH } from './password-policy.js';

describe('password policy', () => {
  it('rejects short passwords', () => {
    const r = validatePasswordPolicy('Short1!');
    expect(r.ok).toBe(false);
  });

  it('accepts strong passwords', () => {
    const r = validatePasswordPolicy(`Aa1!${'x'.repeat(PASSWORD_MIN_LENGTH)}`);
    expect(r.ok).toBe(true);
  });
});
