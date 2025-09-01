import { jwtDecode } from 'jwt-decode';
import React, { useEffect, useState } from 'react';
import axios from 'axios';

function DoctorDashboard() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const token = localStorage.getItem('token');

  useEffect(() => {
    const fetchAppointments = async () => {
      try {
        const decoded = jwtDecode(token);
        console.log("Decoded JWT:", decoded);
        const identity = JSON.parse(decoded.sub);
        const userId = identity.id;

        // Step 1: Get doctorId using userId
        const docRes = await axios.get(`http://127.0.0.1:5000/api/doctor_by_user/${userId}`);
        const doctorId = docRes.data.doctor_id;

        // Step 2: Get appointments using doctorId
        const apptRes = await axios.get(`http://127.0.0.1:5000/api/doctor_appointments/${doctorId}`, {
          headers: { Authorization: `Bearer ${token}`}
        });

        console.log('Doctor Appointments:', apptRes.data);
        setAppointments(apptRes.data.appointments || []);
      } catch (error) {
        console.error("Error fetching doctor's appointments:", error);
      } finally {
        setLoading(false);
      }
    };

    if (token) {
      fetchAppointments();
    }
  }, [token]);

  const getStatusStyle = (status) => ({
    color: status === 'completed' ? 'green' : 'goldenrod',
    fontWeight: 'bold'
  });

  return (
    <div className="container mt-5">
      <h2 className="text-center text-primary mb-4">Doctor Dashboard</h2>
      <h5 className="text-center mb-4">Your Appointments</h5>

      {loading ? (
        <div className="text-center">Loading...</div>
      ) : appointments.length === 0 ? (
        <div className="alert alert-info text-center">No appointments found.</div>
      ) : (
        <div className="row">
          {appointments.map((appointment) => (
            <div className="col-md-6" key={appointment.id}>
              <div className="card mb-3 shadow-sm">
                <div className="card-body">
                  <h5 className="card-title">Patient: {appointment.user_name}</h5>
                  <p className="card-text">
                    <strong>Date:</strong> {appointment.appointment_datetime}<br />
                    <strong>Status:</strong>{" "}
                    <span style={getStatusStyle(appointment.status)}>{appointment.status}</span>
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default DoctorDashboard;