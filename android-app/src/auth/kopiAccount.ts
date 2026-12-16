// The Kopi account for the app: the unified Kopi login (login.kopitools.link, Cognito's managed login with
// the Kopi branding) with the app's own client (docs/protocolo-rele.md §8). The Capacitor WebView opens it
// inside the app (server.allowNavigation in capacitor.config.ts) and Cognito sends it back to the app's own
// origin (https://localhost/), where Amplify swaps the code for the tokens (PKCE). Sign-up, e-mail
// verification and password recovery happen on that page too. Public values: a client with no secret.

import { Amplify } from 'aws-amplify';
import { fetchAuthSession, signInWithRedirect, signOut } from 'aws-amplify/auth';
import 'aws-amplify/auth/enable-oauth-listener';
import { Hub } from 'aws-amplify/utils';

export const KOPI_COGNITO = {
  userPoolId: 'eu-south-2_Yunp5ZGUR',
  userPoolClientId: '6kgqvf70nuvmfc89obppl2t398', // kopi-chess-mobile-client
} as const;

export const KOPI_LOGIN_DOMAIN = 'login.kopitools.link';

/** What a sign-in attempt ended in, as the login screen shows it (success leaves the page). */
export type SignInResult = { kind: 'redirecting' } | { kind: 'failed'; reason: SignInFailure };

export type SignInFailure = 'network' | 'unknown';

/** The port the screens use; the Amplify one below, a fake in the tests. */
export interface KopiAccount {
  /** Opens the unified Kopi login; the app comes back signed in. */
  signIn(): Promise<SignInResult>;
  signOut(): Promise<void>;
  /** Resolves once a return from the Kopi login (if any) has been completed. */
  ready(): Promise<void>;
  /** The signed-in user's e-mail, or null when nobody is signed in. */
  currentEmail(): Promise<string | null>;
  /** A valid access token (refreshed if needed), for the relay; null when signed out. */
  accessToken(): Promise<string | null>;
}

/** The OAuth settings for an app served at `origin` (https://localhost on Android). */
export function oauthFor(origin: string) {
  return {
    domain: KOPI_LOGIN_DOMAIN,
    scopes: ['openid', 'email'],
    redirectSignIn: [`${origin}/`],
    redirectSignOut: [`${origin}/`],
    responseType: 'code' as const,
  };
}

/** Whether the page was opened by the Kopi login coming back with a code (or an error). */
export function isLoginReturn(search: string): boolean {
  const q = new URLSearchParams(search);
  return q.has('code') || q.has('error');
}

const FAILURES: Record<string, SignInFailure> = {
  NetworkError: 'network',
};

export function failureOf(error: unknown): SignInFailure {
  const name = (error as { name?: unknown } | null)?.name;
  return (typeof name === 'string' && FAILURES[name]) || 'unknown';
}

export function configureKopiAccount(): void {
  Amplify.configure({ Auth: { Cognito: { ...KOPI_COGNITO, loginWith: { oauth: oauthFor(window.location.origin) } } } });
}

export const amplifyKopiAccount: KopiAccount = {
  async signIn() {
    try {
      await signInWithRedirect({ options: { lang: navigator.language.toLowerCase().startsWith('es') ? 'es' : 'en' } });
      return { kind: 'redirecting' };
    } catch (error) {
      return { kind: 'failed', reason: failureOf(error) };
    }
  },

  async signOut() {
    // Also ends the session on the Kopi login page; it comes back to the app's origin.
    await signOut();
  },

  ready() {
    if (!isLoginReturn(window.location.search)) return Promise.resolve();
    return new Promise<void>((resolve) => {
      const done = () => {
        stop();
        clearTimeout(timer);
        history.replaceState(null, '', '/');
        resolve();
      };
      const stop = Hub.listen('auth', ({ payload }) => {
        if (payload.event === 'signInWithRedirect' || payload.event === 'signInWithRedirect_failure') done();
      });
      const timer = setTimeout(done, 20_000);
    });
  },

  async currentEmail() {
    const session = await fetchAuthSession().catch(() => null);
    const email = session?.tokens?.idToken?.payload?.['email'];
    return session?.tokens && typeof email === 'string' ? email : null;
  },

  async accessToken() {
    const session = await fetchAuthSession().catch(() => null);
    return session?.tokens?.accessToken?.toString() ?? null;
  },
};
