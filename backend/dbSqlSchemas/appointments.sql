/*appointment table making */
CREATE TABLE appointments (
    id SERIAL PRIMARY KEY,

    patient_id INT NOT NULL,
    doctor_id INT NOT NULL,
    dept_id INT NOT NULL,
    slot_id INT NOT NULL,
    appointment_date DATE NOT NULL,

    status VARCHAR(20) NOT NULL DEFAULT 'booked'
        CHECK (status IN ('booked', 'completed', 'cancelled', 'transfered', 'expired')),
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    previous_appointment_id INT,

    FOREIGN KEY (previous_appointment_id) REFERENCES appointments(id),
    FOREIGN KEY (patient_id) REFERENCES patients(id),
    FOREIGN KEY (doctor_id) REFERENCES doctors(id),
    FOREIGN KEY (dept_id) REFERENCES departments(id),
    FOREIGN KEY (slot_id) REFERENCES time_slots(id),
    
    UNIQUE (patient_id, appointment_date, dept_id)
);