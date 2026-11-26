/* create doctors table */

CREATE TABLE doctors (
    id SERIAL PRIMARY KEY,
    
    fName VARCHAR(20) NOT NULL,
    lName VARCHAR(20) NOT NULL,

    username VARCHAR(60) UNIQUE NOT NULL,
        CHECK (username ~ '^[A-Za-z0-9_@.-]+$'),

    age INT NOT NULL
        CHECK (age BETWEEN 25 AND 80),
    gender VARCHAR(11) NOT NULL
        CHECK (gender IN ('male', 'female', 'transgender')),
    phone_no VARCHAR(10) UNIQUE NOT NULL
        CHECK (phone_no ~ '^[6-9][0-9]{9}$'),
    email VARCHAR(60) UNIQUE NOT NULL,
    password VARCHAR(500) NOT NULL,
    experience VARCHAR(20) NOT NULL
    /* ask claude to give regex for a table for "experience" column name where its checks for 1year or 1month and fresher is allowed he give you some regex */
        CHECK (experience ~ '^(\d+\s(year|years|month|months)|fresher)$'),
    
    department_id INT NOT NULL,

    CONSTRAINT fk_department
        FOREIGN KEY (department_id)
        REFERENCES departments(id)
        ON DELETE RESTRICT
);

ALTER TABLE doctors
  ADD COLUMN created_at TIMESTAMPTZ DEFAULT NOW();

ALTER TABLE doctors 
  ADD COLUMN acc_status VARCHAR(10) NOT NULL DEFAULT 'verified' 
  CHECK (acc_status IN ('pending', 'verified'));

ALTER TABLE doctors
  ADD COLUMN updated_at TIMESTAMPTZ DEFAULT NOW();