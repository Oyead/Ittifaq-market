-- Historical reference only. Superseded by marketplace/migrations/.

BEGIN;

CREATE TABLE IF NOT EXISTS users (
    user_id BIGSERIAL PRIMARY KEY,
    user_email TEXT NOT NULL UNIQUE,
    user_name TEXT NOT NULL,
    user_dob DATE,
    password_hash TEXT NOT NULL,
    picture_url TEXT,
    phone TEXT UNIQUE,
    location TEXT,
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    rating_avg NUMERIC(3, 2) NOT NULL DEFAULT 0.00 CHECK (rating_avg >= 0 AND rating_avg <= 5),
    rating_count INTEGER NOT NULL DEFAULT 0 CHECK (rating_count >= 0)
);

CREATE TABLE IF NOT EXISTS categories (
    id BIGSERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    parent_id BIGINT REFERENCES categories (id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS listings (
    listing_id BIGSERIAL PRIMARY KEY,
    price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
    category_id BIGINT NOT NULL REFERENCES categories (id) ON DELETE RESTRICT,
    seller_id BIGINT NOT NULL REFERENCES users (user_id) ON DELETE RESTRICT,
    description TEXT,
    picture_url TEXT,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'sold', 'expired', 'draft', 'removed')),
    condition TEXT CHECK (condition IN ('new', 'used', 'refurbished')),
    location TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS orders (
    order_id BIGSERIAL PRIMARY KEY,
    listing_id BIGINT NOT NULL REFERENCES listings (listing_id) ON DELETE RESTRICT,
    price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
    seller_id BIGINT NOT NULL REFERENCES users (user_id) ON DELETE RESTRICT,
    buyer_id BIGINT NOT NULL REFERENCES users (user_id) ON DELETE RESTRICT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'fulfilled', 'completed', 'cancelled', 'refunded')),
    location TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    completed_at TIMESTAMPTZ,
    cancelled_at TIMESTAMPTZ,
    fulfillment_method TEXT CHECK (fulfillment_method IN ('pickup', 'delivery', 'shipping')),
    CONSTRAINT orders_distinct_parties CHECK (buyer_id <> seller_id),
    CONSTRAINT orders_exclusive_terminal_timestamps CHECK (completed_at IS NULL OR cancelled_at IS NULL)
);

CREATE TABLE IF NOT EXISTS payments (
    id BIGSERIAL PRIMARY KEY,
    order_id BIGINT NOT NULL REFERENCES orders (order_id) ON DELETE RESTRICT,
    type TEXT NOT NULL CHECK (type IN ('payment', 'refund')),
    method TEXT CHECK (method IN ('card', 'bank_transfer', 'cash', 'wallet')),
    price NUMERIC(12, 2) NOT NULL CHECK (price > 0),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'authorized', 'captured', 'failed', 'refunded')),
    provider TEXT,
    provider_ref TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_categories_parent_id ON categories (parent_id);
CREATE INDEX IF NOT EXISTS idx_listings_category_id ON listings (category_id);
CREATE INDEX IF NOT EXISTS idx_listings_seller_id ON listings (seller_id);
CREATE INDEX IF NOT EXISTS idx_listings_status_created_at ON listings (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_listings_expires_at ON listings (expires_at);
CREATE INDEX IF NOT EXISTS idx_orders_listing_id ON orders (listing_id);
CREATE INDEX IF NOT EXISTS idx_orders_seller_id ON orders (seller_id);
CREATE INDEX IF NOT EXISTS idx_orders_buyer_id ON orders (buyer_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders (status);
CREATE INDEX IF NOT EXISTS idx_payments_order_id ON payments (order_id);

COMMIT;
