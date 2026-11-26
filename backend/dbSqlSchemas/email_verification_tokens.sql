/*creating email verification token table for verification of real*/

CREATE TABLE email_verification_tokens(
    email VARCHAR(60) PRIMARY KEY
        REFERENCES patients(email) ON DELETE CASCADE,
    otp_hash VARCHAR(500) NOT NULL,
    attempt_time TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    attempts INT NOT NULL DEFAULT 0,
    regenerate_count INT NOT NULL DEFAULT 0,
    expires_at TIMESTAMPTZ NOT NULL
        DEFAULT (NOW() + INTERVAL '10 minutes')
);