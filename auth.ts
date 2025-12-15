import NextAuth from 'next-auth';
import EmailProvider from 'next-auth/providers/email';
import { MongoDBAdapter } from '@auth/mongodb-adapter';
import clientPromise from './lib/mongodb';

const mongoAdapterOptions = {
  collections: {
    Accounts: 'nextauth_accounts',
    Sessions: 'nextauth_sessions',
    Users: 'nextauth_users',
    VerificationTokens: 'nextauth_verification_tokens',
  },
};

const baseAdapter = MongoDBAdapter(clientPromise, mongoAdapterOptions);

export const { handlers, signIn, signOut, auth } = NextAuth({
  adapter: {
    ...baseAdapter,
    // Add debug logging to demonstrate the bug
    updateUser: async (user) => {
      console.log('[DEBUG] updateUser called with:', JSON.stringify(user, null, 2));
      const result = await baseAdapter.updateUser!(user);
      console.log('[DEBUG] updateUser result:', JSON.stringify(result, null, 2));
      return result;
    },
    createSession: async (session) => {
      console.log('[DEBUG] createSession called with:', JSON.stringify(session, null, 2));
      console.log('[BUG] Notice: userId is missing!', session.userId === undefined);

      // This will create an orphaned session without userId
      const result = await baseAdapter.createSession!(session);
      console.log('[DEBUG] createSession result:', JSON.stringify(result, null, 2));
      return result;
    },
    getSessionAndUser: async (sessionToken) => {
      console.log('[DEBUG] getSessionAndUser called with token:', sessionToken);
      const result = await baseAdapter.getSessionAndUser!(sessionToken);
      console.log('[DEBUG] getSessionAndUser result:', JSON.stringify(result, null, 2));

      if (!result) {
        console.log('[BUG] Session not found - this is because userId was missing during createSession');
      }

      return result;
    },
  },
  providers: [
    EmailProvider({
      server: {
        host: process.env.EMAIL_SERVER_HOST,
        port: Number(process.env.EMAIL_SERVER_PORT),
        auth: {
          user: process.env.EMAIL_SERVER_USER,
          pass: process.env.EMAIL_SERVER_PASSWORD,
        },
      },
      from: process.env.EMAIL_FROM,
      // For development: log magic links to console
      async sendVerificationRequest({ identifier, url }) {
        console.log('\n===== MAGIC SIGN-IN LINK =====');
        console.log(`Email: ${identifier}`);
        console.log(`Link:  ${url}`);
        console.log('================================\n');
        return Promise.resolve();
      },
    }),
  ],
  session: {
    strategy: 'database',
  },
  secret: process.env.NEXTAUTH_SECRET,
  debug: true, // Enable debug mode to see all logs
});
