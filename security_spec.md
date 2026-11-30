# Security Specification — KortMetrik Badminton Training Tracker

## 1. Data Invariants
1. A `UserProfile` document at `/users/{userId}` can only be read, created, or updated by the verified authenticated user whose `request.auth.uid == userId`.
2. A `TrainingSession` document at `/trainingSessions/{sessionId}` always belongs to `ownerId == request.auth.uid`. Neither `ownerId` nor `createdAt` can ever be mutated after creation.
3. A `RoutineSchedule` document at `/routines/{routineId}` always belongs to `ownerId == request.auth.uid`. Queries (`list`) must evaluate `resource.data.ownerId == request.auth.uid`.
4. A `CommunityPost` document at `/communityPosts/{postId}` must have `visibility == 'public'`, `authorId == request.auth.uid` on creation, and `kudosCount == 0` on creation.
5. `CommunityKudos` at `/communityPosts/{postId}/kudos/{kudosUserId}` enforces atomic synchronization via `existsAfter`/`getAfter` with `kudosCount` on the parent `CommunityPost` document.

## 2. Dirty Dozen Adversarial Payloads
1. **Unauthenticated Read/Write**: Any request with `request.auth == null` -> `PERMISSION_DENIED`.
2. **Unverified Email Write**: Authenticated user with `request.auth.token.email_verified == false` -> `PERMISSION_DENIED`.
3. **ID Poisoning**: Document ID > 128 chars or containing `/` / `$` / spaces -> `PERMISSION_DENIED`.
4. **Shadow Field Injection on Create**: Payload containing an extra key `isAdmin: true` or `verified: true` -> `PERMISSION_DENIED`.
5. **Owner Spoofing on TrainingSession**: Creating a session with `ownerId: "other_user_uid"` -> `PERMISSION_DENIED`.
6. **Immutable Field Tampering**: Updating a `TrainingSession` to change `ownerId` or `createdAt` -> `PERMISSION_DENIED`.
7. **Timestamp Forgery**: Creating a document with a backdated client timestamp `createdAt` != `request.time` -> `PERMISSION_DENIED`.
8. **Out-of-Bounds Metric**: Creating a `TrainingSession` with `durationMinutes: 9999` or `smashSpeedKmh: -10` -> `PERMISSION_DENIED`.
9. **Array Overflow**: Updating `UserProfile.unlockedBadgeIds` with > 20 items or non-string first element -> `PERMISSION_DENIED`.
10. **Blanket List Query Scraping**: Listing `/trainingSessions` without `ownerId == request.auth.uid` constraint -> `PERMISSION_DENIED`.
11. **Kudos Count Manipulation Without Subcollection**: Incrementing `kudosCount` on `/communityPosts/{postId}` by `+100` or without creating `/kudos/{uid}` in the same batch -> `PERMISSION_DENIED`.
12. **Author Post Hijacking**: Updating another player's `CommunityPost.caption` -> `PERMISSION_DENIED`.
