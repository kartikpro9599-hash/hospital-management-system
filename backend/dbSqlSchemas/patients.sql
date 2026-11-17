/* create table name 'patient' and their schema*/


CREATE TABLE patients (
    id SERIAL PRIMARY KEY,
    fName VARCHAR(20) NOT NULL,
    lName VARCHAR(20) NOT NULL,
    username VARCHAR(60) UNIQUE NOT NULL,
        CHECK (username ~ '^[A-Za-z0-9_@.-]+$'),
    age INT NOT NULL
        CHECK (age BETWEEN 1 AND 150),
    gender VARCHAR(11) NOT NULL
        CHECK (gender IN ('male', 'female', 'transgender')),
    phoneNo VARCHAR(10) UNIQUE NOT NULL
        CHECK (phoneNo ~ '^[6-9][0-9]{9}$'),
    email VARCHAR(60) UNIQUE NOT NULL,
    password VARCHAR(500) NOT NULL
);
ALTER TABLE patients
  ADD COLUMN created_at TIMESTAMPTZ DEFAULT NOW();

ALTER TABLE patients 
  ADD COLUMN acc_status VARCHAR(10) NOT NULL DEFAULT 'pending' 
  CHECK (acc_status IN ('pending', 'verified'));


ALTER TABLE patients
  ADD COLUMN updated_at TIMESTAMPTZ DEFAULT NOW();