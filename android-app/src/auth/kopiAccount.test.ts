import { describe, expect, it } from 'vitest';
import { failureOf, isLoginReturn, oauthFor } from './kopiAccount';

describe('oauthFor', () => {
  it('uses the unified Kopi login and comes back to the app itself', () => {
    expect(oauthFor('https://localhost')).toEqual({
      domain: 'login.kopitools.link',
      scopes: ['openid', 'email'],
      redirectSignIn: ['https://localhost/'],
      redirectSignOut: ['https://localhost/'],
      responseType: 'code',
    });
  });
});

describe('isLoginReturn', () => {
  it('spots the Kopi login coming back', () => {
    expect(isLoginReturn('?code=abc&state=x')).toBe(true);
    expect(isLoginReturn('?error=access_denied')).toBe(true);
  });

  it('is false for a normal start', () => {
    expect(isLoginReturn('')).toBe(false);
    expect(isLoginReturn('?lang=es')).toBe(false);
  });
});

describe('failureOf', () => {
  it('maps a network error', () => {
    expect(failureOf({ name: 'NetworkError' })).toBe('network');
  });

  it('is unknown for anything else', () => {
    expect(failureOf({ name: 'SomethingNew' })).toBe('unknown');
    expect(failureOf(new Error('boom'))).toBe('unknown');
    expect(failureOf(null)).toBe('unknown');
    expect(failureOf('text')).toBe('unknown');
  });
});
