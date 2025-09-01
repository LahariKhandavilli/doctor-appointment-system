import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Button, Table, Container, Spinner, Badge } from 'react-bootstrap';
import moment from 'moment'; // Make sure to install moment.js


const AdminDashboard = () => {
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloadingReport, setDownloadingReport] = useState(false);

  const token = localStorage.getItem('token');

   // Determines the true status for rendering
   const getDisplayStatus = (status, date, time) => {
    const normalized = status.trim().toLowerCase();

    if (normalized === 'accepted') {
      const apptDateTime = moment(`${date} ${time}`, 'YYYY-MM-DD HH:mm');
      if (apptDateTime.isBefore(moment())) {
        return 'completed';
      }
    }

    return normalized;
  };

  const renderStatusBadge = (status, date, time) => {
    const displayStatus = getDisplayStatus(status, date, time);
    if (displayStatus === 'completed') return <Badge bg="success">Completed</Badge>;
    if (displayStatus === 'accepted') return <Badge bg="primary">Accepted</Badge>;
    if (displayStatus === 'rejected') return <Badge bg="danger">Rejected</Badge>;
    return <Badge bg="warning" text="dark">Pending</Badge>;
  };

  useEffect(() => {
    fetchPatients();
    fetchDoctors();
    fetchAppointments();
  }, []);

  const fetchPatients = async () => {
    try {
      const res = await axios.get('http://127.0.0.1:5000/api/admin/patients', {
        headers: { Authorization: `Bearer ${token}`}
      });
      setPatients(res.data);
    } catch (error) {
      console.error('Error fetching patients:', error.response || error);
      alert('Error fetching patients');
    }
  };

  const fetchDoctors = async () => {
    try {
      const res = await axios.get('http://127.0.0.1:5000/api/admin/doctors', {
        headers: { Authorization: `Bearer ${token}`}
      });
      console.log('Fetched doctors:', res.data);
      setDoctors(res.data);
    } catch (error) {
      console.error('Error fetching doctors:', error.response || error);
      alert('Error fetching doctors');
    }
  };

  const fetchAppointments = async () => {
    setLoading(true);
    try {
      const res = await axios.get('http://127.0.0.1:5000/api/admin/appointments', {
        headers: { Authorization: `Bearer ${token}`}
      });
      console.log('Appointments:', res.data);
      setAppointments(res.data);
    } catch (error) {
      console.error('Error fetching appointments:', error.response || error);
      console.error('Error fetching appointments', error);
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (id, status) => {
    try {
      const endpoint =
        status === 'Accepted'
          ? `http://127.0.0.1:5000/api/admin/approve_appointment/${id}`
          : `http://127.0.0.1:5000/api/appointment/${id}/reject`;
  
      const res = await axios.put(
        endpoint,
        {}, // No request body required
        {
          headers: { Authorization: `Bearer ${token}`},
        }
      );
  
      if (res.status === 200) {
        fetchAppointments();
        alert(`Appointment ${status.toLowerCase()} successfully`);
      } else {
        alert('Failed to update appointment status');
      }
    } catch (error) {
      console.error('Error updating appointment status:', error);
      alert('Error updating appointment status');
    }
  };

  const downloadReport = async () => {
    setDownloadingReport(true);
    try {
      const res = await axios.get('/api/admin/report/pdf', {
        headers: { Authorization: `Bearer ${token}`},
        responseType: 'blob',
      });

      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'admin_report.pdf');
      document.body.appendChild(link);
      link.click();
    } catch {
      alert('Error downloading the report');
    } finally {
      setDownloadingReport(false);
    }
  };

  if (loading) {
    return (
      <Container className="text-center mt-5">
        <Spinner animation="border" role="status" />
        <p>Loading admin data...</p>
      </Container>
    );
  }

  return (
    <Container className="mt-5">
      <h2 className="text-center text-primary mb-4">Admin Dashboard</h2>

      <div className="text-center mb-4">
        <Button variant="primary" onClick={downloadReport} disabled={downloadingReport}>
          {downloadingReport ? (
            <>
              <Spinner animation="border" size="sm" className="me-2" />
              Downloading...
            </>
          ) : (
            'Download PDF Report'
          )}
        </Button>
      </div>

      <h4 className="mt-4">All Patients</h4>
      <Table striped bordered hover responsive>
        <thead>
          <tr><th>ID</th><th>Name</th><th>Email</th><th>Location</th></tr>
        </thead>
        <tbody>
          {patients.map((p) => (
            <tr key={p.id}>
              <td>{p.id}</td>
              <td>{p.name}</td>
              <td>{p.email}</td>
              <td>{p.location || 'N/A'}</td>
            </tr>
          ))}
        </tbody>
      </Table>

      <h4 className="mt-5">All Doctors</h4>
      <Table striped bordered hover responsive>
        <thead>
          <tr><th>ID</th><th>Name</th><th>Email</th><th>Specialization</th><th>Location</th></tr>
        </thead>
        <tbody>
          {doctors.map((d) => (
            <tr key={d.id}>
              <td>{d.id}</td>
              <td>{d.name}</td>
              <td>{d.email}</td>
              <td>{d.specialization}</td>
              <td>{d.location || 'N/A'}</td>
            </tr>
          ))}
        </tbody>
      </Table>

      <h4 className="mt-5">All Appointments</h4>
      <Table striped bordered hover responsive>
        <thead>
          <tr>
            <th>ID</th><th>Patient</th><th>Doctor</th><th>Date</th><th>Time</th>
            <th>Status</th><th>Action</th>
          </tr>
        </thead>
        <tbody>
          {appointments.map((appt) => (
            <tr key={appt.id}>
              <td>{appt.id}</td>
              <td>{appt.patient_name}</td>
              <td>{appt.doctor_name}</td>
              <td>{appt.date}</td>
              <td>{appt.time}</td>
              <td>{renderStatusBadge(appt.status, appt.date, appt.time)}</td>
              <td>
                {appt.status.trim().toLowerCase() === 'pending' ? (
                  <>
                    <Button
                      variant="success"
                      size="sm"
                      className="me-2"
                      onClick={() => updateStatus(appt.id, 'Accepted')}
                    >
                      Accept
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => updateStatus(appt.id, 'Rejected')}
                    >
                      Reject
                    </Button>
                  </>
                ) : (
                  <span>-</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </Container>
  );
};

export default AdminDashboard;