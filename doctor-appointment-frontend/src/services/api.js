import axios from "axios";
const API_URL = "http://127.0.0.1:5000"; // Flask backend URL

//Register
export const registerUser = async (data) => {
       const response = await axios.post(`${API_URL}/register`, data);
    return response.data;
};

//Login
export const loginUser = async (data) => {
    const response = await axios.post(`${API_URL}/login`, data);
    return response.data;
};

// Book Appointment
export const BookAppointment = async (data) => {
    try {
        const res = await axios.post(`http://127.0.0.1:5000/book_appointment`, data);
        return res.data;
    } catch (err) {
        console.error(err);
        return null;
    }
};


// Get Appointments by User ID (for Dashboard)
export const getAppointmentsByUserId = async (userId) => {
    try {
        const response = await axios.get(`${API_URL}/api/patient_appointments/<int:user_id>`);
        return response.data;
    } catch (error) {
        console.error("Error fetching appointments:", error);
        throw error;
    }
};