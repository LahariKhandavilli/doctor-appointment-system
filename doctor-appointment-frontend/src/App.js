import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Login from "./components/Login";
import Register from "./components/Register";
import DoctorDashboard from './components/DoctorDashboard';
import PatientDashboard from "./components/PatientDashboard";
import AdminDashboard from './components/AdminDashboard';
import BookAppointment from './components/BookAppointment';
import Navbar from './components/Navbar';
import 'bootstrap/dist/css/bootstrap.min.css';

function App() {
  const isAuthenticated = !!localStorage.getItem("userId");
  const role = localStorage.getItem("role");

  return (
    <Router>
      <Navbar />
      <Routes>
        <Route path="/" element={<Navigate to="/login" />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        

       

        <Route
           path="/doctor-dashboard"
           element={role === "doctor" ? <DoctorDashboard /> : <Navigate to="/login" />}
        />
        <Route
          path="/patient-dashboard"
          element={role === "patient" ? <PatientDashboard /> : <Navigate to="/login" />}
        />

        {/* Authenticated route for Admin Dashboard */}
          <Route
            path="/admin-dashboard"
            element={role === "admin" ? <AdminDashboard /> : <Navigate to="/login" />}
          />

        {/* Authenticated route for patients */}
        <Route path="/book-appointment" element={
          isAuthenticated ? <BookAppointment /> : <Navigate to="/login" />
        } />
      </Routes>
    </Router>
  );
}

export default App;