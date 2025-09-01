import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Card, Form, Button, Container, Row, Col, Alert } from 'react-bootstrap';

const BookAppointment = () => {
  const [doctors, setDoctors] = useState([]);
  const [formData, setFormData] = useState({
    doctorId: '',
    date: '',
    time: '',
    userId: localStorage.getItem('userId')
  });
  const [message, setMessage] = useState('');
  const [variant, setVariant] = useState('success');

  useEffect(() => {
    axios.get('http://127.0.0.1:5000/doctors')
      .then((res) => setDoctors(res.data))
      .catch((err) => console.error("Error loading doctors:", err));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const dateTime = `${formData.date}T${formData.time}`;
    const payload = {
      doctor_id: formData.doctorId,
      patient_id: formData.userId,
      date_time: dateTime
    };

    console.log("Payload sent to backend:", JSON.stringify(payload, null, 2));

    try {
      const res = await axios.post('http://127.0.0.1:5000/book_appointment', payload);
      if (res.data?.message) {
        setVariant('success');
        setMessage("Appointment booked successfully!");
      } else {
        setVariant('danger');
        setMessage("Something went wrong while booking.");
      }
    } catch (err) {
      setVariant('danger');
      setMessage("Booking failed. Please try again.");
      console.error("Error booking appointment:", err);
    }
  };

  return (
    <Container className="my-5 d-flex justify-content-center">
      <Card style={{ width: '100%', maxWidth: '600px' }}>
        <Card.Body>
          <Card.Title className="mb-4 text-center">Book Appointment</Card.Title>

          {message && (
            <Alert variant={variant} dismissible onClose={() => setMessage('')}>
              {message}
            </Alert>
          )}

          <Form onSubmit={handleSubmit}>
            <Form.Group className="mb-3">
              <Form.Label>Select Doctor</Form.Label>
              <Form.Select
                value={formData.doctorId}
                onChange={(e) => setFormData({ ...formData, doctorId: e.target.value })}
                required
              >
                <option value="">-- Select Doctor --</option>
                {doctors.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.name} - {doc.specialization} ({doc.location})
                  </option>
                ))}
              </Form.Select>
            </Form.Group>

            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Date</Form.Label>
                  <Form.Control
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    required
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Time</Form.Label>
                  <Form.Control
                    type="time"
                    value={formData.time}
                    onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                    required
                  />
                </Form.Group>
              </Col>
            </Row>

            <div className="d-grid gap-2">
              <Button variant="primary" type="submit">
                Book Appointment
              </Button>
            </div>
          </Form>
        </Card.Body>
      </Card>
    </Container>
  );
};

export default BookAppointment;