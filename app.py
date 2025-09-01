from flask import Flask, request, jsonify
from flask_sqlalchemy import SQLAlchemy
from flask_bcrypt import Bcrypt
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime,timedelta
from flask_mail import Mail, Message
from apscheduler.schedulers.background import BackgroundScheduler
from flask import make_response
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
import io
import json
import traceback

app = Flask(__name__)
app.config["JWT_SECRET_KEY"] = "LUCKY"
app.config['JWT_TOKEN_LOCATION'] = ['headers']
app.config['JWT_HEADER_NAME'] = 'Authorization'
app.config['JWT_HEADER_TYPE'] = 'Bearer'
# Email Configuration
app.config['MAIL_SERVER'] = 'smtp.gmail.com'
app.config['MAIL_PORT'] = 587
app.config['MAIL_USE_TLS'] = True
app.config['MAIL_USERNAME'] = 'lahari@gmail.com'  # Replace with your email
app.config['MAIL_PASSWORD'] = 'Lucky'      # Use App Password (not regular password)
app.config['MAIL_DEFAULT_SENDER'] = 'your_email@gmail.com'

mail = Mail(app)

users = [] #Temporary in-memory user storage

# Database Configuration (use SQLite for development or MySQL for production)
# app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///doctor_appointment_system.db'  # For SQLite
app.config['SQLALCHEMY_DATABASE_URI'] = 'mysql+pymysql://root:Lucky@127.0.0.1/doctor_appointment'  # For MySQL
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

# Initialize SQLAlchemy
db = SQLAlchemy(app)
bcrypt = Bcrypt(app)
jwt = JWTManager(app)
CORS(app)

# Define Models (Tables)
class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(255), nullable=False)
    email = db.Column(db.String(255), unique=True, nullable=False)
    password = db.Column(db.String(255), nullable=False)
    phone = db.Column(db.String(15))
    role = db.Column(db.String(10), nullable=False)
    location = db.Column(db.String(100))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

class Specialization(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(255), unique=True, nullable=False)

class Doctor(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), unique=True, nullable=False)
    specialization_id = db.Column(db.Integer, db.ForeignKey('specialization.id'), nullable=False)
    experience = db.Column(db.Integer)
    available_from = db.Column(db.Time)
    available_to = db.Column(db.Time)
    location = db.Column(db.String(100))
    user = db.relationship('User', backref=db.backref('doctor', uselist=False))
    specialization = db.relationship('Specialization', backref=db.backref('doctors'))

class Appointment(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    doctor_id = db.Column(db.Integer, db.ForeignKey('doctor.id'), nullable=False)
    appointment_date = db.Column(db.Date, nullable=False) 
    appointment_datetime = db.Column(db.DateTime, nullable=False)
    status = db.Column(db.String(10), default='pending')
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    patient = db.relationship('User', foreign_keys=[patient_id])
    doctor = db.relationship('Doctor')

class MedicalRecord(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    doctor_id = db.Column(db.Integer, db.ForeignKey('doctor.id'), nullable=False)
    diagnosis = db.Column(db.Text)
    prescription = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

class ChatbotLog(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    message = db.Column(db.Text, nullable=False)
    response = db.Column(db.Text, nullable=False)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    user = db.relationship('User')

def send_reminder_email(to, subject, body):
    print("====================================")
    print(f"TO: {to}")
    print(f"SUBJECT: {subject}")
    print(f"BODY:\n{body}")
    print("Reminder printed to console (not sent).")
    print("====================================")


# Initialize the Database
with app.app_context():
    db.create_all()  # This creates all tables in the database


# Route to initialize data
@app.route('/init', methods=['GET'])
def init_data():
    # 1. Insert sample specializations
    specializations = ['Cardiologist', 'Dermatologist', 'Neurologist', 'Orthopedic']
    spec_objs = {}
    for spec in specializations:
        existing_spec = Specialization.query.filter_by(name=spec).first()
        if not existing_spec:
            new_spec = Specialization(name=spec)
            db.session.add(new_spec)
            db.session.commit()
            spec_objs[spec] = new_spec
        else:
            spec_objs[spec] = existing_spec

    # 2. Create sample users for doctors
    sample_doctors = [
        {"name": "Dr. Alice", "email": "alice@example.com", "password": "123", "specialization": "Cardiologist"},
        {"name": "Dr. Bob", "email": "bob@example.com", "password": "123", "specialization": "Dermatologist"},
        {"name": "Dr. Charlie", "email": "charlie@example.com", "password": "123", "specialization": "Neurologist"},
    ]
    for doc in sample_doctors:
        if not User.query.filter_by(email=doc["email"]).first():
            user = User(name=doc["name"], email=doc["email"], password=doc["password"], role="doctor")
            db.session.add(user)
            db.session.commit()

            doctor = Doctor(
                user_id=user.id,
                specialization_id=spec_objs[doc["specialization"]].id,
                experience=5,
                available_from='09:00',
                available_to='17:00'
            )
            db.session.add(doctor)
            db.session.commit()

    return jsonify({"message": "Sample data initialized!"})


#Doctors route
@app.route('/doctors', methods=['GET'])
def get_doctors():
    doctors = Doctor.query.all()
    doctor_list = []

    for doc in doctors:
        doctor_list.append({
            'id': doc.id,
            'user_id' : doc.user_id,
            'name': doc.user.name,  # name comes from User table
            'specialization': doc.specialization.name,
            'location': doc.user.location
        })

    return jsonify(doctor_list)
#
@app.route('/api/doctor_appointments/<int:doctor_id>', methods=['GET'])
@jwt_required()
def get_doctor_appointments(doctor_id):
    try:
        identity = get_jwt_identity()
        
        # Handle both plain dict and stringified dict
        if isinstance(identity, str):
            identity_data = json.loads(identity)
        else:
            identity_data = identity

        print("JWT Identity:", identity_data)

        if not identity_data or identity_data.get('role') != 'doctor':
            return jsonify({'message': 'Unauthorized'}), 403
        
        print("Identity:", identity_data)
        print("URL doctor_id:", doctor_id)

        doctor = Doctor.query.filter_by(user_id=identity_data['id']).first()
        if not doctor or doctor.id != doctor_id:
            return jsonify({'message': 'Forbidden: Access denied'}), 403

        appointments = Appointment.query.filter_by(doctor_id=doctor_id).all()
        result = []

        for appt in appointments:
            result.append({
                'id': appt.id,
                'user_name': appt.patient.name if appt.patient else "Unknown",
                'appointment_datetime': appt.appointment_datetime.strftime('%Y-%m-%d %H:%M'),
                'status': appt.status
            })

        return jsonify({'appointments': result}), 200

    except Exception as e:
        print("Exception:", str(e))
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500
    

#
@app.route('/api/patient_appointments/<int:user_id>', methods=['GET'])
@jwt_required()
def get_patient_appointments(user_id):
    import json
    identity_json = get_jwt_identity()
    identity = json.loads(identity_json)
    current_user_id = identity.get('id')
    print("JWT Identity (should be patient ID):", current_user_id)

    if int(current_user_id) != user_id:
        return jsonify({'message': 'Unauthorized'}), 403

    appointments = db.session.query(Appointment, Doctor, User)\
        .join(Doctor, Appointment.doctor_id == Doctor.id)\
        .join(User, Doctor.user_id == User.id)\
        .filter(Appointment.patient_id == user_id).all()

    result = []
    for appointment, doctor, doctor_user in appointments:
        if appointment.appointment_datetime < datetime.now() and appointment.status == "pending":
            appointment.status = "completed"
            db.session.commit()

        result.append({
            'id': appointment.id,
            'appointment_datetime': appointment.appointment_datetime.strftime('%Y-%m-%d %H:%M'),
            'doctor_name': doctor_user.name,
            'status': appointment.status
        })

    return jsonify({'appointments': result}), 200

# Specializations
@app.route('/specializations', methods=['GET'])
def get_specializations():
    specializations = Specialization.query.all()
    return jsonify([
        {"id": spec.id, "name": spec.name} for spec in specializations
    ])

# Route to user registration(Doctor/Patient)
@app.route('/register', methods=['POST'])
def register():
    data = request.get_json()

    existing_user = User.query.filter_by(email=data['email']).first()
    if existing_user:
        return jsonify({"message": "User already exists"}), 400

    hashed_password = generate_password_hash(data['password'], method='pbkdf2:sha256')

    new_user = User(
        name=data['name'],
        email=data['email'],
        password=hashed_password,
        role=data['role'],
        location=data.get('location')
    )
    db.session.add(new_user)
    db.session.commit()

    if data['role'] == 'doctor':
        specialization_id = data.get('specialization_id')
        if not specialization_id:
            return jsonify({"message": "Specialization is required for doctors"}), 400

        doctor = Doctor(
            user_id=new_user.id,
            specialization_id=specialization_id,
            experience=0,  # default or you can include in request
            available_from="09:00",
            available_to="17:00"
        )
        db.session.add(doctor)
        db.session.commit()

    return jsonify({"message": "User registered successfully"}), 201

# Route to user login(JWT Authentication)
@app.route('/login', methods=['POST'])
def login():
    if not request.is_json: 
        return jsonify({"error": "Missing JSON in request"}), 400
    data = request.get_json()
    email = data['email']
    password = data['password']
    user = User.query.filter_by(email=data['email']).first()
    
    if user and check_password_hash(user.password, password):
        identity_json = json.dumps({'id': user.id, 'role': user.role})
        access_token = create_access_token(identity=identity_json)
        return jsonify({"token": access_token, "role": user.role, "user": {"id": user.id, "name": user.name, "email": user.email}}), 200
    
    return jsonify({"message": "Invalid credentials"}), 401

# Route to book an appointment
@app.route('/book_appointment', methods=['POST'])
def book_appointment():
    try:
        data = request.get_json()
        print("Received Data:", data)

        all_appts = Appointment.query.all()
        print("All Appointments:", all_appts)

        doctor_id = data.get('doctor_id')
        patient_id = data.get('patient_id')
        date_time_str = data.get('date_time')

        if not doctor_id or not patient_id or not date_time_str:
            return jsonify({'error': 'Missing required fields'}), 400

        # Convert date_time string to Python datetime object
        try:
            appointment_datetime = datetime.fromisoformat(date_time_str)
        except ValueError:
            return jsonify({'error': 'Invalid datetime format'}), 400

        # Use correct field name 'appointment_date' instead of 'date_time'
        new_appointment = Appointment(
            doctor_id=int(doctor_id),
            patient_id=int(patient_id),
            appointment_date=appointment_datetime.date(), #stores only the date part
            appointment_datetime=appointment_datetime,
            status='pending'
        )

        db.session.add(new_appointment)
        db.session.commit()

        return jsonify({'message': 'Appointment booked successfully'}), 200

    except Exception as e:
        print("Server error:", str(e))
        return jsonify({'error': str(e)}), 500

       
        # Create new appointment
        new_appt = Appointment(
            doctor_id=int(data['doctor_id']),
            patient_id=int(data['patient_id']),
            date_time=datetime.fromisoformat(data['date_time'])
        )
        db.session.add(new_appt)
        db.session.commit()

        return jsonify({'message': 'Appointment booked successfully'}), 200

    except Exception as e:
        print("Error booking appointment:", str(e))  # Debugging
        return jsonify({'error': str(e)}), 500

#fetch doctor-id
@app.route('/api/doctor_by_user/<int:user_id>', methods=['GET'])
def get_doctor_by_user(user_id):
    doctor = Doctor.query.filter_by(user_id=user_id).first()
    if doctor:
        return jsonify({'doctor_id': doctor.id})
    else:
        return jsonify({'error': 'Doctor not found'}), 404

@app.route('/api/admin/patients', methods=['GET'])
@jwt_required()
def get_all_patients():
    try:
        identity = json.loads(get_jwt_identity())
        print(f"Identity: {identity}")
        if identity['role'] != 'admin':
            return jsonify({'message': 'Unauthorized'}), 403

        patients = User.query.filter_by(role='patient').all()
        patient_list = [{
            'id': p.id,
            'name': p.name,
            'email': p.email,
            'location': p.location
        } for p in patients]
        return jsonify(patient_list)

    except Exception as e:
        # Catch and log any errors for debugging
        print(e)
        return jsonify({"message": str(e)}), 500
    
@app.route('/api/admin/doctors', methods=['GET'])
@jwt_required()
def get_all_doctors():
    try:
        identity = json.loads(get_jwt_identity())
        print(request.headers)
        if identity['role'] != 'admin':
            return jsonify({'message': 'Unauthorized'}), 403

        doctors = Doctor.query.all()
        result = []
        for doc in doctors:
            print(f"Processing doctor: {doc.id}")
            if doc.user:
                print(f"Doctor user: {doc.user.name}")
                doctor_data = {
                    'id': doc.id,
                    'name': doc.user.name,
                    'email': doc.user.email,
                    'specialization': doc.specialization.name if doc.specialization else 'N/A',
                    'experience': doc.experience,
                    'location': doc.location
                }

                result.append(doctor_data)
            else:
                print(f"Doctor {doc.id} has no user.")
        return jsonify(result)
    except Exception as e:
        print(f"Error fetching doctors: {str(e)}")
        return jsonify({'message': 'Internal Server Error'}), 500

@app.route('/api/admin/appointments', methods=['GET'])
@jwt_required()
def get_all_appointments():
    identity = json.loads(get_jwt_identity())
    if identity['role'] != 'admin':
        return jsonify({'message': 'Unauthorized'}), 403

    appointments = Appointment.query.all()
    result = []
    for appt in appointments:
        result.append({
            'id': appt.id,
            'doctor_name': appt.doctor.user.name,
            'patient_name': appt.patient.name,
            'date': appt.appointment_datetime.strftime('%Y-%m-%d') if appt.appointment_datetime else None,
            'time': appt.appointment_datetime.strftime('%H:%M') if appt.appointment_datetime else None,
            'status': appt.status
        })
    return jsonify(result), 200
#
@app.route('/admin/appointments/<int:appointment_id>/status', methods=['PUT'])
@jwt_required()
def update_appointment_status(appointment_id):
    current_user_id = json.loads(get_jwt_identity())
    user = User.query.filter_by(id=current_user_id).first()

    if user.role != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403

    data = request.get_json()
    new_status = data.get('status')
    if new_status not in ['Accepted', 'Rejected']:
        return jsonify({'error': 'Invalid status'}), 400

    appointment = Appointment.query.get(appointment_id)
    if not appointment:
        return jsonify({'error': 'Appointment not found'}), 404

    appointment.status = new_status
    db.session.commit()
    return jsonify({'message': f'Appointment {new_status}'}), 200

@app.route('/api/admin/approve_appointment/<int:appointment_id>', methods=['PUT'])
@jwt_required()
def approve_appointment(appointment_id):
    identity = json.loads(get_jwt_identity())
    if identity.get('role') != 'admin':
        return jsonify({'message': 'Unauthorized'}), 403

    appointment = Appointment.query.get(appointment_id)
    if not appointment:
        return jsonify({'message': 'Appointment not found'}), 404

    appointment.status = 'Accepted'
    db.session.commit()

    return jsonify({'message': 'Appointment approved successfully'}), 200

@app.route('/api/appointment/<int:appointment_id>/reject', methods=['PUT'])
@jwt_required()
def reject_appointment(appointment_id):
    appointment = Appointment.query.get(appointment_id)
    if appointment:
        appointment.status = 'Rejected'
        db.session.commit()
        return jsonify({'message': 'Appointment rejected'}), 200
    return jsonify({'message': 'Appointment not found'}), 404

@app.route('/api/admin/report/pdf', methods=['GET'])
@jwt_required()
def generate_report_pdf():
    identity = json.loads(get_jwt_identity())
    if identity['role'] != 'admin':
        return jsonify({'message': 'Unauthorized'}), 403

    appointments = Appointment.query.all()

    buffer = io.BytesIO()
    pdf = canvas.Canvas(buffer, pagesize=letter)
    width, height = letter
    pdf.setTitle("Appointment Report")

    y = height - 40
    pdf.setFont("Helvetica-Bold", 16)
    pdf.drawString(200, y, "Appointment Report")

    y -= 40
    pdf.setFont("Helvetica", 10)
    for appt in appointments:
        line = f"ID: {appt.id} | Doctor: {appt.doctor.user.name} | Patient: {appt.patient.name} | Time: {appt.appointment_datetime.strftime('%Y-%m-%d %H:%M')} | Status: {appt.status}"
        pdf.drawString(40, y, line)
        y -= 15
        if y < 50:
            pdf.showPage()
            y = height - 40

    pdf.save()
    buffer.seek(0)

    response = make_response(buffer.getvalue())
    response.headers['Content-Type'] = 'application/pdf'
    response.headers['Content-Disposition'] = 'attachment; filename=appointment_report.pdf'
    return response


@app.route("/")
def home():
    return "Hello, Flask is working!"

def send_appointment_reminders():
  with app.app_context():
    now = datetime.now()
    upcoming_time = now + timedelta(hours=2)

    # Fetch appointments 2 hours ahead
    appointments = Appointment.query.filter(
        Appointment.appointment_datetime.between(now, upcoming_time),
        Appointment.status == 'pending'
    ).all()

    for appt in appointments:
        patient = User.query.get(appt.patient_id)
        if patient:
            subject = "Upcoming Appointment Reminder"
            body = f"Dear {patient.name},\n\nThis is a reminder for your appointment at {appt.appointment_datetime.strftime('%Y-%m-%d %H:%M')}.\n\nThank you!"
            send_reminder_email(patient.email, subject, body)

# Schedule the job
scheduler = BackgroundScheduler()
scheduler.add_job(func=send_appointment_reminders, trigger="interval", minutes=1)
scheduler.start()

import atexit
atexit.register(lambda: scheduler.shutdown())

# Run the Flask app
if __name__ == '__main__':
    app.run(debug=True)







