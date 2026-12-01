
from functools import wraps

from flask import Blueprint, jsonify, request, session
from sqlalchemy.exc import IntegrityError
from werkzeug.security import check_password_hash, generate_password_hash

from models import db, Admin, Student, TA


auth_bp = Blueprint("auth", __name__)


def get_authenticated_user():
    login_id = session.get("login_id")
    role = session.get("role")

    if not login_id or not role:
        return None

    if role == "admin":
        return Admin.query.filter_by(login_id=login_id).first()

    if role == "student":
        return Student.query.filter_by(roll_no=login_id).first()

    if role == "ta":
        return TA.query.filter_by(roll_no=login_id).first()

    return None


def role_required(*allowed_roles):
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            login_id = session.get("login_id")
            role = session.get("role")

            if not login_id or not role:
                return jsonify({
                    "message": "Not authenticated"
                }), 401

            if role not in allowed_roles:
                return jsonify({
                    "message": "Access denied"
                }), 403

            user = get_authenticated_user()

            if not user:
                session.clear()
                return jsonify({
                    "message": "Not authenticated"
                }), 401

            return func(*args, **kwargs)

        return wrapper

    return decorator


@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "message": "Invalid JSON request"
        }), 400

    role = str(data.get("role", "")).strip().lower()
    login_id = str(data.get("login_id", "")).strip().upper()
    password = data.get("password")

    if (
        not role
        or not login_id
        or not isinstance(password, str)
        or not password
    ):
        return jsonify({
            "message": "All fields are required"
        }), 400

    if role in ("admin", "administrator"):
        user = Admin.query.filter_by(login_id=login_id).first()
        role = "admin"

    elif role == "student":
        user = Student.query.filter_by(roll_no=login_id).first()

    elif role in ("ta", "teaching assistant"):
        user = TA.query.filter_by(roll_no=login_id).first()
        role = "ta"

    else:
        return jsonify({
            "message": "Invalid role"
        }), 400

    if not user or not check_password_hash(user.password_hash, password):
        return jsonify({
            "message": "Invalid login ID or password"
        }), 401

    session.clear()
    session["login_id"] = login_id
    session["role"] = role

    return jsonify({
        "message": "Login successful",
        "role": role,
        "login_id": login_id,
        "name": user.name
    }), 200


@auth_bp.route("/register", methods=["POST"])
def register_student():
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "message": "Invalid JSON request"
        }), 400

    required_fields = [
        "roll_no",
        "name",
        "email",
        "phone",
        "password"
    ]

    for field in required_fields:
        value = data.get(field)

        if not isinstance(value, str) or not value.strip():
            return jsonify({
                "message": f"{field} is required"
            }), 400

    roll_no = data["roll_no"].strip().upper()
    name = data["name"].strip()
    email = data["email"].strip().lower()
    phone = data["phone"].strip()
    password = data["password"]

    if len(roll_no) > 20:
        return jsonify({
            "message": "Roll number must not exceed 20 characters"
        }), 400

    if len(name) > 100:
        return jsonify({
            "message": "Name must not exceed 100 characters"
        }), 400

    if len(email) > 120:
        return jsonify({
            "message": "Email must not exceed 120 characters"
        }), 400

    if len(phone) > 20:
        return jsonify({
            "message": "Phone number must not exceed 20 characters"
        }), 400

    if len(password) < 8:
        return jsonify({
            "message": "Password must contain at least 8 characters"
        }), 400

    if (
        email.count("@") != 1
        or not email.split("@")[0]
        or "." not in email.split("@")[1]
    ):
        return jsonify({
            "message": "Invalid email address"
        }), 400

    if Student.query.filter_by(roll_no=roll_no).first():
        return jsonify({
            "message": "Roll number already registered"
        }), 409

    if Student.query.filter_by(email=email).first():
        return jsonify({
            "message": "Email already registered"
        }), 409

    student = Student(
        roll_no=roll_no,
        name=name,
        email=email,
        phone=phone,
        password_hash=generate_password_hash(password, method="pbkdf2:sha256"),
        level="F",
        risk=None,
        courses_completed=0,
        projects_completed=0
    )

    try:
        db.session.add(student)
        db.session.commit()

    except IntegrityError:
        db.session.rollback()
        return jsonify({
            "message": "Student account already exists"
        }), 409

    return jsonify({
        "message": "Student registered successfully",
        "student": {
            "roll_no": student.roll_no,
            "name": student.name,
            "email": student.email,
            "level": student.level
        }
    }), 201


@auth_bp.route("/me", methods=["GET"])
def current_user():
    login_id = session.get("login_id")
    role = session.get("role")

    if not login_id or not role:
        return jsonify({
            "message": "Not authenticated"
        }), 401

    user = get_authenticated_user()

    if not user:
        session.clear()
        return jsonify({
            "message": "Not authenticated"
        }), 401

    return jsonify({
        "login_id": login_id,
        "role": role,
        "name": user.name
    }), 200


@auth_bp.route("/logout", methods=["POST"])
def logout():
    session.clear()

    return jsonify({
        "message": "Logout successful"
    }), 200


@auth_bp.route("/change-password", methods=["PUT"])
@role_required("admin", "student", "ta")
def change_password():
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "message": "Invalid JSON request"
        }), 400

    current_password = data.get("current_password")
    new_password = data.get("new_password")

    if (
        not isinstance(current_password, str)
        or not current_password
        or not isinstance(new_password, str)
        or not new_password
    ):
        return jsonify({
            "message": "Current and new passwords are required"
        }), 400

    if len(new_password) < 8:
        return jsonify({
            "message": "New password must contain at least 8 characters"
        }), 400

    user = get_authenticated_user()

    if not check_password_hash(user.password_hash, current_password):
        return jsonify({
            "message": "Current password is incorrect"
        }), 401

    if check_password_hash(user.password_hash, new_password):
        return jsonify({
            "message": "New password must be different"
        }), 400

    user.password_hash = generate_password_hash(new_password, method="pbkdf2:sha256")
    db.session.commit()

    return jsonify({
        "message": "Password changed successfully"
    }), 200
