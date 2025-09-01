//it is from api.js
export const bookAppointment = async (appointmentData) => {
    try {
        const response = await fetch(`${API_URL}/book_appointment`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(appointmentData),
        });
        return response.json();
    } catch (error) {
        console.error("Error booking appointment:", error);
    }
};

//in app.js cut and pasted here it is for first appointment booked successfully message
const [message, setMessage] = useState("");

const handleBookAppointment = async () => {
    console.log("Button Clicked!");

    const appointmentData = {
        doctor_id: 1,
        patient_id: 2,
        date_time: "2025-04-05 10:00:00"
    };

    console.log("Sending data:", appointmentData);

    try {
        const result = await bookAppointment(appointmentData);
        console.log("Response from server:", result);
        setMessage(result.message);  // Show success message
    } catch (error) {
        console.error("Error:", error);
        setMessage("Something went wrong!");
    }
};
//it is also from app.js as above
<div style={{ textAlign: "center", marginTop: "50px" }}>
            <h1>Doctor Appointment System</h1>
            <button onClick={handleBookAppointment}>Book Appointment</button>
            {message && <p style={{ marginTop: "20px", color: "green" }}>{message}</p>}
        </div>

# Route to user registration(Doctor/Patient)
@app.route('/register', methods=['POST'])
def register():
    data = request.get_json()
    existing_user = User.query.filter_by(email=data['email']).first()
    if existing_user:
        return jsonify({"message": "User already exists"}), 400
    hashed_password = generate_password_hash(data['password'], method='pbkdf2:sha256')
    
    new_user = User(name=data['name'], email=data['email'], password=hashed_password, role=data['role'])
    db.session.add(new_user)
    db.session.commit()

    # If the user is a doctor, add them to the Doctor table
    if data['role'] == 'doctor':
        specialization_id = data.get('specialization_id')  # from frontend dropdown
    if not specialization_id:
        return jsonify({"message": "Specialization is required for doctors"}), 400
    new_doctor = Doctor(user_id=new_user.id, specialization_id=data['specialization_id'])
    db.session.add(new_doctor)
    db.session.commit()
    
    return jsonify({"message": "User registered successfully"}), 201


    {/* Role-based dashboard */}
            <Route path="/dashboard" element={
              isAuthenticated ? (
                role === 'doctor' ? <DoctorDashboard /> : <PatientDashboard />
              ) : (
                <Navigate to="/login" />
              )
            } />
#From login routr access token ending
            , expires_delta=timedelta(days=1)