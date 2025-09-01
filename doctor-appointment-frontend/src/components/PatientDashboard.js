import React, { useEffect, useState } from 'react';
import axios from 'axios';

function PatientDashboard() {
  const [appointments, setAppointments] = useState([]);
  const token = localStorage.getItem("token");
  const userId = parseInt(localStorage.getItem("userId"));

  console.log("Token:", token);
  console.log("User ID:", userId);

  useEffect(() => {
    const fetchAppointments = async () => {
      try {
        const response = await axios.get(`http://127.0.0.1:5000/api/patient_appointments/${userId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          }
        });

        console.log('Patient Appointments:', response.data);

        setAppointments(response.data.appointments || []);
      } catch (error) {
        console.error("Error fetching patient appointments:", error.response?.data || error.message);
      }
    };

    if (token && userId && !isNaN(userId)) {
      fetchAppointments();
    }
  }, [token, userId]);

  const getStatusStyle = (status) => ({
    color: status === 'completed' ? 'green' : 'goldenrod',
    fontWeight: 'bold'
  });

  return (
    <div className="container mt-5">
      <h2 className="text-center text-primary mb-4">Patient Dashboard</h2>
      <h5 className="text-center mb-4">Your Appointments</h5>

      {appointments.length === 0 ? (
        <div className="alert alert-info text-center">No appointments found.</div>
      ) : (
        <div className="row">
          {appointments.map((appt) => (
            <div className="col-md-6" key={appt.id}>
              <div className="card mb-3 shadow-sm">
                <div className="card-body">
                  <h5 className="card-title">Dr. {appt.doctor_name}</h5>
                  <p className="card-text">
                    <strong>Date:</strong> {appt.appointment_datetime}<br />
                    <strong>Status:</strong>{" "}
                    <span style={getStatusStyle(appt.status)}>{appt.status}</span>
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

export default PatientDashboard;