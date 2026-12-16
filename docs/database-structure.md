# Database Structure (Current)

Source of truth: Django models in `backend/marketplace/models/` and migrations `0001`–`0014`.  
Note: `docs/legacy-schema.sql` is historical reference only (superseded by migrations).

## Overview

- DB: PostgreSQL (Django project `ittifaq`, app `marketplace`)
- Auth user model: `marketplace.User` (`users` table)
- Conventions: bigint PKs (`*_id`/`id`), `created_at`/`updated_at` timestamps where relevant, FK constraints enforced at DB level, enum-like fields enforced via `CHECK` constraints.

## Entity Relationships (high level)

- `users` 1—1 `seller_profiles`
- `users` 1—N `role_assignments` (granted_by also -> `users`)
- `categories` self-referential parent/child (`parent_id`)
- `users` (seller) 1—N `listings`; `categories` 1—N `listings`
- `listings` 1—N `listing_images` N—1 `stored_images` (listing image attachments)
- `listings` 1—N `orders`; `users` as buyer/seller on `orders`
- `orders` 1—N `payments`; `payments` may reference `refund_of` payment
- `orders` 1—1 `reviews` (one review per order); review also links listing/buyer/seller
- `users` N—N `listings` through `listing_favorites`
- `listings` 1—N `listing_inquiries` (legacy inquiry/messages)
- `listings` + buyer/seller -> `conversations` (unique per listing+buyer), 1—N `conversation_messages`, 1—N `conversation_reads`
- `users` block/report other users via `user_blocks` / `message_reports`
- `users` receive `notifications` (optional actor)
- Auth/support: `phone_otps`, `password_reset_tokens`, `refresh_token_families` -> `refresh_tokens`
- `audit_events` records actor/target actions

---

## Tables

### `users`
Custom auth user.

| Column | Type | Null | Default | Notes |
|---|---|---:|---|---|
| `user_id` | bigint PK | no | identity | |
| `password` | varchar(128) | no | | Django password hash |
| `last_login` | timestamptz | yes | | |
| `is_superuser` | bool | no | false | |
| `phone` | varchar(32) | no | | **unique**, normalized E.164 |
| `user_email` | varchar(254) | yes | | **unique** when present |
| `user_name` | text | no | | |
| `user_dob` | date | yes | | |
| `picture_url` | text | yes | | |
| `location` | text | yes | | |
| `is_verified` | bool | no | false | |
| `phone_verified_at` | timestamptz | yes | | |
| `email_verified_at` | timestamptz | yes | | |
| `is_active` | bool | no | true | |
| `is_staff` | bool | no | false | |
| `is_service_account` | bool | no | false | |
| `token_version` | int (positive) | no | 0 | |
| `created_at` | timestamptz | no | auto | |
| `rating_avg` | numeric(3,2) | no | 0 | |
| `rating_count` | int (positive) | no | 0 | |

Constraints/indexes:
- `users_rating_avg_range` CHECK (`rating_avg` 0..5)
- `users_rating_count_nonnegative` CHECK (`rating_count >= 0`)
- `idx_users_created_at` (`created_at`)

---

### `categories`
| Column | Type | Null | Default | Notes |
|---|---|---:|---|---|
| `id` | bigint PK | no | identity | |
| `name` | text | no | | |
| `parent_id` | bigint FK -> `categories.id` | yes | | SET NULL, self-parent |
| `risk_level` | varchar(16) | no | `low` | `low|standard|high|restricted` |
| `requires_preapproval` | bool | no | false | |

Constraints/indexes:
- `categories_name_parent_unique` UNIQUE (`name`, `parent_id`)
- `categories_name_root_unique` UNIQUE (`name`) WHERE `parent_id IS NULL` (enforces root-name uniqueness; Postgres treats NULLs as distinct in the composite constraint)
- `idx_categories_parent_id` (`parent_id`)

---

### `listings`
| Column | Type | Null | Default | Notes |
|---|---|---:|---|---|
| `listing_id` | bigint PK | no | identity | |
| `price` | numeric(12,2) | no | | >= 0 |
| `category_id` | bigint FK -> `categories.id` | no | | RESTRICT |
| `seller_id` | bigint FK -> `users.user_id` | no | | RESTRICT |
| `title` | text | no | `''` | |
| `slug` | varchar(160) | yes | | **unique** |
| `description` | text | yes | | |
| `note` | text | no | `''` | |
| `picture_url` | text | yes | | legacy/primary image URL |
| `images` | jsonb | no | `[]` | legacy image URL list |
| `glyph` | text | no | `collectible` | UI hint |
| `tone` | text | no | `clay` | UI hint |
| `badge` | text | no | `''` | |
| `condition_label` | text | no | `''` | display label |
| `views` | int (positive) | no | 0 | |
| `negotiable` | bool | no | false | |
| `delivery` | text | no | `''` | |
| `specs` | jsonb | no | `[]` | |
| `includes` | jsonb | no | `[]` | |
| `status` | text | no | `active` | `active|sold|expired|draft|removed` |
| `condition` | text | yes | | `new|used|refurbished` |
| `location` | text | yes | | |
| `created_at` | timestamptz | no | auto | |
| `updated_at` | timestamptz | no | auto | |
| `expires_at` | timestamptz | yes | | |
| `moderation_status` | varchar(20) | no | `pending_review` | `auto_approved|pending_review|held|rejected` |
| `risk_score` | smallint (positive) | no | 0 | |
| `hold_reason` | text | no | `''` | |
| `published_at` | timestamptz | yes | | |
| `moderated_by_id` | bigint FK -> `users.user_id` | yes | | SET NULL |
| `moderated_at` | timestamptz | yes | | |

Constraints/indexes:
- `listings_price_nonnegative` CHECK (`price >= 0`)
- `listings_status_valid`, `listings_condition_valid`
- `idx_listings_category_id` (`category_id`, `status`, `created_at` desc), `idx_listings_seller_id`, `idx_listings_status_created_at` (`status`, `created_at` desc)
- `idx_listings_expires_at` (`expires_at`) WHERE `status = 'active' AND expires_at IS NOT NULL`
- `idx_listings_moderation_date` (`moderation_status`, `created_at` desc) WHERE `moderation_status IN ('pending_review','held')`
- `idx_listings_title_trgm`, `idx_listings_description_trgm` GIN trigram indexes (require `pg_trgm`; ready for DB-backed search)

---

### `stored_images`
Uploaded image objects (storage-backed).

| Column | Type | Null | Default | Notes |
|---|---|---:|---|---|
| `image_id` | uuid PK | no | uuid4 | |
| `object_key` | text | no | | **unique** |
| `mime_type` | varchar(32) | no | | |
| `size_bytes` | bigint (positive) | yes | | nullable since 0013 |
| `width` | int (positive) | yes | | |
| `height` | int (positive) | yes | | |
| `status` | varchar(10) | no | `ready` | `pending|ready` |
| `uploader_id` | bigint FK -> `users.user_id` | yes | | SET NULL |
| `created_at` | timestamptz | no | auto | |

---

### `listing_images`
Join table linking listings to stored images (ordered).

| Column | Type | Null | Default | Notes |
|---|---|---:|---|---|
| `id` | bigint PK | no | identity | |
| `listing_id` | bigint FK -> `listings.listing_id` | no | | CASCADE |
| `image_id` | uuid FK -> `stored_images.image_id` | no | | PROTECT |
| `position` | smallint (positive) | no | 0 | ordering |

Constraints: `uniq_listing_image` UNIQUE (`listing_id`, `image_id`). Ordering: (`position`, `id`).

---

### `orders`
| Column | Type | Null | Default | Notes |
|---|---|---:|---|---|
| `order_id` | bigint PK | no | identity | |
| `listing_id` | bigint FK -> `listings.listing_id` | no | | RESTRICT |
| `price` | numeric(12,2) | no | | >= 0 |
| `seller_id` | bigint FK -> `users.user_id` | no | | RESTRICT |
| `buyer_id` | bigint FK -> `users.user_id` | no | | RESTRICT |
| `status` | text | no | `pending` | `pending|paid|fulfilled|completed|cancelled|refunded` |
| `location` | text | yes | | |
| `created_at` | timestamptz | no | auto | |
| `updated_at` | timestamptz | no | auto | |
| `completed_at` | timestamptz | yes | | |
| `cancelled_at` | timestamptz | yes | | |
| `fulfillment_method` | text | yes | | `pickup|delivery|shipping` |

Constraints/indexes:
- `orders_price_nonnegative`, `orders_status_valid`, `orders_fulfillment_valid`
- `orders_distinct_parties` CHECK (`buyer_id <> seller_id`)
- `orders_exclusive_terminal` CHECK (not both completed and cancelled)
- `idx_orders_listing_id`, `idx_orders_seller_id`, `idx_orders_buyer_id`, `idx_orders_status`

---

### `payments`
| Column | Type | Null | Default | Notes |
|---|---|---:|---|---|
| `id` | bigint PK | no | identity | |
| `order_id` | bigint FK -> `orders.order_id` | no | | RESTRICT |
| `type` | text | no | | `payment|refund` |
| `method` | text | yes | | `card|bank_transfer|cash|wallet` |
| `price` | numeric(12,2) | no | | > 0 |
| `status` | text | no | `pending` | `pending|authorized|captured|failed|refunded` |
| `provider` | text | yes | | |
| `provider_ref` | text | yes | | |
| `currency` | varchar(3) | no | `USD` | |
| `idempotency_key` | varchar(128) | yes | | **unique** |
| `refund_of_id` | bigint FK -> `payments.id` | yes | | SET NULL (self) |
| `created_at` | timestamptz | no | auto | |
| `updated_at` | timestamptz | no | auto | |

Constraints/indexes:
- `payments_price_positive`, `payments_type_valid`, `payments_method_valid`, `payments_status_valid`
- `idx_payments_order_id`, `idx_payments_provider_ref` (`provider`, `provider_ref`)

---

### `reviews`
One review per order.

| Column | Type | Null | Default | Notes |
|---|---|---:|---|---|
| `review_id` | bigint PK | no | identity | |
| `order_id` | bigint FK -> `orders.order_id` | no | | **unique** (1:1), RESTRICT |
| `listing_id` | bigint FK -> `listings.listing_id` | no | | RESTRICT |
| `seller_id` | bigint FK -> `users.user_id` | no | | RESTRICT |
| `buyer_id` | bigint FK -> `users.user_id` | no | | RESTRICT |
| `rating` | smallint (positive) | no | | 1..5 |
| `body` | text | no | | |
| `reply` | text | no | `''` | seller reply |
| `reply_at` | timestamptz | yes | | |
| `created_at` | timestamptz | no | auto | |
| `updated_at` | timestamptz | no | auto | |

Constraints/indexes:
- `reviews_rating_range` (1..5), `reviews_distinct_parties` (`buyer <> seller`)
- `idx_reviews_seller_id`, `idx_reviews_buyer_id`, `idx_reviews_listing_id`, `idx_reviews_created_at`

---

### `listing_favorites`
| Column | Type | Null | Default | Notes |
|---|---|---:|---|---|
| `favorite_id` | bigint PK | no | identity | |
| `listing_id` | bigint FK -> `listings.listing_id` | no | | CASCADE |
| `user_id` | bigint FK -> `users.user_id` | no | | CASCADE |
| `created_at` | timestamptz | no | auto | |

Constraints/indexes:
- `listing_favorites_unique` UNIQUE (`listing_id`, `user_id`)
- `idx_favorites_user_created` (`user_id`, `created_at` desc), `idx_favorites_listing`

---

### `listing_inquiries` (legacy inquiry channel)
| Column | Type | Null | Default | Notes |
|---|---|---:|---|---|
| `inquiry_id` | bigint PK | no | identity | |
| `listing_id` | bigint FK -> `listings.listing_id` | no | | CASCADE |
| `sender_id` | bigint FK -> `users.user_id` | yes | | SET NULL |
| `recipient_id` | bigint FK -> `users.user_id` | yes | | SET NULL |
| `message` | text | no | | |
| `read_at` | timestamptz | yes | | |
| `created_at` | timestamptz | no | auto | |

Indexes: `idx_inquiry_listing_created`, `idx_inquiry_recipient_created`, `idx_inquiry_recipient_read`.

---

### `conversations`
One conversation per listing + buyer.

| Column | Type | Null | Default | Notes |
|---|---|---:|---|---|
| `conversation_id` | bigint PK | no | identity | |
| `listing_id` | bigint FK -> `listings.listing_id` | no | | PROTECT |
| `buyer_id` | bigint FK -> `users.user_id` | no | | PROTECT |
| `seller_id` | bigint FK -> `users.user_id` | no | | PROTECT (denormalized) |
| `last_message_at` | timestamptz | yes | | |
| `created_at` | timestamptz | no | auto | |
| `updated_at` | timestamptz | no | auto | |

Constraints/indexes:
- `uniq_conversation_listing_buyer` UNIQUE (`listing_id`, `buyer_id`)
- `conversations_distinct_parties` CHECK (`buyer_id <> seller_id`)
- `idx_conv_buyer_last`, `idx_conv_seller_last`, `idx_conv_listing_created`

---

### `conversation_messages`
| Column | Type | Null | Default | Notes |
|---|---|---:|---|---|
| `message_id` | bigint PK | no | identity | |
| `conversation_id` | bigint FK -> `conversations.conversation_id` | no | | CASCADE |
| `sender_id` | bigint FK -> `users.user_id` | yes | | SET NULL; null for system |
| `type` | varchar(16) | no | `text` | `text|image|system` |
| `body` | text | no | `''` | required for text |
| `image_url` | text | no | `''` | required for image |
| `metadata` | jsonb | no | `{}` | |
| `client_msg_id` | uuid | yes | | client idempotency key |
| `created_at` | timestamptz | no | auto | |
| `deleted_at` | timestamptz | yes | | soft delete marker |

Constraints/indexes:
- `messages_type_valid`; `messages_text_has_body`; `messages_image_has_url`
- `messages_system_no_sender`; `messages_user_has_sender`
- `uniq_message_client_id` UNIQUE (`conversation_id`, `sender_id`, `client_msg_id`) where `client_msg_id` not null
- `idx_msg_conv_created` (`conversation_id`, `created_at` desc, `message_id` desc)

---

### `conversation_reads`
Per-user read pointer per conversation.

| Column | Type | Null | Default | Notes |
|---|---|---:|---|---|
| `id` | bigint PK | no | identity | |
| `conversation_id` | bigint FK -> `conversations.conversation_id` | no | | CASCADE |
| `user_id` | bigint FK -> `users.user_id` | no | | CASCADE |
| `last_read_message_id` | bigint FK -> `conversation_messages.message_id` | yes | | SET NULL |
| `last_read_at` | timestamptz | yes | | |

Constraints/indexes: `uniq_conversation_read_user` UNIQUE (`conversation_id`, `user_id`); `idx_conv_read_user`.

---

### `user_blocks`
| Column | Type | Null | Default | Notes |
|---|---|---:|---|---|
| `id` | bigint PK | no | identity | |
| `blocker_id` | bigint FK -> `users.user_id` | no | | CASCADE |
| `blocked_id` | bigint FK -> `users.user_id` | no | | CASCADE |
| `created_at` | timestamptz | no | auto | |

Constraints/indexes: `uniq_user_block` UNIQUE (`blocker_id`, `blocked_id`); `blocks_distinct_users` CHECK (not self); `idx_block_blocked` (`blocked_id`, `blocker_id`).

---

### `message_reports`
| Column | Type | Null | Default | Notes |
|---|---|---:|---|---|
| `report_id` | bigint PK | no | identity | |
| `reporter_id` | bigint FK -> `users.user_id` | yes | | SET NULL |
| `conversation_id` | bigint FK -> `conversations.conversation_id` | no | | PROTECT |
| `message_id` | bigint FK -> `conversation_messages.message_id` | yes | | SET NULL |
| `reason` | varchar(120) | no | | |
| `details` | text | no | `''` | |
| `status` | varchar(20) | no | `open` | `open|reviewed|dismissed` |
| `message_snapshot` | jsonb | no | `{}` | |
| `reviewed_by_id` | bigint FK -> `users.user_id` | yes | | SET NULL |
| `reviewed_at` | timestamptz | yes | | |
| `resolution_note` | text | no | `''` | |
| `created_at` | timestamptz | no | auto | |

Constraints/indexes: `reports_status_valid`; `idx_report_status_created` (`status`, `created_at` desc) WHERE `status = 'open'`, `idx_report_conv_created`, `idx_report_reporter_created`.

---

### `notifications`
| Column | Type | Null | Default | Notes |
|---|---|---:|---|---|
| `notification_id` | bigint PK | no | identity | |
| `recipient_id` | bigint FK -> `users.user_id` | no | | CASCADE |
| `actor_id` | bigint FK -> `users.user_id` | yes | | SET NULL |
| `kind` | varchar(20) | no | `system` | `message|order|review|listing|system` |
| `title` | varchar(200) | no | | |
| `body` | text | no | `''` | |
| `href` | varchar(500) | no | `''` | |
| `metadata` | jsonb | no | `{}` | |
| `read_at` | timestamptz | yes | | |
| `created_at` | timestamptz | no | auto | |

Indexes: `idx_notif_recipient_created` (`recipient_id`, `created_at` desc), `idx_notif_recipient_read` (`recipient_id`) WHERE `read_at IS NULL`.

---

### `phone_otps`
| Column | Type | Null | Default | Notes |
|---|---|---:|---|---|
| `id` | bigint PK | no | identity | |
| `phone` | varchar(32) | no | | indexed |
| `code_hash` | varchar(64) | no | | SHA-256 HMAC-style hash |
| `expires_at` | timestamptz | no | | |
| `attempts` | int (positive) | no | 0 | |
| `consumed_at` | timestamptz | yes | | |
| `created_at` | timestamptz | no | auto | |

Index: `idx_phone_otps_phone_created` (`phone`, `created_at` desc).

---

### `password_reset_tokens`
| Column | Type | Null | Default | Notes |
|---|---|---:|---|---|
| `token_id` | bigint PK | no | identity | |
| `user_id` | bigint FK -> `users.user_id` | no | | CASCADE |
| `token_hash` | varchar(64) | no | | **unique**, indexed |
| `expires_at` | timestamptz | no | | |
| `used_at` | timestamptz | yes | | |
| `revoked_at` | timestamptz | yes | | |
| `created_at` | timestamptz | no | auto | |

Index: `idx_pwreset_user_created` (`user_id`, `created_at`).

---

### `refresh_token_families`
| Column | Type | Null | Default | Notes |
|---|---|---:|---|---|
| `id` | uuid PK | no | uuid4 | |
| `user_id` | bigint FK -> `users.user_id` | no | | CASCADE |
| `created_at` | timestamptz | no | auto | |
| `absolute_expires_at` | timestamptz | no | | |
| `revoked_at` | timestamptz | yes | | |
| `revoked_reason` | varchar(32) | no | `''` | `rotated|logout|logout_all|reuse_detected|password_changed|suspended|admin` |

Indexes: `idx_rtf_user_revoked` (`user_id`, `revoked_at`), `idx_rtf_abs_expires`.

---

### `refresh_tokens`
| Column | Type | Null | Default | Notes |
|---|---|---:|---|---|
| `id` | uuid PK | no | uuid4 | |
| `family_id` | uuid FK -> `refresh_token_families.id` | no | | CASCADE |
| `user_id` | bigint FK -> `users.user_id` | no | | CASCADE |
| `token_hash` | varchar(64) | no | | **unique** |
| `expires_at` | timestamptz | no | | |
| `revoked_at` | timestamptz | yes | | |
| `revoked_reason` | varchar(32) | no | `''` | same enum as family |
| `replaced_by_id` | uuid FK -> `refresh_tokens.id` | yes | | SET NULL (rotation chain) |
| `user_agent` | text | no | `''` | |
| `ip_address` | inet | yes | | |
| `created_at` | timestamptz | no | auto | |

Indexes: `idx_rt_user_revoked`, `idx_rt_family_revoked`, `idx_refresh_tokens_expires`, `idx_rt_replaced_by` (`replaced_by_id`) WHERE `replaced_by_id IS NOT NULL`.

---

### `role_assignments`
| Column | Type | Null | Default | Notes |
|---|---|---:|---|---|
| `id` | bigint PK | no | identity | |
| `user_id` | bigint FK -> `users.user_id` | no | | CASCADE |
| `role` | varchar(32) | no | | `buyer|seller|moderator|support|finance|admin|superadmin|service|compliance|operations|analyst` |
| `granted_by_id` | bigint FK -> `users.user_id` | yes | | SET NULL |
| `granted_at` | timestamptz | no | auto | |
| `revoked_at` | timestamptz | yes | | |
| `expires_at` | timestamptz | yes | | |
| `reason` | text | no | `''` | |

Constraints/indexes:
- `role_assignments_active_unique` UNIQUE (`user_id`, `role`) WHERE `revoked_at IS NULL`
- `idx_role_assignments_role`

---

### `seller_profiles`
| Column | Type | Null | Default | Notes |
|---|---|---:|---|---|
| `id` | bigint PK | no | identity | |
| `user_id` | bigint FK -> `users.user_id` | no | | **unique** (1:1), CASCADE |
| `status` | varchar(16) | no | `none` | `none|pending|active|suspended|rejected` |
| `tier` | varchar(16) | no | `new` | `new|verified|established|trusted` |
| `seller_type` | varchar(16) | no | `individual` | `individual|business|dealer` |
| `id_verified` | bool | no | false | |
| `address_verified` | bool | no | false | |
| `payout_verified` | bool | no | false | |
| `manually_approved` | bool | no | false | |
| `business_name` | text | no | `''` | |
| `kyc_reference` | varchar(128) | no | `''` | |
| `payout_provider` | varchar(64) | no | `''` | |
| `payout_reference` | varchar(128) | no | `''` | |
| `active_listing_limit` | int (positive) | no | 3 | tier-derived (new=3, verified=10, established=50, trusted=200) |
| `dispute_count` | int (positive) | no | 0 | |
| `flag_count` | int (positive) | no | 0 | |
| `approved_at` | timestamptz | yes | | |
| `approved_by_id` | bigint FK -> `users.user_id` | yes | | SET NULL |
| `created_at` | timestamptz | no | auto | |
| `updated_at` | timestamptz | no | auto | |

Indexes: `idx_seller_profiles_status` (`status`) WHERE `status = 'pending'`, `idx_seller_profiles_tier`.

---

### `audit_events`
| Column | Type | Null | Default | Notes |
|---|---|---:|---|---|
| `id` | bigint PK | no | identity | |
| `actor_id` | bigint FK -> `users.user_id` | yes | | SET NULL |
| `action` | varchar(64) | no | | indexed |
| `target_type` | varchar(64) | no | `''` | |
| `target_id` | varchar(64) | no | `''` | |
| `metadata` | jsonb | no | `{}` | |
| `ip_address` | inet | yes | | |
| `created_at` | timestamptz | no | auto | |

Indexes: `idx_audit_events_actor_created` (`actor_id`, `created_at` desc), `idx_audit_action_created` (`action`, `created_at` desc), `idx_audit_target` (`target_type`, `target_id`), `idx_audit_created_brin` BRIN (`created_at`).

---

## Notes / Legacy

- `listings.images` (JSON list) and `listings.picture_url` coexist with the normalized `stored_images` + `listing_images` model (added in 0012/0013). New uploads use stored images; legacy fields remain for compatibility.
- `listing_inquiries` is the earlier inquiry model; `conversations`/`conversation_messages` form the newer chat system (0010 backfilled inquiries into conversations/messages).
- Index tuning (partial indexes, BRIN, trigram, root-category uniqueness) was added in migration `0014_partial_indexes`. The `pg_trgm` extension is installed for the trigram indexes.
- Listing search is currently filtered client-side in the frontend; the trigram indexes are ready for a future DB-backed `LIKE`/similarity search but are not used by the current API.
- Django also creates standard tables (`django_migrations`, `auth_*`, `django_content_type`, `django_session`, `django_admin_log`, etc.); they are framework-managed and not listed above.
