/* refresh token check */

CREATE TABLE refreshtokens (
    userid INT NOT NULL,
    usertype VARCHAR(11) NOT NULL
        CHECK (usertype IN ('patient', 'doctor', 'admin')),
    token VARCHAR(1000) NOT NULL,
    PRIMARY KEY (userid, usertype)
);