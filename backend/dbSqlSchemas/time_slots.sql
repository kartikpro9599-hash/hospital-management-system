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