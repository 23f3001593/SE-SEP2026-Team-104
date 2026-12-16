from werkzeug.security import generate_password_hash

from models import db, Admin, Student, TA


DEMO_PASSWORD_METHOD = "pbkdf2:sha256"


def seed_demo_accounts():
    if db.session.get(Student, "ROLL-DEMO-01") is None:
        db.session.add(Student(
            roll_no="ROLL-DEMO-01",
            name="Aarav Mehta",
            email="roll-demo-01@ds.study.iitm.ac.in",
            phone="0000000000",
            password_hash=generate_password_hash(
                "Student@123", method=DEMO_PASSWORD_METHOD
            ),
            level="F"
        ))

    if db.session.get(Student, "TA-DEMO-01") is None:
        db.session.add(Student(
            roll_no="TA-DEMO-01",
            name="Priya Nair",
            email="ta.demo@example.invalid",
            phone="0000000000",
            password_hash=generate_password_hash(
                "TA@123", method=DEMO_PASSWORD_METHOD
            ),
            level="F"
        ))

    if db.session.get(TA, "TA-DEMO-01") is None:
        db.session.add(TA(
            roll_no="TA-DEMO-01",
            name="Priya Nair",
            email="ta.demo.ta@example.invalid",
            phone="0000000000",
            password_hash=generate_password_hash(
                "TA@123", method=DEMO_PASSWORD_METHOD
            ),
            status="Active"
        ))

    db.session.commit()

    if Admin.query.filter_by(login_id="ADMIN-DEMO-01").first() is None:
        next_admin_id = (
            db.session.query(db.func.max(Admin.admin_id)).scalar() or 0
        ) + 1

        db.session.add(Admin(
            admin_id=next_admin_id,
            login_id="ADMIN-DEMO-01",
            name="Programme Admin",
            email="admin.demo@example.invalid",
            phone="0000000000",
            password_hash=generate_password_hash(
                "Admin@123", method=DEMO_PASSWORD_METHOD
            )
        ))

    db.session.commit()
