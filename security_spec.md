# AETHER 2500 — Security Specification (Stage 1)

## 1. Data Invariants

1. **Identity & Ownership**: Every user profile (`/users/{userId}`), conversation (`/users/{userId}/conversations/{conversationId}`), message (`/users/{userId}/conversations/{conversationId}/messages/{messageId}`), and activity event (`/users/{userId}/activity/{activityId}`) is strictly private to the authenticated, email-verified user whose `request.auth.uid` equals both `{userId}` and the document's `uid` / `ownerId`.
2. **Master Gate Relational Integrity**: A `ChatMessage` cannot be created unless its parent `Conversation` document exists at `/users/{userId}/conversations/{conversationId}` and is owned by `request.auth.uid`, and `message.conversationId` equals `{conversationId}`.
3. **Immutability & Temporal Integrity**: `uid`, `ownerId`, `conversationId`, and `createdAt` are immutable once written. Every `create` requires `createdAt == request.time`, and every `update` requires `updatedAt == request.time` (or `consentUpdatedAt == request.time` when consent changes).
4. **Volumetric & Schema Strictness**: Every string field enforces `.size()` bounds matching `firebase-blueprint.json`, every array (`steps`, `recommendedActions`) enforces `.size()` and element-type validation, and every write enforces exact key allowlists (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update).

## 2. The "Dirty Dozen" Adversarial Payloads

| # | Attack Vector | Target Path | Malicious Payload / Condition | Expected Rule Outcome |
|---|---|---|---|---|
| 1 | Unauthenticated Read | `/users/u1` | `auth = null` | `PERMISSION_DENIED` |
| 2 | Cross-User PII Read | `/users/victimUid` | `auth.uid = "attackerUid"` | `PERMISSION_DENIED` |
| 3 | Unverified Email Write | `/users/u1` | `auth.token.email_verified = false` | `PERMISSION_DENIED` |
| 4 | Identity Spoofing | `/users/u1/conversations/c1` | `{ ownerId: "victimUid", ... }` | `PERMISSION_DENIED` |
| 5 | Shadow / Ghost Field Injection | `/users/u1` | `{ ..., isAdmin: true, role: "superuser" }` | `PERMISSION_DENIED` |
| 6 | Path ID Poisoning | `/users/u1/conversations/${'a'.repeat(200)}` | `conversationId.size() > 128` or invalid chars | `PERMISSION_DENIED` |
| 7 | Orphaned Child Message | `/users/u1/conversations/missing/messages/m1` | Parent conversation does not exist | `PERMISSION_DENIED` |
| 8 | Conversation ID Mismatch | `/users/u1/conversations/c1/messages/m1` | `{ conversationId: "c2", ... }` | `PERMISSION_DENIED` |
| 9 | Client Timestamp Forgery | `/users/u1/conversations/c1` | `{ createdAt: "2099-01-01T00:00:00Z" }` | `PERMISSION_DENIED` |
| 10 | Immutable Owner Mutation | `/users/u1/conversations/c1` (update) | `{ ownerId: "otherUser", updatedAt: request.time }` | `PERMISSION_DENIED` |
| 11 | Array Type / Size Poisoning | `/users/u1/conversations/c1/messages/m1` | `{ steps: [12345, true] }` or `steps.size() > 12` | `PERMISSION_DENIED` |
| 12 | Blanket List Query Scrape | `list /users/victimUid/conversations` | `auth.uid = "attackerUid"` | `PERMISSION_DENIED` |
