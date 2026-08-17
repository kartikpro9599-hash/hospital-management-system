/*
This file contains all the SQL queries required to create the database tables and manage the relationships between them. 
Using these queries, we will design and build the complete backend database structure.
*/


/* create table name 'patient' and their schema*/


CREATE TABLE patients (
    id SERIAL PRIMARY KEY,

    fName VARCHAR(20) NOT NULL,
    lName VARCHAR(20) NOT NULL,

    username VARCHAR(50) UNIQUE NOT NULL,
        CHECK (username ~ '^[A-Za-z0-9_]+$'),

    age INT NOT NULL
        CHECK (age BETWEEN 1 AND 150),

    gender VARCHAR(11) NOT NULL
        CHECK (gender IN ('male', 'female', 'transgender')),

    phoneNo VARCHAR(10) UNIQUE NOT NULL
        CHECK (phoneNo ~ '^[6-9][0-9]{9}$'),

    email VARCHAR(60) UNIQUE NOT NULL,

    password VARCHAR(500) NOT NULL
);



/* create doctors table */

CREATE TABLE doctors (
    id SERIAL PRIMARY KEY,
    
    fName VARCHAR(20) NOT NULL,
    lName VARCHAR(20) NOT NULL,

    username VARCHAR(50) UNIQUE NOT NULL,
        CHECK (username ~ '^[A-Za-z0-9_]+$'),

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

/* refresh token check */

CREATE TABLE refreshtokens (
    userid INT NOT NULL,
    usertype VARCHAR(11) NOT NULL
        CHECK (usertype IN ('patient', 'doctor', 'admin')),
    token VARCHAR(1000) NOT NULL,
    PRIMARY KEY (userid, usertype)
);

/*create department table*/
CREATE TABLE departments (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE ,
    type VARCHAR(10) NOT NULL 
        CHECK (type IN ('service', 'department'))
    );


/*appointment table making */
CREATE TABLE appointments (
    id SERIAL PRIMARY KEY,

    patient_id INT NOT NULL,
    doctor_id INT NOT NULL,
    dept_id INT NOT NULL,
    slot_id INT NOT NULL,


    appointment_date DATE NOT NULL,

    otp CHAR(6) NOT NULL
        CHECK (otp ~ '^[0-9]{6}$'),

    status VARCHAR(20) NOT NULL DEFAULT 'booked'
        CHECK (status IN ('booked', 'completed', 'cancelled', 'transfered', 'expired')),
    

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    previous_appointment_doctorId INT,

    FOREIGN KEY (patient_id) REFERENCES patients(id),
    FOREIGN KEY (doctor_id) REFERENCES doctors(id),
    FOREIGN KEY (dept_id) REFERENCES departments(id),
    FOREIGN KEY (slot_id) REFERENCES time_slots(id),
    
    UNIQUE (patient_id, doctor_id, appointment_date, dept_id)
);


/* creating time slot table for timing messure */

CREATE TABLE time_slots (
    id SERIAL PRIMARY KEY,

    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    UNIQUE (start_time, end_time)
);

/*these are the time slots for user(patient) can book an appointments*/
INSERT INTO time_slots (start_time, end_time)
VALUES
        ('09:00', '10:00'),
        ('10:00', '11:00'),
        ('11:00', '12:00'),
        ('12:00', '13:00'),
        ('13:00', '14:00'),
        ('14:00', '15:00'),
        ('15:00', '16:00'),
        ('16:00', '17:00'),
        ('17:00', '18:00'),
        ('18:00', '19:00');

/* Ask cluade ai to give a list of hospital department , services */
INSERT INTO departments (name, type)
VALUES
        ('X-Ray','service'),
        ('MRI Scan','service'),
        ('CT Scan','service'),
        ('Ultrasound','service'),
        ('Mammography','service'),
        ('PET Scan','service'),
        ('Bone Density Test','service'),
        ('ECG','service'),
        ('ECHO','service'),
        ('EEG','service'),
        ('Endoscopy','service'),
        ('Colonoscopy','service'),
        ('Doppler Test','service'),
        ('Blood Test','service'),
        ('Urine Test','service'),
        ('Stool Test','service'),
        ('Biopsy','service'),
        ('Allergy Test','service'),
        ('Pathology Test','service'),
        ('COVID-19 Test','service'),
        ('Pregnancy Test','service'),
        ('Blood Donation','service'),
        ('Blood Transfusion','service'),
        ('Blood Bank Service','service'),
        ('Plasma Donation','service'),
        ('Physiotherapy','service'),
        ('Chemotherapy','service'),
        ('Radiotherapy','service'),
        ('Dialysis','service'),
        ('Vaccination','service'),
        ('Minor Surgery','service'),
        ('Major Surgery','service'),
        ('Organ Transplant','service'),
        ('Ambulance Service','service'),
        ('Emergency Care','service'),
        ('ICU Service','service'),
        ('Trauma Care','service'),
        ('Normal Delivery','service'),
        ('C-Section Delivery','service'),
        ('Prenatal Checkup','service'),
        ('Postnatal Care','service'),
        ('Doctor Consultation','service'),
        ('Full Body Health Checkup','service'),
        ('Eye Checkup','service'),
        ('Dental Checkup','service'),
        ('Nursing Care','service'),
        ('Home Care Service','service'),
        ('Rehabilitation Service','service'),
        ('Pharmacy Service','service'),
        ('Health Counseling','service'),
        ('Emergency Department (ED / A&E)','department'),
        ('Intensive Care Unit (ICU)','department'),
        ('Neonatal Intensive Care Unit (NICU)','department'),
        ('Pediatric Intensive Care Unit (PICU)','department'),
        ('General Medicine','department'),
        ('General Surgery','department'),
        ('Cardiology','department'),
        ('Cardiac Surgery','department'),
        ('Neurology','department'),
        ('Neurosurgery','department'),
        ('Orthopedics','department'),
        ('Oncology','department'),
        ('Radiation Oncology','department'),
        ('Hematology','department'),
        ('Gynecology & Obstetrics (OB/GYN)','department'),
        ('Neonatology','department'),
        ('Pediatrics','department'),
        ('Dermatology','department'),
        ('Ophthalmology','department'),
        ('ENT (Ear Nose & Throat / Otolaryngology)','department'),
        ('Urology','department'),
        ('Nephrology','department'),
        ('Gastroenterology','department'),
        ('Hepatology','department'),
        ('Pulmonology / Respiratory Medicine','department'),
        ('Endocrinology','department'),
        ('Rheumatology','department'),
        ('Psychiatry & Mental Health','department'),
        ('Psychology','department'),
        ('Anesthesiology','department'),
        ('Pathology','department'),
        ('Radiology & Imaging','department'),
        ('Nuclear Medicine','department'),
        ('Plastic & Reconstructive Surgery','department'),
        ('Vascular Surgery','department'),
        ('Colorectal Surgery','department'),
        ('Maxillofacial Surgery','department'),
        ('Transplant Surgery','department'),
        ('Physiotherapy & Rehabilitation','department'),
        ('Occupational Therapy','department'),
        ('Speech & Language Therapy','department'),
        ('Pharmacy','department'),
        ('Dietetics & Nutrition','department'),
        ('Social Work','department'),
        ('Palliative Care','department'),
        ('Blood Bank & Transfusion','department'),
        ('Microbiology & Infectious Disease','department'),
        ('Immunology & Allergy','department'),
        ('Forensic Medicine','department'),
        ('Medical Records & Health Information','department');
