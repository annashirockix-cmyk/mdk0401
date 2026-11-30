# Messenger expansion: group chats and channels

## Scope and compatibility

The existing `Messages` sheet and `getMessageContacts/getMessages/sendMessage` API remain the legacy one-to-one academic messenger. Do not reinterpret old rows or silently migrate them. Group conversations are a separate feature and must be introduced additively.

The first release covers private group chats and read-only-to-members channels. It does not yet include attachments, voice messages, public discovery, or cross-course social groups.

## Storage model

Create three new sheets with header-based access (never rely on fixed column positions):

### ChatConversations

`ConversationId, Type, Title, Description, CourseId, CreatedBy, CreatedAt, UpdatedAt, LastMessageAt, LastMessagePreview, Status, JoinPolicy`

- `Type`: `group` or `channel` (DM remains in legacy Messages until a separately tested migration).
- `CourseId`: optional scope. If set, every member must independently have access to that course at the time of each operation.
- `Status`: `active` or `archived`.
- `JoinPolicy`: initially `invite_only`; do not expose open joins in the first release.
- Preview is plain text, length-limited, and never contains attachment URLs or private data.

### ChatMembers

`ConversationId, MemberEmail, Role, AddedBy, AddedAt, LastReadAt, MutedAt, Status`

- Unique logical key: normalized `ConversationId + MemberEmail`.
- Roles: `owner`, `admin`, `member`.
- Status: `active`, `left`, `removed`.
- A removed/left member must immediately lose access to history and future messages.
- The owner cannot be removed by ordinary members; ownership transfer must be explicit.

### ChatMessages

`MessageId, ConversationId, SenderEmail, Body, CreatedAt, EditedAt, DeletedAt, ReplyToMessageId, ClientNonce`

- Store plain text only in this phase; render escaped text in the browser.
- `ClientNonce` is an idempotency key scoped to sender and conversation.
- Soft deletion retains an audit marker but never returns deleted body text to ordinary members.
- Replies must point to a message in the same conversation and visible to the sender.

## Server-side authorization invariants

1. Every endpoint calls `auth_(data)`; never trust a client-supplied sender email or role.
2. Every read, send, edit, delete, member-management, and read-receipt operation verifies active membership on the server.
3. For course-scoped conversations, verify `hasCourseAccess_(user, courseId)` for the caller on every operation. Adding a member also verifies the target account and its course access.
4. Only owner/admin can add or remove members, edit group metadata, or archive. Members can leave. Channels allow posting only to owner/admin in this first release; all active members may read.
5. The final owner cannot leave until ownership is transferred or the conversation is archived.
6. Never return the member email list or message body to non-members. Do not include private message text in notifications; notifications contain a generic title and conversation ID only.
7. Do not allow arbitrary role escalation by accepting a `role` from the client. The server assigns roles according to the caller's authority.
8. Validate IDs, body length, message type, and all referenced rows. Escape output in the UI; do not store/render HTML.
9. Use ScriptLock around multi-sheet mutations. Keep lock scopes short and re-check membership inside the lock before writing.
10. No group-chat content enters the offline cache or public endpoints.

## API contract (planned)

- `createChatConversation`: authenticated teacher/admin or an authorized group creator; creates group/channel and owner membership atomically.
- `getChatConversations`: active conversations for the caller only; returns small metadata and unread counts.
- `getChatMessages`: requires active membership; cursor-based page of at most 50 messages, newest-first cursor with stable timestamp + ID ordering; returns in chronological order within page.
- `sendChatMessage`: active member; channel posting restriction; body 1..4000 chars; idempotency nonce.
- `editChatMessage` / `deleteChatMessage`: sender only (admins may moderate via a separately audited moderation endpoint).
- `addChatMember` / `removeChatMember` / `leaveChatConversation`: server-enforced owner/admin rules.
- `markChatRead`: active member; updates only their own read cursor.
- `updateChatConversation`: owner/admin only; bounded title/description.
- `archiveChatConversation`: owner/admin only; disables writes but preserves authorized history.

All endpoints return a consistent `{success, ...}` envelope. Errors must not reveal whether an unrelated user's email or conversation ID exists.

## Performance and reliability

- Avoid `getDataRange()` over full message bodies for every user request. Read only the columns needed to find a page, then fetch message rows for the selected conversation and bounded page.
- Add a maximum page size (50), request limits, and bounded title/body lengths.
- Maintain `LastMessageAt` and preview in the same locked write as the message insert.
- Use stable cursor pagination; never use offset pagination over a growing chat.
- Add unit-style VM tests for authorization, role changes, pagination, idempotency, deleted messages, and course access. Keep browser tests for keyboard navigation, empty/error states, and mobile layout.
- Do not claim real-time delivery until polling/push behavior and multi-user browser tests exist.

## Rollout sequence

1. Add sheets and server-side API with tests; no UI yet.
2. Add group/channel list and creation UI, then message thread UI.
3. Add member management, read cursors, and notification badges.
4. Add attachments only after private storage, MIME/size checks, signed/authorized retrieval, and removal lifecycle are implemented.
5. Migrate one-to-one conversations only after explicit compatibility tests and a reversible migration plan.

## Acceptance checks

- A non-member cannot list, read, send, edit, delete, or mark read in a conversation, even with a guessed ID.
- A removed member loses access immediately.
- Course access revocation blocks further access to a course-scoped chat.
- A student cannot create a channel or post to a channel unless the server policy explicitly grants it.
- Replayed send requests with the same nonce do not create duplicate messages.
- A user cannot edit/delete another member's message.
- Pagination has no duplicates or gaps when new messages arrive.
- Existing one-to-one messaging and notifications continue unchanged.
