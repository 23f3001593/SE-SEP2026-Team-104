
from app import app
from models import db, Admin, Student, TA
from werkzeug.security import generate_password_hash

with app.app_context():
    if not Admin.query.filter_by(login_id="ADMIN-DEMO-01").first():
        admin = Admin(
            login_id="ADMIN-DEMO-01",
            name="Demo Administrator",
            email="admin.demo@example.com",
            password_hash=generate_password_hash("Admin@123")
        )
        db.session.add(admin)

    if not Student.query.filter_by(roll_no="ROLL-DEMO-01").first():
        student = Student(
            roll_no="ROLL-DEMO-01",
            name="Demo Student",
            email="student.demo@example.com",
            password_hash=generate_password_hash("Student@123"),
            level="F"
        )
        db.session.add(student)

    if not Student.query.filter_by(roll_no="TA-DEMO-01").first():
        ta_student = Student(
            roll_no="TA-DEMO-01",
            name="Demo Teaching Assistant",
            email="ta.student.demo@example.com",
            password_hash=generate_password_hash("TA@123"),
            level="F"
        )
        db.session.add(ta_student)

    db.session.flush()

    if not TA.query.filter_by(roll_no="TA-DEMO-01").first():
        ta = TA(
            roll_no="TA-DEMO-01",
            name="Demo Teaching Assistant",
            email="ta.demo@example.com",
            password_hash=generate_password_hash("TA@123")
        )
        db.session.add(ta)

    db.session.commit()

    print("Demo accounts initialized successfully!")
