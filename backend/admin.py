
from flask import Blueprint, request, jsonify, session
from werkzeug.security import generate_password_hash, check_password_hash
from sqlalchemy.exc import IntegrityError

from models import db, Admin, Student, TA, Course, StudentProgress
from auth import role_required
from risk import get_student_risk_info


admin_bp = Blueprint("admin", __name__)


# --------------------------------------------------
# Helper Functions
# --------------------------------------------------

def admin_to_dict(admin):
    return {
        "admin_id": admin.admin_id,
        "login_id": admin.login_id,
        "name": admin.name,
        "email": admin.email,
        "phone": admin.phone
    }


def ta_to_dict(ta):
    return {
        "roll_no": ta.roll_no,
        "name": ta.name,
        "email": ta.email,
        "phone": ta.phone,
        "course_code": ta.course_code
    }


def student_to_dict(student):
    risk_info = get_student_risk_info(student)

    return {
        "roll_no": student.roll_no,
        "name": student.name,
        "email": student.email,
        "phone": student.phone,
        "level": student.level,
        "admission_term": student.admission_term,
        "level_start_term": student.level_start_term,
        "courses_completed": student.courses_completed or 0,
        "projects_completed": student.projects_completed or 0,
        "risk": risk_info["risk_level"],
        "risk_information": risk_info
    }


def get_json_data():
    data = request.get_json(silent=True)
    return data if isinstance(data, dict) else None


def required_string(data, field):
    value = data.get(field)
    return value.strip() if isinstance(value, str) else ""


# --------------------------------------------------
# Admin Profile
# --------------------------------------------------

@admin_bp.route("/profile", methods=["GET"])
@role_required("admin")
def get_admin_profile():
    admin = Admin.query.filter_by(
        login_id=session["login_id"]
    ).first()

    return jsonify(admin_to_dict(admin)), 200


# --------------------------------------------------
# List Admins
# --------------------------------------------------

@admin_bp.route("/admins", methods=["GET"])
@role_required("admin")
def get_admins():
    admins = Admin.query.order_by(Admin.admin_id).all()

    return jsonify({
        "admins": [admin_to_dict(admin) for admin in admins],
        "total": len(admins)
    }), 200


# --------------------------------------------------
# Add Admin
# --------------------------------------------------

@admin_bp.route("/admins", methods=["POST"])
@role_required("admin")
def add_admin():
    data = get_json_data()

    if data is None:
        return jsonify({"message": "Invalid JSON request"}), 400

    login_id = required_string(data, "login_id").upper()
    name = required_string(data, "name")
    email = required_string(data, "email").lower()
    phone = required_string(data, "phone") or None
    password = data.get("password")

    if (
        not login_id
        or not name
        or not email
        or not isinstance(password, str)
        or not password
    ):
        return jsonify({
            "message": "Login ID, name, email and password are required"
        }), 400

    if len(login_id) > 20 or len(name) > 100 or len(email) > 120:
        return jsonify({
            "message": "One or more fields exceed the allowed length"
        }), 400

    if phone and len(phone) > 15:
        return jsonify({
            "message": "Phone number is too long"
        }), 400

    if len(password) < 8:
        return jsonify({
            "message": "Password must contain at least 8 characters"
        }), 400

    if Admin.query.filter_by(login_id=login_id).first():
        return jsonify({
            "message": "Admin login ID already exists"
        }), 409

    if Admin.query.filter_by(email=email).first():
        return jsonify({
            "message": "Admin email already exists"
        }), 409

    admin = Admin(
        login_id=login_id,
        name=name,
        email=email,
        phone=phone,
        password_hash=generate_password_hash(password, method="pbkdf2:sha256")
    )

    try:
        db.session.add(admin)
        db.session.commit()

    except IntegrityError:
        db.session.rollback()
        return jsonify({
            "message": "Admin login ID or email already exists"
        }), 409

    return jsonify({
        "message": "Admin created successfully",
        "admin": admin_to_dict(admin)
    }), 201


# --------------------------------------------------
# Remove Admin
# --------------------------------------------------

@admin_bp.route("/admins/<int:admin_id>", methods=["DELETE"])
@role_required("admin")
def remove_admin(admin_id):
    admin = db.session.get(Admin, admin_id)

    if not admin:
        return jsonify({
            "message": "Admin not found"
        }), 404

    if admin.login_id == session["login_id"]:
        return jsonify({
            "message": "You cannot delete your own account"
        }), 403

    db.session.delete(admin)
    db.session.commit()

    return jsonify({
        "message": "Admin removed successfully"
    }), 200


# --------------------------------------------------
# List Teaching Assistants
# --------------------------------------------------

@admin_bp.route("/tas", methods=["GET"])
@role_required("admin")
def get_tas():
    tas = TA.query.order_by(TA.roll_no).all()

    return jsonify({
        "tas": [ta_to_dict(ta) for ta in tas],
        "total": len(tas)
    }), 200


# --------------------------------------------------
# Add Teaching Assistant
# --------------------------------------------------

@admin_bp.route("/tas", methods=["POST"])
@role_required("admin")
def add_ta():
    data = get_json_data()

    if data is None:
        return jsonify({
            "message": "Invalid JSON request"
        }), 400

    roll_no = required_string(data, "roll_no").upper()
    name = required_string(data, "name")
    email = required_string(data, "email").lower()
    phone = required_string(data, "phone") or None
    course_code = required_string(data, "course_code").upper() or None
    password = data.get("password")

    if (
        not roll_no
        or not name
        or not email
        or not isinstance(password, str)
        or not password
    ):
        return jsonify({
            "message": "Roll number, name, email and password are required"
        }), 400

    if len(roll_no) > 20 or len(name) > 100 or len(email) > 120:
        return jsonify({
            "message": "One or more fields exceed the allowed length"
        }), 400

    if phone and len(phone) > 15:
        return jsonify({
            "message": "Phone number is too long"
        }), 400

    if len(password) < 8:
        return jsonify({
            "message": "Password must contain at least 8 characters"
        }), 400

    if TA.query.filter_by(roll_no=roll_no).first():
        return jsonify({
            "message": "TA already exists"
        }), 409

    if TA.query.filter_by(email=email).first():
        return jsonify({
            "message": "TA email already exists"
        }), 409

    if course_code and not db.session.get(Course, course_code):
        return jsonify({
            "message": "Course not found"
        }), 404

    student = db.session.get(Student, roll_no)

    if student is None:
        if Student.query.filter_by(email=email).first():
            return jsonify({
                "message": "Student email already exists"
            }), 409

        student = Student(
            roll_no=roll_no,
            name=name,
            email=email,
            phone=phone,
            password_hash=generate_password_hash(password, method="pbkdf2:sha256")
        )

        db.session.add(student)

    ta = TA(
        roll_no=roll_no,
        name=name,
        email=email,
        phone=phone,
        password_hash=generate_password_hash(password, method="pbkdf2:sha256"),
        course_code=course_code
    )

    try:
        db.session.add(ta)
        db.session.commit()

    except IntegrityError:
        db.session.rollback()
        return jsonify({
            "message": "TA could not be created due to duplicate or invalid data"
        }), 409

    return jsonify({
        "message": "TA created successfully",
        "ta": ta_to_dict(ta)
    }), 201


# --------------------------------------------------
# Remove Teaching Assistant
# --------------------------------------------------

@admin_bp.route("/tas/<string:roll_no>", methods=["DELETE"])
@role_required("admin")
def remove_ta(roll_no):
    ta = db.session.get(TA, roll_no.upper())

    if not ta:
        return jsonify({
            "message": "TA not found"
        }), 404

    db.session.delete(ta)
    db.session.commit()

    return jsonify({
        "message": "TA removed successfully"
    }), 200


# --------------------------------------------------
# View All Students / Filter by Level
# --------------------------------------------------

@admin_bp.route("/students", methods=["GET"])
@role_required("admin")
def get_students():
    level = request.args.get("level", "").strip().upper()

    if level and level not in ("F", "D"):
        return jsonify({
            "message": "Invalid level. Use F or D"
        }), 400

    query = Student.query

    if level:
        query = query.filter_by(level=level)

    students = query.order_by(Student.roll_no).all()

    return jsonify({
        "students": [
            student_to_dict(student)
            for student in students
        ],
        "total": len(students)
    }), 200


# --------------------------------------------------
# View At-Risk Students
# --------------------------------------------------

@admin_bp.route("/students/at-risk", methods=["GET"])
@role_required("admin")
def get_at_risk_students():
    students = Student.query.order_by(
        Student.roll_no
    ).all()

    at_risk_students = [
        student
        for student in students
        if get_student_risk_info(student)["risk_level"] == "High"
    ]

    return jsonify({
        "students": [
            student_to_dict(student)
            for student in at_risk_students
        ],
        "total": len(at_risk_students)
    }), 200


# --------------------------------------------------
# View Individual Student
# --------------------------------------------------

@admin_bp.route("/students/<string:roll_no>", methods=["GET"])
@role_required("admin")
def get_student_details(roll_no):
    student = db.session.get(
        Student,
        roll_no.upper()
    )

    if not student:
        return jsonify({
            "message": "Student not found"
        }), 404

    progress = db.session.get(
        StudentProgress,
        student.roll_no
    )

    result = student_to_dict(student)
    result["progress"] = None

    if progress:
        result["progress"] = {
            "courses": [
                code for code in [
                    progress.t1c1,
                    progress.t1c2,
                    progress.t1c3,
                    progress.t1c4
                ]
                if code is not None
            ],
            "projects": [
                code for code in [
                    progress.t1p1,
                    progress.t1p2,
                    progress.t1p3,
                    progress.t1p4
                ]
                if code is not None
            ]
        }

    return jsonify(result), 200


# --------------------------------------------------
# Change Admin Password
# --------------------------------------------------

@admin_bp.route("/change-password", methods=["PUT"])
@role_required("admin")
def change_admin_password():
    data = get_json_data()

    if data is None:
        return jsonify({
            "message": "Invalid JSON request"
        }), 400

    current_password = data.get("current_password")
    new_password = data.get("new_password")

    if (
        not isinstance(current_password, str)
        or not isinstance(new_password, str)
        or not current_password
        or not new_password
    ):
        return jsonify({
            "message": "Current and new passwords are required"
        }), 400

    admin = Admin.query.filter_by(
        login_id=session["login_id"]
    ).first()

    if not check_password_hash(
        admin.password_hash,
        current_password
    ):
        return jsonify({
            "message": "Current password is incorrect"
        }), 401

    if len(new_password) < 8:
        return jsonify({
            "message": "New password must contain at least 8 characters"
        }), 400

    if check_password_hash(
        admin.password_hash,
        new_password
    ):
        return jsonify({
            "message": "New password must be different"
        }), 400

    admin.password_hash = generate_password_hash(
        new_password, method="pbkdf2:sha256"
    )

    db.session.commit()
    session.clear()

    return jsonify({
        "message": "Password changed successfully. Please log in again"
    }), 200
