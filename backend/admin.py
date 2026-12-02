import re

from flask import Blueprint, request, jsonify, session
from werkzeug.security import generate_password_hash
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from models import (
    db,
    Admin,
    Student,
    TA,
    Course,
    Project,
    AcademicTerm,
    StudentProgress,
    CourseEnrollment,
    ProjectEnrollment,
    TACourseAssignment,
    TAProjectAssignment,
    SupportHistory,
    Quiz,
    QuizAttempt,
    AuditLog
)

from auth import (
    role_required,
    get_authenticated_user,
    change_password
)

from risk import get_student_risk_info

from student import (
    student_to_dict,
    course_to_dict,
    project_to_dict,
    get_current_term_record,
    get_completed_courses,
    get_completed_projects,
    get_remaining_courses,
    get_remaining_projects,
    get_course_progress,
    get_project_progress,
    get_selected_courses_and_projects,
    get_notifications,
    format_date
)

from ta import support_to_dict

admin_bp = Blueprint("admin", __name__)


def admin_to_dict(admin):
    return {
        "admin_id": admin.admin_id,
        "login_id": admin.login_id,
        "name": admin.name,
        "email": admin.email,
        "phone": admin.phone
    }


def ta_to_dict(ta):
    term = get_current_term_record()

    courses = []
    projects = []

    if term:
        courses = TACourseAssignment.query.filter_by(
            ta_id=ta.roll_no,
            term_id=term.term_id,
            is_active=True
        ).all()

        projects = TAProjectAssignment.query.filter_by(
            ta_id=ta.roll_no,
            term_id=term.term_id,
            is_active=True
        ).all()

    return {
        "roll_no": ta.roll_no,
        "ta_id": ta.roll_no,
        "name": ta.name,
        "email": ta.email,
        "phone": ta.phone,
        "status": ta.status,
        "course_code": (
            courses[0].course_code if courses else None
        ),
        "assigned_course_codes": [
            record.course_code for record in courses
        ],
        "assigned_project_codes": [
            record.project_code for record in projects
        ]
    }


def get_json_data():
    data = request.get_json(silent=True)
    return data if isinstance(data, dict) else None


def required_string(data, field):
    value = data.get(field)
    return value.strip() if isinstance(value, str) else ""


def validate_account(data, id_field):
    identifier = required_string(data, id_field)
    name = required_string(data, "name")
    email = required_string(data, "email")
    phone = required_string(data, "phone")
    password = data.get("password")

    if not identifier or not name or not email:
        return "ID, name and email are required"

    if len(identifier) > 20 or len(name) > 100 or len(email) > 120:
        return "One or more fields exceed the allowed length"

    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        return "Invalid email address"

    if phone and (
        len(phone) > 15
        or not re.fullmatch(r"\+?[0-9]+", phone)
    ):
        return "Invalid phone number"

    if not isinstance(password, str) or not 8 <= len(password) <= 256:
        return "Password must contain 8 to 256 characters"

    return None


def add_audit_log(
    action,
    entity_type,
    entity_id,
    description,
    old_values=None,
    new_values=None
):
    actor = get_authenticated_user()

    record = AuditLog(
        actor_admin_id=actor.admin_id,
        actor_login_id=actor.login_id,
        actor_name=actor.name,
        action=action,
        entity_type=entity_type,
        entity_id=str(entity_id),
        description=description,
        old_values=old_values,
        new_values=new_values
    )

    db.session.add(record)


def commit_changes():
    try:
        db.session.commit()
        return None

    except IntegrityError:
        db.session.rollback()
        return jsonify({
            "message": "Duplicate or invalid data"
        }), 409

    except SQLAlchemyError:
        db.session.rollback()
        return jsonify({
            "message": "Database operation failed"
        }), 500


def get_risk_summary(students):
    result = {
        "Low": 0,
        "Medium": 0,
        "High": 0,
        "Insufficient data": 0
    }

    for student in students:
        risk = get_student_risk_info(student)["risk_level"]
        result[risk] = result.get(risk, 0) + 1

    return result


def get_course_students(course_code):
    term = get_current_term_record()

    if not term:
        return []

    records = CourseEnrollment.query.filter_by(
        course_code=course_code,
        term_id=term.term_id,
        status="Enrolled"
    ).all()

    roll_numbers = {
        record.roll_no for record in records
    }

    return Student.query.filter(
        Student.roll_no.in_(roll_numbers)
    ).all()


def get_project_students(project_code):
    term = get_current_term_record()

    if not term:
        return []

    records = ProjectEnrollment.query.filter_by(
        project_code=project_code,
        term_id=term.term_id,
        status="Enrolled"
    ).all()

    roll_numbers = {
        record.roll_no for record in records
    }

    return Student.query.filter(
        Student.roll_no.in_(roll_numbers)
    ).all()


def get_course_tas(course_code):
    term = get_current_term_record()

    if not term:
        return []

    records = TACourseAssignment.query.filter_by(
        course_code=course_code,
        term_id=term.term_id,
        is_active=True
    ).all()

    tas = TA.query.filter(
        TA.roll_no.in_([record.ta_id for record in records]),
        TA.status == "Active"
    ).all()

    return [ta_to_dict(ta) for ta in tas]


def get_project_tas(project_code):
    term = get_current_term_record()

    if not term:
        return []

    records = TAProjectAssignment.query.filter_by(
        project_code=project_code,
        term_id=term.term_id,
        is_active=True
    ).all()

    tas = TA.query.filter(
        TA.roll_no.in_([record.ta_id for record in records]),
        TA.status == "Active"
    ).all()

    return [ta_to_dict(ta) for ta in tas]


def course_summary(course):
    students = get_course_students(course.course_code)
    tas = get_course_tas(course.course_code)
    risk = get_risk_summary(students)

    return {
        **course_to_dict(course),
        "student_count": len(students),
        "ta_count": len(tas),
        "assigned_tas": tas,
        "high_risk_students": risk["High"],
        "risk_summary": risk
    }


def project_summary(project):
    students = get_project_students(project.project_code)
    tas = get_project_tas(project.project_code)
    risk = get_risk_summary(students)

    return {
        **project_to_dict(project),
        "student_count": len(students),
        "ta_count": len(tas),
        "assigned_tas": tas,
        "high_risk_students": risk["High"],
        "risk_summary": risk
    }


def parse_assignments(data):
    result = {}

    for plural, singular, model in [
        ("course_codes", "course_code", Course),
        ("project_codes", "project_code", Project)
    ]:
        if plural in data:
            values = data[plural]

        elif singular in data:
            value = data[singular]
            values = [value] if value else []

        else:
            continue

        if not isinstance(values, list):
            raise ValueError(f"Invalid {plural}")

        if any(
            not isinstance(value, str) or not value.strip()
            for value in values
        ):
            raise ValueError(f"Invalid {plural}")

        codes = list(dict.fromkeys(
            value.strip().upper() for value in values
        ))

        for code in codes:
            if not db.session.get(model, code):
                raise ValueError(f"Invalid assignment code: {code}")

        result[plural] = codes

    return result


def update_assignments(ta, assignments, term):
    for key, model, field in [
        ("course_codes", TACourseAssignment, "course_code"),
        ("project_codes", TAProjectAssignment, "project_code")
    ]:
        if key not in assignments:
            continue

        codes = assignments[key]

        records = model.query.filter_by(
            ta_id=ta.roll_no,
            term_id=term.term_id
        ).all()

        existing = {
            getattr(record, field): record
            for record in records
        }

        for code, record in existing.items():
            record.is_active = code in codes

        for code in codes:
            if code not in existing:
                db.session.add(model(
                    ta_id=ta.roll_no,
                    term_id=term.term_id,
                    is_active=True,
                    **{field: code}
                ))

    if "course_codes" in assignments:
        codes = assignments["course_codes"]
        ta.course_code = codes[0] if codes else None

    db.session.flush()


@admin_bp.route("/profile", methods=["GET"])
@role_required("admin")
def get_admin_profile():
    return jsonify(
        admin_to_dict(get_authenticated_user())
    ), 200


@admin_bp.route("/dashboard", methods=["GET"])
@role_required("admin")
def admin_dashboard():
    students = Student.query.all()
    risk = get_risk_summary(students)

    courses = Course.query.order_by(
        Course.course_code
    ).all()

    return jsonify({
        "total_students": len(students),
        "high_risk_students": risk["High"],
        "medium_risk_students": risk["Medium"],
        "low_risk_students": risk["Low"],
        "insufficient_data_students": risk["Insufficient data"],
        "total_tas": TA.query.count(),
        "active_tas": TA.query.filter_by(
            status="Active"
        ).count(),
        "total_admins": Admin.query.count(),
        "total_courses": len(courses),
        "total_projects": Project.query.count(),
        "risk_summary": risk,
        "course_risk_snapshot": [
            course_summary(course) for course in courses
        ]
    }), 200


@admin_bp.route("/admins", methods=["GET"])
@role_required("admin")
def get_admins():
    admins = Admin.query.order_by(Admin.admin_id).all()

    return jsonify({
        "admins": [admin_to_dict(admin) for admin in admins],
        "total": len(admins)
    }), 200


@admin_bp.route("/admins", methods=["POST"])
@role_required("admin")
def add_admin():
    data = get_json_data()

    if data is None:
        return jsonify({"message": "Invalid JSON request"}), 400

    error = validate_account(data, "login_id")

    if error:
        return jsonify({"message": error}), 400

    login_id = required_string(data, "login_id").upper()
    email = required_string(data, "email").lower()

    if Admin.query.filter_by(login_id=login_id).first():
        return jsonify({"message": "Admin already exists"}), 409

    if Admin.query.filter_by(email=email).first():
        return jsonify({"message": "Email already exists"}), 409

    admin = Admin(
        login_id=login_id,
        name=required_string(data, "name"),
        email=email,
        phone=required_string(data, "phone") or None,
        password_hash=generate_password_hash(
            data["password"], method="pbkdf2:sha256"
        )
    )

    try:
        db.session.add(admin)
        db.session.flush()

        add_audit_log(
            "CREATE",
            "Admin",
            admin.admin_id,
            "Admin account created",
            new_values=admin_to_dict(admin)
        )

    except IntegrityError:
        db.session.rollback()
        return jsonify({"message": "Admin already exists"}), 409

    error = commit_changes()

    if error:
        return error

    return jsonify({
        "message": "Admin created successfully",
        "admin": admin_to_dict(admin)
    }), 201


@admin_bp.route("/admins/<int:admin_id>", methods=["DELETE"])
@role_required("admin")
def remove_admin(admin_id):
    admins = Admin.query.order_by(
        Admin.admin_id
    ).with_for_update().all()

    admin = next(
        (item for item in admins if item.admin_id == admin_id),
        None
    )

    if not admin:
        return jsonify({"message": "Admin not found"}), 404

    if len(admins) <= 1:
        return jsonify({
            "message": "Cannot remove the last Admin"
        }), 403

    if admin.login_id == session["login_id"]:
        return jsonify({
            "message": "You cannot delete your own account"
        }), 403

    add_audit_log(
        "DELETE",
        "Admin",
        admin.admin_id,
        "Admin account removed",
        old_values=admin_to_dict(admin)
    )

    AuditLog.query.filter_by(
        actor_admin_id=admin_id
    ).update({"actor_admin_id": None})

    Quiz.query.filter_by(
        created_by=admin_id
    ).update({"created_by": None})

    db.session.delete(admin)

    error = commit_changes()

    if error:
        return error

    return jsonify({
        "message": "Admin removed successfully"
    }), 200


@admin_bp.route("/tas", methods=["GET"])
@role_required("admin")
def get_tas():
    tas = TA.query.order_by(TA.roll_no).all()

    status = request.args.get("status", "").strip().lower()
    search = request.args.get("search", "").strip().lower()

    if status:
        tas = [
            ta for ta in tas
            if ta.status.lower() == status
        ]

    if search:
        tas = [
            ta for ta in tas
            if any(
                search in (value or "").lower()
                for value in (ta.name, ta.roll_no, ta.email)
            )
        ]

    return jsonify({
        "tas": [ta_to_dict(ta) for ta in tas],
        "total": len(tas)
    }), 200


@admin_bp.route("/tas", methods=["POST"])
@role_required("admin")
def add_ta():
    data = get_json_data()

    if data is None:
        return jsonify({"message": "Invalid JSON request"}), 400

    if "roll_no" not in data:
        data["roll_no"] = data.get("ta_id")

    error = validate_account(data, "roll_no")

    if error:
        return jsonify({"message": error}), 400

    roll_no = required_string(data, "roll_no").upper()
    email = required_string(data, "email").lower()

    if db.session.get(TA, roll_no):
        return jsonify({"message": "TA already exists"}), 409

    if TA.query.filter_by(email=email).first():
        return jsonify({"message": "TA email already exists"}), 409

    student = db.session.get(Student, roll_no)

    if not student:
        return jsonify({
            "message": "TA must have an existing student record"
        }), 400

    try:
        assignments = parse_assignments(data)

    except ValueError as error:
        return jsonify({"message": str(error)}), 400

    if not any(assignments.values()):
        return jsonify({
            "message": "Assign at least one course or project"
        }), 400

    term = get_current_term_record()

    if not term:
        return jsonify({
            "message": "Current academic term is not configured"
        }), 409

    ta = TA(
        roll_no=roll_no,
        name=required_string(data, "name"),
        email=email,
        phone=required_string(data, "phone") or None,
        password_hash=generate_password_hash(
            data["password"], method="pbkdf2:sha256"
        ),
        status="Active"
    )

    try:
        db.session.add(ta)
        db.session.flush()

        update_assignments(ta, assignments, term)

        add_audit_log(
            "CREATE",
            "TA",
            ta.roll_no,
            "TA account and assignments created",
            new_values=ta_to_dict(ta)
        )

    except IntegrityError:
        db.session.rollback()
        return jsonify({"message": "Invalid or duplicate TA data"}), 409

    error = commit_changes()

    if error:
        return error

    return jsonify({
        "message": "TA created successfully",
        "ta": ta_to_dict(ta)
    }), 201


@admin_bp.route("/tas/<string:roll_no>", methods=["GET"])
@role_required("admin")
def get_ta_details(roll_no):
    ta = db.session.get(TA, roll_no.upper())

    if not ta:
        return jsonify({"message": "TA not found"}), 404

    return jsonify(ta_to_dict(ta)), 200


@admin_bp.route("/tas/<string:roll_no>", methods=["PUT"])
@role_required("admin")
def edit_ta(roll_no):
    ta = db.session.get(TA, roll_no.upper())

    if not ta:
        return jsonify({"message": "TA not found"}), 404

    data = get_json_data()

    if data is None:
        return jsonify({"message": "Invalid JSON request"}), 400

    old_values = ta_to_dict(ta)

    try:
        assignments = parse_assignments(data)

    except ValueError as error:
        return jsonify({"message": str(error)}), 400

    term = get_current_term_record()

    if assignments and not term:
        return jsonify({
            "message": "Current academic term is not configured"
        }), 409

    updates = {}

    for field, maximum in [
        ("name", 100),
        ("email", 120),
        ("phone", 15)
    ]:
        if field not in data:
            continue

        value = required_string(data, field)

        if len(value) > maximum:
            return jsonify({"message": f"Invalid {field}"}), 400

        if field != "phone" and not value:
            return jsonify({"message": f"{field} is required"}), 400

        if field == "email":
            value = value.lower()

            if not re.fullmatch(
                r"[^@\s]+@[^@\s]+\.[^@\s]+", value
            ):
                return jsonify({"message": "Invalid email"}), 400

        if field == "phone" and value:
            if not re.fullmatch(r"\+?[0-9]+", value):
                return jsonify({"message": "Invalid phone"}), 400

        updates[field] = value or None

    status = data.get("status", ta.status)

    if status not in ("Active", "Inactive"):
        return jsonify({"message": "Invalid TA status"}), 400

    if "password" in data:
        password = data["password"]

        if not isinstance(password, str) or not 8 <= len(password) <= 256:
            return jsonify({"message": "Invalid password"}), 400

        updates["password_hash"] = generate_password_hash(
            password, method="pbkdf2:sha256"
        )

    try:
        for field, value in updates.items():
            setattr(ta, field, value)

        ta.status = status

        if assignments:
            update_assignments(ta, assignments, term)

        db.session.flush()

        add_audit_log(
            "UPDATE",
            "TA",
            ta.roll_no,
            "TA account updated",
            old_values=old_values,
            new_values=ta_to_dict(ta)
        )

    except IntegrityError:
        db.session.rollback()
        return jsonify({"message": "Duplicate or invalid TA data"}), 409

    error = commit_changes()

    if error:
        return error

    return jsonify({
        "message": "TA updated successfully",
        "ta": ta_to_dict(ta)
    }), 200


@admin_bp.route("/tas/<string:roll_no>", methods=["DELETE"])
@role_required("admin")
def remove_ta(roll_no):
    ta = db.session.get(TA, roll_no.upper())

    if not ta:
        return jsonify({"message": "TA not found"}), 404

    old_values = ta_to_dict(ta)

    TACourseAssignment.query.filter_by(
        ta_id=ta.roll_no
    ).update({"is_active": False})

    TAProjectAssignment.query.filter_by(
        ta_id=ta.roll_no
    ).update({"is_active": False})

    ta.status = "Inactive"
    ta.course_code = None

    add_audit_log(
        "REMOVE",
        "TA",
        ta.roll_no,
        "TA account deactivated",
        old_values=old_values,
        new_values=ta_to_dict(ta)
    )

    error = commit_changes()

    if error:
        return error

    return jsonify({
        "message": "TA removed successfully"
    }), 200


@admin_bp.route("/students", methods=["GET"])
@role_required("admin")
def get_students():
    level = request.args.get("level", "").strip().upper()
    risk = request.args.get("risk", "").strip().lower()
    search = request.args.get("search", "").strip().lower()

    course_code = request.args.get(
        "course_code", ""
    ).strip().upper()

    project_code = request.args.get(
        "project_code", ""
    ).strip().upper()

    if level and level not in ("F", "D"):
        return jsonify({"message": "Invalid level"}), 400

    if risk and risk not in (
        "low", "medium", "high", "insufficient data"
    ):
        return jsonify({"message": "Invalid risk level"}), 400

    query = Student.query

    if level:
        query = query.filter_by(level=level)

    students = query.order_by(Student.roll_no).all()

    if course_code:
        roll_numbers = {
            student.roll_no
            for student in get_course_students(course_code)
        }

        students = [
            student for student in students
            if student.roll_no in roll_numbers
        ]

    if project_code:
        roll_numbers = {
            student.roll_no
            for student in get_project_students(project_code)
        }

        students = [
            student for student in students
            if student.roll_no in roll_numbers
        ]

    if search:
        students = [
            student for student in students
            if any(
                search in (value or "").lower()
                for value in (
                    student.name,
                    student.roll_no,
                    student.email
                )
            )
        ]

    results = [
        student_to_dict(student) for student in students
    ]

    if risk:
        results = [
            student for student in results
            if student["risk"].lower() == risk
        ]

    return jsonify({
        "students": results,
        "total": len(results)
    }), 200


@admin_bp.route("/students/at-risk", methods=["GET"])
@role_required("admin")
def get_at_risk_students():
    students = Student.query.order_by(Student.roll_no).all()

    results = [
        student_to_dict(student)
        for student in students
        if get_student_risk_info(student)["risk_level"] == "High"
    ]

    return jsonify({
        "students": results,
        "total": len(results)
    }), 200


@admin_bp.route("/students/<string:roll_no>", methods=["GET"])
@role_required("admin")
def get_student_details(roll_no):
    student = db.session.get(Student, roll_no.upper())

    if not student:
        return jsonify({"message": "Student not found"}), 404

    roll_no = student.roll_no

    selected = get_selected_courses_and_projects(roll_no)

    attempts = QuizAttempt.query.filter_by(
        roll_no=roll_no
    ).order_by(QuizAttempt.started_at.desc()).all()

    quiz_history = []

    for attempt in attempts:
        quiz = db.session.get(Quiz, attempt.quiz_id)

        quiz_history.append({
            "attempt_id": attempt.attempt_id,
            "quiz_id": attempt.quiz_id,
            "quiz_title": quiz.title if quiz else None,
            "score": attempt.score,
            "total_marks": attempt.total_marks,
            "status": attempt.status,
            "started_at": format_date(attempt.started_at),
            "submitted_at": format_date(attempt.submitted_at)
        })

    support_records = SupportHistory.query.filter_by(
        roll_no=roll_no
    ).order_by(SupportHistory.created_at.desc()).all()

    result = student_to_dict(student)

    result.update({
        "progress": {
            "courses": selected["selected_courses"],
            "projects": selected["selected_projects"],
            "course_progress": get_course_progress(roll_no),
            "project_progress": get_project_progress(roll_no)
        },
        "completed_courses": get_completed_courses(roll_no),
        "completed_projects": get_completed_projects(roll_no),
        "remaining_courses": get_remaining_courses(student),
        "remaining_projects": get_remaining_projects(student),
        "quiz_history": quiz_history,
        "notifications": get_notifications(roll_no),
        "support_history": [
            support_to_dict(record)
            for record in support_records
        ]
    })

    return jsonify(result), 200


@admin_bp.route("/courses", methods=["GET"])
@role_required("admin")
def get_courses():
    courses = Course.query.order_by(
        Course.course_code
    ).all()

    return jsonify({
        "courses": [
            course_summary(course) for course in courses
        ],
        "total": len(courses)
    }), 200


@admin_bp.route("/courses/<string:course_code>", methods=["GET"])
@role_required("admin")
def get_course_details(course_code):
    course = db.session.get(Course, course_code.upper())

    if not course:
        return jsonify({"message": "Course not found"}), 404

    result = course_summary(course)

    result["students"] = [
        student_to_dict(student)
        for student in get_course_students(course.course_code)
    ]

    return jsonify(result), 200


@admin_bp.route("/projects", methods=["GET"])
@role_required("admin")
def get_projects():
    projects = Project.query.order_by(
        Project.project_code
    ).all()

    return jsonify({
        "projects": [
            project_summary(project) for project in projects
        ],
        "total": len(projects)
    }), 200


@admin_bp.route("/projects/<string:project_code>", methods=["GET"])
@role_required("admin")
def get_project_details(project_code):
    project = db.session.get(Project, project_code.upper())

    if not project:
        return jsonify({"message": "Project not found"}), 404

    result = project_summary(project)

    result["students"] = [
        student_to_dict(student)
        for student in get_project_students(project.project_code)
    ]

    return jsonify(result), 200


@admin_bp.route("/audit-logs", methods=["GET"])
@role_required("admin")
def get_audit_logs():
    entity_type = request.args.get("entity_type", "").strip()
    action = request.args.get("action", "").strip().upper()

    query = AuditLog.query

    if entity_type:
        query = query.filter_by(entity_type=entity_type)

    if action:
        query = query.filter_by(action=action)

    records = query.order_by(
        AuditLog.created_at.desc(),
        AuditLog.log_id.desc()
    ).all()

    return jsonify({
        "audit_logs": [
            {
                "log_id": record.log_id,
                "actor_admin_id": record.actor_admin_id,
                "actor_login_id": record.actor_login_id,
                "actor_name": record.actor_name,
                "action": record.action,
                "entity_type": record.entity_type,
                "entity_id": record.entity_id,
                "description": record.description,
                "old_values": record.old_values,
                "new_values": record.new_values,
                "created_at": format_date(record.created_at)
            }
            for record in records
        ],
        "total": len(records)
    }), 200


@admin_bp.route("/change-password", methods=["PUT"])
@role_required("admin")
def change_admin_password():
    response, status = change_password()

    if status == 200:
        session.clear()

        return jsonify({
            "message": "Password changed successfully. Please log in again"
        }), 200

    return response, status