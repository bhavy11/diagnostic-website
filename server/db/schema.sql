-- users: everyone who can log in (patients, admins, blood collectors)
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,                 -- auto-numbered unique id: 1, 2, 3...
  name          VARCHAR(100) NOT NULL,              -- text up to 100 characters, required
  email         VARCHAR(255) UNIQUE NOT NULL,       -- required, and no two users can share one
  phone         VARCHAR(20),                        -- optional (no NOT NULL)
  password_hash TEXT NOT NULL,                      -- the scrambled password, never the real one
  role          VARCHAR(20) NOT NULL DEFAULT 'user' -- what this person is allowed to do
                CHECK (role IN ('user', 'admin', 'collector')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()  -- filled in automatically at signup
);

-- addresses: where the collector goes to take the sample
CREATE TABLE IF NOT EXISTS addresses (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, -- owner; removed if user is removed
  label      VARCHAR(50),                 -- e.g. 'Home', 'Office'
  line1      TEXT NOT NULL,
  city       VARCHAR(100) NOT NULL,
  pincode    VARCHAR(10) NOT NULL,
  lat        NUMERIC(9,6),                -- map pin (optional)
  lng        NUMERIC(9,6),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- tests: the catalog the admin manages (e.g. 'Complete Blood Count')
CREATE TABLE IF NOT EXISTS tests (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(150) UNIQUE NOT NULL,
  description TEXT,
  price       NUMERIC(10,2) NOT NULL CHECK (price >= 0),
  preparation TEXT,                       -- e.g. 'Fast for 8 hours'
  is_active   BOOLEAN NOT NULL DEFAULT TRUE  -- hide a test without deleting it
);

-- bookings: one home-collection appointment
CREATE TABLE IF NOT EXISTS bookings (
  id           SERIAL PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users(id),
  address_id   INTEGER NOT NULL REFERENCES addresses(id),
  collector_id INTEGER REFERENCES users(id),   -- empty until the admin assigns one
  slot_start   TIMESTAMPTZ NOT NULL,           -- the time the user wants the visit
  status       VARCHAR(30) NOT NULL DEFAULT 'PLACED'
               CHECK (status IN ('PLACED','COLLECTOR_ASSIGNED','ON_THE_WAY',
                                 'SAMPLE_COLLECTED','IN_LAB','REPORT_READY','CANCELLED')),
  total_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_bookings_user      ON bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_bookings_collector ON bookings(collector_id);

-- booking_items: which tests are in which booking (many-to-many link table)
CREATE TABLE IF NOT EXISTS booking_items (
  booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  test_id    INTEGER NOT NULL REFERENCES tests(id),
  price      NUMERIC(10,2) NOT NULL,       -- price paid at booking time (a snapshot)
  PRIMARY KEY (booking_id, test_id)        -- the same test can't be added twice to one booking
);

-- reports: result files uploaded by the admin for a booking
CREATE TABLE IF NOT EXISTS reports (
  id          SERIAL PRIMARY KEY,
  booking_id  INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  file_url    TEXT NOT NULL,               -- where the PDF is stored
  notes       TEXT,
  uploaded_by INTEGER REFERENCES users(id),
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Step 13: store the PDF itself inside Postgres (private: only our server can read it).
-- file_url stays for the day we move files to a private bucket (Supabase/S3).
ALTER TABLE reports ALTER COLUMN file_url DROP NOT NULL;
ALTER TABLE reports ADD COLUMN IF NOT EXISTS file_name    VARCHAR(100);
ALTER TABLE reports ADD COLUMN IF NOT EXISTS content_type VARCHAR(50);
ALTER TABLE reports ADD COLUMN IF NOT EXISTS file_size    INTEGER;
ALTER TABLE reports ADD COLUMN IF NOT EXISTS file_data    BYTEA;
CREATE INDEX IF NOT EXISTS idx_reports_booking ON reports(booking_id);

-- Step 19: optional category for each test (e.g. 'Diabetes', 'Heart'). Powers the store's filters.
ALTER TABLE tests ADD COLUMN IF NOT EXISTS category VARCHAR(60);
