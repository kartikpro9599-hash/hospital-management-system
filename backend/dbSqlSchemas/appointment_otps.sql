/*creating otp table for storing otp details */

CREATE TABLE appointment_otps (
    appointment_id INT PRIMARY KEY
        REFERENCES appointments(id) ON DELETE CASCADE,
    otp CHAR(6) NOT NULL
        CHECK (otp ~ '^[0-9]{6}$'),
    attempt_time TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    attempts INT NOT NULL DEFAULT 0,
    expires_at TIMESTAMPTZ NOT NULL
        DEFAULT (NOW() + INTERVAL '10 minutes'),
    regenerate_count INT NOT NULL DEFAULT 0,
    FOREIGN KEY (appointment_id)
);