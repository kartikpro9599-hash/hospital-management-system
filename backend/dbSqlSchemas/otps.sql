/*creating otp table for storing otp details */

CREATE TABLE otps (
    appointment_id INT NOT NULL PRIMARY KEY,
    otp CHAR(6) NOT NULL
        CHECK (otp ~ '^[0-9]{6}$'),
    attempt_time TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    attempts INT NOT NULL DEFAULT 0,
    expires_at TIMESTAMPTZ NOT NULL
        DEFAULT (NOW() + INTERVAL '10 minutes'),
    FOREIGN KEY (appointment_id)
        REFERENCES appointments(id)
);