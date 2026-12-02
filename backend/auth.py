import re
from functools import wraps

from flask import Blueprint, jsonify, request, session
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from werkzeug.security import check_password_hash, generate_password_hash

from models import db, Admin, Student, TA


auth_bp = Blueprint("auth", __name__)


def find_user(role, login_id):
    if role == "admin":
        return Admin.query.filter_by(login_id=login_id).first()

    if role == "student":
        return db.session.get(Student, login_id)

    if role == "ta":
        return db.session.get(TA, login_id)

    return None


def get_authenticated_user():
    login_id = session.get("login_id")
    role = session.get("role")

    if not login_id or not role:
        return None

    user = find_user(role, login_id)

    if not user:
        session.clear()
        return None

    if role == "ta" and user.status != "Active":
        session.clear()
        return None

    return user


def role_required(*allowed_roles):
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            user = get_authenticated_user()

            if not user:
                return jsonify({
                    "message": "Not authenticated"
                }), 401

            if session.get("role") not in allowed_roles:
                return jsonify({
                    "message": "Access denied"
                }), 403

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

    role = data.get("role")
    login_id = data.get("login_id")
    password = data.get("password")

    if not all(
        isinstance(value, str) and value.strip()
        for value in (role, login_id, password)
    ):
        return jsonify({
            "message": "All fields are required"
        }), 400

    role = role.strip().lower()
    login_id = login_id.strip().upper()

    role = {
        "administrator": "admin",
        "teaching assistant": "ta"
    }.get(role, role)

    if role not in ("admin", "student", "ta"):
        return jsonify({
            "message": "Invalid role"
        }), 400

    if len(login_id) > 20 or len(password) > 256:
        return jsonify({
            "message": "Invalid login ID or password"
        }), 401

    user = find_user(role, login_id)

    if not user or not check_password_hash(
        user.password_hash, password
    ):
        return jsonify({
            "message": "Invalid login ID or password"
        }), 401

    if role == "ta" and user.status != "Active":
        return jsonify({
            "message": "TA account is inactive"
        }), 403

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

    role = data.get("role", "student")

    if not isinstance(role, str) or role.strip().lower() != "student":
        return jsonify({
            "message": "Only students can self-register"
        }), 403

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

    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        return jsonify({
            "message": "Invalid email address"
        }), 400

    if len(phone) > 15:
        return jsonify({
            "message": "Phone number must not exceed 15 characters"
        }), 400

    if not re.fullmatch(r"\+?[0-9]+", phone):
        return jsonify({
            "message": "Invalid phone number"
        }), 400

    if len(password) < 8 or len(password) > 256:
        return jsonify({
            "message": "Password must contain 8 to 256 characters"
        }), 400

    try:
        if db.session.get(Student, roll_no):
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
            password_hash=generate_password_hash(
                password, method="pbkdf2:sha256"
            ),
            level="F",
            risk="Insufficient data",
            courses_completed=0,
            projects_completed=0
        )

        db.session.add(student)
        db.session.commit()

    except IntegrityError:
        db.session.rollback()

        return jsonify({
            "message": "Student account already exists"
        }), 409

    except SQLAlchemyError:
        db.session.rollback()

        return jsonify({
            "message": "Unable to register student"
        }), 500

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
@role_required("admin", "student", "ta")
def current_user():
    user = get_authenticated_user()

    return jsonify({
        "login_id": session["login_id"],
        "role": session["role"],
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

    if not all(
        isinstance(value, str) and value
        for value in (current_password, new_password)
    ):
        return jsonify({
            "message": "Current and new passwords are required"
        }), 400

    if len(new_password) < 8 or len(new_password) > 256:
        return jsonify({
            "message": "New password must contain 8 to 256 characters"
        }), 400

    user = get_authenticated_user()

    if not check_password_hash(
        user.password_hash, current_password
    ):
        return jsonify({
            "message": "Current password is incorrect"
        }), 401

    if check_password_hash(user.password_hash, new_password):
        return jsonify({
            "message": "New password must be different"
        }), 400

    try:
        user.password_hash = generate_password_hash(
            new_password, method="pbkdf2:sha256"
        )

        db.session.commit()

    except SQLAlchemyError:
        db.session.rollback()

        return jsonify({
            "message": "Unable to change password"
        }), 500

    return jsonify({
        "message": "Password changed successfully"
    }), 200