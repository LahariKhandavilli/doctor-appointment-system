import React, { useState, useEffect } from "react";
import { registerUser } from "../services/api";
import axios from "axios";

function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [location, setLocation] = useState("");
  const [role, setRole] = useState("patient");
  const [specializationId, setSpecializationId] = useState("");
  const [specializations, setSpecializations] = useState([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (role === "doctor") {
      axios
        .get("http://127.0.0.1:5000/specializations")
        .then((res) => setSpecializations(res.data))
        .catch((err) =>
          console.error("Error fetching specializations:", err)
        );
    }
  }, [role]);

  const handleRegister = async (e) => {
    e.preventDefault();

    try {
      const userData = {
        name,
        email,
        password,
        role,
        location,
      };

      if (role === "doctor") {
        userData.specialization_id = specializationId;
      }

      const result = await registerUser(userData);
      setMessage(result.message || "Registration successful");
    } catch (error) {
      console.error("Error during registration:", error);
      setMessage(
        "Registration failed: " +
          (error.response?.data?.message || "Unknown error")
      );
    }
  };

  return (
    <div className="container d-flex justify-content-center align-items-center vh-100 bg-light">
      <div className="card shadow p-4" style={{ width: "400px" }}>
        <h3 className="text-center text-primary mb-4">Register</h3>
        <form onSubmit={handleRegister}>
          <div className="mb-3">
            <label className="form-label">Name</label>
            <input
              type="text"
              className="form-control"
              placeholder="Enter name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="mb-3">
            <label className="form-label">Email</label>
            <input
              type="email"
              className="form-control"
              placeholder="Enter email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="mb-3">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="form-control"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <div className="mb-3">
            <label className="form-label">Location</label>
            <input
              type="text"
              className="form-control"
              placeholder="Enter location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              required
            />
          </div>

          <div className="mb-3">
            <label className="form-label">Role</label>
            <select
              className="form-select"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="patient">Patient</option>
              <option value="doctor">Doctor</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          {role === "doctor" && (
            <div className="mb-3">
              <label className="form-label">Specialization</label>
              <select
                className="form-select"
                value={specializationId}
                onChange={(e) => setSpecializationId(e.target.value)}
                required
              >
                <option value="">Select Specialization</option>
                {specializations.map((spec) => (
                  <option key={spec.id} value={spec.id}>
                    {spec.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button type="submit" className="btn btn-primary w-100">
            Register
          </button>
        </form>
        {message && <div className="alert alert-info mt-3">{message}</div>}
      </div>
    </div>
  );
}

export default Register;