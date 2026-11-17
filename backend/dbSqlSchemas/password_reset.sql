
CREATE TABLE password_reset_otps (
    email_id VARCHAR(60) NOT NULL PRIMARY KEY,
    otp VARCHAR(500) NOT NULL,
    attempt_time TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    attempts INT NOT NULL DEFAULT 0,
    expires_at TIMESTAMPTZ NOT NULL
        DEFAULT (NOW() + INTERVAL '10 minutes'),
    FOREIGN KEY (email_id)
        REFERENCES patients(email)
);