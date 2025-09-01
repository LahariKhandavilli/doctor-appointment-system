import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const Dashboard = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const userId = localStorage.getItem("userId");
  const navigate = useNavigate();

  useEffect(() => {
    const fetchAppointments = async () => {
      try {
        const res = await axios.get(`http://127.0.0.1:5000/api/appointments/${userId}`);
        setAppointments(res.data);
      } catch (err) {
        console.error("Error fetching appointments:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchAppointments();
  }, [userId]);

  return (
    <div style={{ padding: '20px' }}>
      <h2>My Appointments</h2>
      <button onClick={() => navigate('/book-appointment')} style={{ marginBottom: '15px' }}>
        Book New Appointment
      </button>

      {loading ? (
        <p>Loading appointments...</p>
      ) : appointments.length === 0 ? (
        <p>You have no appointments yet.</p>
      ) : (
        <ul style={{ listStyle: 'none', paddingLeft: 0 }}>
          {appointments.map((appt) => (
            <li key={appt.id} style={{ marginBottom: '15px', border: '1px solid #ccc', padding: '10px' }}>
              <strong>Doctor:</strong> {appt.doctor_name} <br />
              <strong>Date:</strong> {appt.date} <br />
              <strong>Time:</strong> {appt.time}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default Dashboard;