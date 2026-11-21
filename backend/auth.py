
from flask import Blueprint, request, jsonify, session
from werkzeug.security import check_password_hash
from models import Admin, Student, TA
from functools import wraps

auth_bp = Blueprint("auth", __name__)


@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({"message": "Invalid JSON request"}), 400

    role = str(data.get("role", "")).strip().lower()
    login_id = str(data.get("login_id", "")).strip().upper()
    password = data.get("password")

    if not role or not login_id or not isinstance(password, str) or not password:
        return jsonify({"message": "All fields are required"}), 400

    if role in ("admin", "administrator"):
        user = Admin.query.filter_by(login_id=login_id).first()
        role = "admin"

    elif role in ("student",):
        user = Student.query.filter_by(roll_no=login_id).first()

    elif role in ("ta", "teaching assistant"):
        user = TA.query.filter_by(roll_no=login_id).first()
        role = "ta"

    else:
        return jsonify({"message": "Invalid role"}), 400

    if not user or not check_password_hash(user.password_hash, password):
        return jsonify({"message": "Invalid login ID or password"}), 401


    session.clear()
    session["login_id"] = login_id
    session["role"] = role

    return jsonify({
        "message": "Login successful",
        "role": role,
        "login_id": login_id,
        "name": user.name
    }), 200



@auth_bp.route("/me", methods=["GET"])
def current_user():
    login_id = session.get("login_id")
    role = session.get("role")

    if not login_id or not role:
        return jsonify({"message": "Not authenticated"}), 401

    if role == "admin":
        user = Admin.query.filter_by(login_id=login_id).first()
    elif role == "student":
        user = Student.query.filter_by(roll_no=login_id).first()
    elif role == "ta":
        user = TA.query.filter_by(roll_no=login_id).first()
    else:
        user = None

    if not user:
        session.clear()
        return jsonify({"message": "Not authenticated"}), 401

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



def role_required(*allowed_roles):
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            login_id = session.get("login_id")
            role = session.get("role")

            if not login_id or not role:
                return jsonify({"message": "Not authenticated"}), 401

            if role not in allowed_roles:
                return jsonify({"message": "Access denied"}), 403

            if role == "admin":
                user = Admin.query.filter_by(login_id=login_id).first()
            elif role == "student":
                user = Student.query.filter_by(roll_no=login_id).first()
            elif role == "ta":
                user = TA.query.filter_by(roll_no=login_id).first()
            else:
                user = None

            if not user:
                session.clear()
                return jsonify({"message": "Not authenticated"}), 401

            return func(*args, **kwargs)

        return wrapper
    return decorator
