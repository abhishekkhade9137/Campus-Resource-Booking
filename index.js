const express = require('express');
const { Pool } = require('pg');

const app = express();
app.use(express.json());

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'campus_booking',
  password: 'password',
  port: 5432,
});

app.post('/api/book', async (req, res) => {
    const { resource_id, student_id, start_time, end_time } = req.body;
    
    try {
        const result = await pool.query(
            'INSERT INTO bookings (resource_id, student_id, start_time, end_time) VALUES ($1, $2, $3, $4) RETURNING *',
            [resource_id, student_id, start_time, end_time]
        );
        res.status(201).json({ success: true, booking: result.rows[0] });
    } catch (err) {
        // Handle overlapping constraint violations
        if (err.code === '23505') {
            res.status(409).json({ error: 'Time slot is already booked.' });
        } else {
            res.status(500).json({ error: 'Database error.' });
        }
    }
});

app.listen(3000, () => {
    console.log('Campus Booking API running on port 3000');
});
