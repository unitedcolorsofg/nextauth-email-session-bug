import { auth, signIn, signOut } from '@/auth';

export default async function Home() {
  const session = await auth();

  return (
    <div style={{ padding: '2rem', fontFamily: 'system-ui' }}>
      <h1>NextAuth v5 Email + Database Sessions Bug Reproduction</h1>

      {session ? (
        <div>
          <p>✅ Signed in as: {session.user?.email}</p>
          <p><strong>If you see this, the workaround is applied!</strong></p>
          <form
            action={async () => {
              'use server';
              await signOut();
            }}
          >
            <button type="submit">Sign out</button>
          </form>
        </div>
      ) : (
        <div>
          <p>❌ Not signed in</p>
          <form
            action={async (formData) => {
              'use server';
              await signIn('email', { email: formData.get('email') });
            }}
          >
            <input
              type="email"
              name="email"
              placeholder="email@example.com"
              required
              style={{ padding: '0.5rem', marginRight: '0.5rem' }}
            />
            <button type="submit">Sign in with Email</button>
          </form>
          <p style={{ marginTop: '1rem', fontSize: '0.9rem', color: '#666' }}>
            Check your terminal for the magic link (in development mode)
          </p>
        </div>
      )}

      <hr style={{ margin: '2rem 0' }} />

      <h2>Expected Behavior:</h2>
      <ol>
        <li>Enter email and click "Sign in with Email"</li>
        <li>Check terminal for magic link</li>
        <li>Click the link</li>
        <li>You should be signed in ✅</li>
      </ol>

      <h2>Actual Behavior (Bug):</h2>
      <ol>
        <li>Enter email and click "Sign in with Email"</li>
        <li>Check terminal for magic link</li>
        <li>Click the link</li>
        <li>❌ Authentication fails - "Not signed in" persists</li>
        <li>Check logs: createSession called WITHOUT userId parameter</li>
        <li>Check MongoDB: Session exists but has no userId field</li>
      </ol>

      <h2>Debug Output:</h2>
      <p>Check your terminal logs for:</p>
      <pre style={{ background: '#f5f5f5', padding: '1rem', overflow: 'auto' }}>
{`[DEBUG] updateUser called with: { id: "...", emailVerified: "..." }
[DEBUG] createSession called with: { sessionToken: "...", expires: "..." }
[BUG] Notice: userId is missing! true
[DEBUG] getSessionAndUser result: null
[BUG] Session not found - this is because userId was missing`}
      </pre>
    </div>
  );
}
