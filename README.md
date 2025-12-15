# NextAuth v5 Bug Reproduction: Missing userId in createSession

This repository demonstrates a critical bug in NextAuth v5.0.0-beta.30 where `adapter.createSession()` is called **without the `userId` parameter** when using Email provider with database session strategy.

## Bug Summary

After email verification, NextAuth calls:
1. ✅ `adapter.updateUser()` with correct user ID
2. ❌ `adapter.createSession()` **WITHOUT userId parameter**
3. ❌ Session is created but cannot be linked to user
4. ❌ Authentication fails completely

## Environment

- **next-auth**: 5.0.0-beta.30
- **@auth/mongodb-adapter**: 3.11.1
- **next**: 16.0.8
- **react**: 19.2.1
- **Provider**: Email (passwordless magic links)
- **Session strategy**: database
- **Adapter**: MongoDB

## Prerequisites

- **Node.js 20+**
- **MongoDB Atlas account** (required - local MongoDB will not work)
- **SMTP server** for sending emails (or use console logging in development)

## Setup

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/nextauth-email-session-bug.git
cd nextauth-email-session-bug
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

```bash
cp .env.example .env.local
```

Edit `.env.local` and add your actual values:

```env
# REQUIRED: MongoDB Atlas connection string
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/nextauth_bug_test

# REQUIRED: Generate with: openssl rand -base64 32
NEXTAUTH_SECRET=your-generated-secret-here

# Email server (or use console logging in development - see auth.ts)
EMAIL_FROM=noreply@example.com
EMAIL_SERVER_HOST=smtp.example.com
EMAIL_SERVER_PORT=587
EMAIL_SERVER_USER=your-smtp-username
EMAIL_SERVER_PASSWORD=your-smtp-password
```

### 4. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Reproduction Steps

1. **Start the app**: `npm run dev`

2. **Open** http://localhost:3000

3. **Enter your email** and click "Sign in with Email"

4. **Check your terminal** for the magic link (development mode logs it to console)

5. **Click the magic link** in your terminal

6. **Observe the bug**:
   - ❌ You remain "Not signed in"
   - ❌ Authentication fails

## Expected Debug Output

When you follow the reproduction steps, you should see this in your terminal:

```
[DEBUG] updateUser called with: {
  "id": "675c1234abcd5678efgh9012",
  "emailVerified": "2024-12-13T10:30:00.000Z"
}

[DEBUG] createSession called with: {
  "sessionToken": "abc123def456...",
  "expires": "2025-01-12T10:30:00.000Z"
}
[BUG] Notice: userId is missing! true

[DEBUG] getSessionAndUser called with token: abc123def456...
[DEBUG] getSessionAndUser result: null
[BUG] Session not found - this is because userId was missing during createSession
```

**Notice:** The `userId` field is present in `updateUser` but **missing** in `createSession`!

## Verify in MongoDB

Check your MongoDB database:

```javascript
// In MongoDB Atlas or Compass:
use nextauth_bug_test

// Check the sessions collection
db.nextauth_sessions.find()

// You'll see a session with:
{
  "_id": ObjectId("..."),
  "sessionToken": "abc123def456...",
  "expires": ISODate("2025-01-12T10:30:00.000Z"),
  // ❌ userId field is MISSING!
}
```

This orphaned session cannot be linked to a user, so `getSessionAndUser()` returns null.

## The Bug

### Expected Flow
```
1. User clicks magic link
2. NextAuth verifies email
3. NextAuth calls updateUser(user) with user.id
4. NextAuth calls createSession({ userId, sessionToken, expires }) ✅
5. Session linked to user
6. User authenticated ✅
```

### Actual Flow (Bug)
```
1. User clicks magic link
2. NextAuth verifies email
3. NextAuth calls updateUser(user) with user.id ✅
4. NextAuth calls createSession({ sessionToken, expires }) ❌ userId missing!
5. Orphaned session created
6. Authentication fails ❌
```

## Workaround

See the main panamia.club repository's `auth.ts` for a working workaround that caches the userId from `updateUser` and injects it into `createSession`.

## Related Issues

- [#11916](https://github.com/nextauthjs/next-auth/issues/11916) - Type conflicts between next-auth and @auth/core
- [#11124](https://github.com/nextauthjs/next-auth/issues/11124) - User ID not generated in createUser

## Impact

- **Severity:** Critical (authentication completely broken)
- **Scope:** Email provider + Database sessions + Any database adapter
- **Frequency:** 100% reproducible

## Files to Review

- `auth.ts` - Shows the bug with debug logging
- `app/page.tsx` - Simple UI to test authentication
- `lib/mongodb.ts` - MongoDB connection

## Questions?

Open an issue in the [NextAuth repository](https://github.com/nextauthjs/next-auth/issues)
