from flask import Blueprint, jsonify, request, session
from datetime import datetime, timezone

from auth import role_required
from models import (
    db,
    TA,
    Student,
    Course,
    Project,
    AcademicTerm,
    CourseEnrollment,
    ProjectEnrollment,
    TACourseAssignment,
    TAProjectAssignment,
    SupportHistory,
    utc_now
)
from risk import get_student_risk_info, get_student_completion_counts
from student import (
    get_current_term_record,
    course_to_dict,
    project_to_dict,
    course_enrollment_to_dict,
    project_enrollment_to_dict,
    format_date
)


ta_bp = Blueprint("ta", __name__)


def get_current_ta():
    return db.session.get(TA, session["login_id"])


def get_course_assignments(ta):
    term = get_current_term_record()

    if not term:
        return []

    return TACourseAssignment.query.filter_by(
        ta_id=ta.roll_no,
        term_id=term.term_id,
        is_active=True
    ).all()


def get_project_assignments(ta):
    term = get_current_term_record()

    if not term:
        return []

    return TAProjectAssignment.query.filter_by(
        ta_id=ta.roll_no,
        term_id=term.term_id,
        is_active=True
    ).all()


def get_assigned_course_enrollments(ta, roll_no=None):
    records = []

    for assignment in get_course_assignments(ta):
        query = CourseEnrollment.query.filter_by(
            course_code=assignment.course_code,
            term_id=assignment.term_id,
            status="Enrolled"
        )

        if roll_no:
            query = query.filter_by(roll_no=roll_no)

        records.extend(query.all())

    return records


def get_assigned_project_enrollments(ta, roll_no=None):
    records = []

    for assignment in get_project_assignments(ta):
        query = ProjectEnrollment.query.filter_by(
            project_code=assignment.project_code,
            term_id=assignment.term_id,
            status="Enrolled"
        )

        if roll_no:
            query = query.filter_by(roll_no=roll_no)

        records.extend(query.all())

    return records


def get_assigned_students(ta):
    roll_numbers = {
        record.roll_no
        for record in get_assigned_course_enrollments(ta)
    }

    roll_numbers.update(
        record.roll_no
        for record in get_assigned_project_enrollments(ta)
    )

    if not roll_numbers:
        return []

    return Student.query.filter(
        Student.roll_no.in_(roll_numbers)
    ).order_by(Student.roll_no).all()


def get_authorized_student(ta, roll_no):
    roll_no = roll_no.strip().upper()

    courses = get_assigned_course_enrollments(ta, roll_no)
    projects = get_assigned_project_enrollments(ta, roll_no)

    if not courses and not projects:
        return None

    return db.session.get(Student, roll_no)


def student_to_dict(student):
    risk_info = get_student_risk_info(student)
    courses_completed, projects_completed = get_student_completion_counts(student)

    return {
        "roll_no": student.roll_no,
        "name": student.name,
        "email": student.email,
        "phone": student.phone,
        "level": student.level,
        "admission_term": student.admission_term,
        "level_start_term": student.level_start_term,
        "risk": risk_info["risk_level"],
        "risk_information": risk_info,
        "courses_completed": courses_completed or 0,
        "projects_completed":  projects_completed or 0
    }


def get_student_progress(ta, roll_no):
    courses = [
        course_enrollment_to_dict(record)
        for record in get_assigned_course_enrollments(
            ta, roll_no
        )
    ]

    projects = [
        project_enrollment_to_dict(record)
        for record in get_assigned_project_enrollments(
            ta, roll_no
        )
    ]

    return {
        "selected_courses": [
            course["course_code"] for course in courses
        ],
        "selected_projects": [
            project["project_code"] for project in projects
        ],
        "assigned_course_progress": (
            courses[0] if courses else None
        ),
        "assigned_courses": courses,
        "assigned_projects": projects
    }


def support_to_dict(record):
    return {
        "support_id": record.support_id,
        "roll_no": record.roll_no,
        "ta_id": record.ta_id,
        "ta_name": record.ta_name,
        "course_enrollment_id": record.course_enrollment_id,
        "project_enrollment_id": record.project_enrollment_id,
        "issue": record.issue,
        "action_taken": record.action_taken,
        "recommendation": record.recommendation,
        "status": record.status,
        "created_at": format_date(record.created_at),
        "follow_up_at": format_date(record.follow_up_at),
        "resolved_at": format_date(record.resolved_at)
    }


def get_authorized_support_records(ta, roll_no):
    course_ids = {
        record.enrollment_id
        for record in get_assigned_course_enrollments(
            ta, roll_no
        )
    }

    project_ids = {
        record.enrollment_id
        for record in get_assigned_project_enrollments(
            ta, roll_no
        )
    }

    records = SupportHistory.query.filter_by(
        roll_no=roll_no
    ).order_by(SupportHistory.created_at.desc()).all()

    return [
        record for record in records
        if record.course_enrollment_id in course_ids
        or record.project_enrollment_id in project_ids
    ]

def parse_follow_up(value):
    if value is None:
        return None

    if not isinstance(value, str):
        raise ValueError("Invalid follow-up date")

    result = datetime.fromisoformat(
        value.replace("Z", "+00:00")
    )

    if result.tzinfo is None:
        raise ValueError("Follow-up date requires timezone")

    return result.astimezone(timezone.utc)

@ta_bp.route("/profile", methods=["GET"])
@role_required("ta")
def ta_profile():
    ta = get_current_ta()

    courses = get_course_assignments(ta)
    projects = get_project_assignments(ta)

    return jsonify({
        "roll_no": ta.roll_no,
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
    }), 200


@ta_bp.route("/students", methods=["GET"])
@role_required("ta")
def get_students():
    ta = get_current_ta()
    students = get_assigned_students(ta)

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
        return jsonify({
            "message": "Invalid academic level"
        }), 400

    if risk and risk not in (
        "low", "medium", "high", "insufficient data"
    ):
        return jsonify({
            "message": "Invalid risk level"
        }), 400

    if course_code:
        roll_numbers = {
            record.roll_no
            for record in get_assigned_course_enrollments(ta)
            if record.course_code == course_code
        }

        students = [
            student for student in students
            if student.roll_no in roll_numbers
        ]

    if project_code:
        roll_numbers = {
            record.roll_no
            for record in get_assigned_project_enrollments(ta)
            if record.project_code == project_code
        }

        students = [
            student for student in students
            if student.roll_no in roll_numbers
        ]

    if level:
        students = [
            student for student in students
            if student.level == level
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
        student_to_dict(student)
        for student in students
    ]

    if risk:
        results = [
            student for student in results
            if student["risk"].lower() == risk
        ]

    return jsonify(results), 200


@ta_bp.route("/students/at-risk", methods=["GET"])
@role_required("ta")
def get_at_risk_students():
    ta = get_current_ta()

    return jsonify([
        student_to_dict(student)
        for student in get_assigned_students(ta)
        if get_student_risk_info(student)["risk_level"] == "High"
    ]), 200


@ta_bp.route("/students/<string:roll_no>", methods=["GET"])
@role_required("ta")
def get_student_details(roll_no):
    ta = get_current_ta()
    student = get_authorized_student(ta, roll_no)

    if not student:
        return jsonify({
            "message": "Student not found in assigned courses or projects"
        }), 404

    result = student_to_dict(student)

    result["progress"] = get_student_progress(
        ta, student.roll_no
    )

    result["support_history"] = [
        support_to_dict(record)
        for record in get_authorized_support_records(
            ta, student.roll_no
        )
    ]

    return jsonify(result), 200


@ta_bp.route(
    "/students/<string:roll_no>/progress",
    methods=["GET"]
)
@role_required("ta")
def get_student_academic_progress(roll_no):
    ta = get_current_ta()
    student = get_authorized_student(ta, roll_no)

    if not student:
        return jsonify({
            "message": "Student not found in assigned courses or projects"
        }), 404

    progress = get_student_progress(ta, student.roll_no)

    return jsonify({
        "roll_no": student.roll_no,
        "course_code": (
            progress["selected_courses"][0]
            if progress["selected_courses"] else None
        ),
        "risk_information": get_student_risk_info(student),
        "progress": progress
    }), 200


@ta_bp.route("/courses", methods=["GET"])
@role_required("ta")
def get_courses():
    ta = get_current_ta()
    results = []

    for assignment in get_course_assignments(ta):
        course = db.session.get(
            Course, assignment.course_code
        )

        term = db.session.get(
            AcademicTerm, assignment.term_id
        )

        if not course:
            continue

        records = CourseEnrollment.query.filter_by(
            course_code=course.course_code,
            term_id=assignment.term_id,
            status="Enrolled"
        ).all()

        results.append({
            **course_to_dict(course),
            "assignment_id": assignment.assignment_id,
            "term": term.term_name if term else None,
            "prereq_1": course.prereq_1,
            "prereq_2": course.prereq_2,
            "coreq_1": course.coreq_1,
            "coreq_2": course.coreq_2,
            "student_count": len(records)
        })

    return jsonify(results), 200


@ta_bp.route("/projects", methods=["GET"])
@role_required("ta")
def get_projects():
    ta = get_current_ta()
    results = []

    for assignment in get_project_assignments(ta):
        project = db.session.get(
            Project, assignment.project_code
        )

        term = db.session.get(
            AcademicTerm, assignment.term_id
        )

        if not project:
            continue

        count = ProjectEnrollment.query.filter_by(
            project_code=project.project_code,
            term_id=assignment.term_id,
            status="Enrolled"
        ).count()

        results.append({
            **project_to_dict(project),
            "assignment_id": assignment.assignment_id,
            "term": term.term_name if term else None,
            "student_count": count
        })

    return jsonify(results), 200


@ta_bp.route(
    "/students/<string:roll_no>/support",
    methods=["GET", "POST"]
)
@role_required("ta")
def student_support(roll_no):
    ta = get_current_ta()
    student = get_authorized_student(ta, roll_no)

    if not student:
        return jsonify({
            "message": "Student not found in assigned courses or projects"
        }), 404

    roll_no = student.roll_no

    if request.method == "GET":
        return jsonify([
            support_to_dict(record)
            for record in get_authorized_support_records(
                ta, roll_no
            )
        ]), 200

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "message": "Invalid JSON request"
        }), 400

    course_id = data.get("course_enrollment_id")
    project_id = data.get("project_enrollment_id")

    if (course_id is None) == (project_id is None):
        return jsonify({
            "message": "Select exactly one course or project enrollment"
        }), 400

    if course_id is not None:
        allowed_ids = {
            record.enrollment_id
            for record in get_assigned_course_enrollments(
                ta, roll_no
            )
        }

        if type(course_id) is not int or course_id not in allowed_ids:
            return jsonify({
                "message": "Access denied"
            }), 403

    if project_id is not None:
        allowed_ids = {
            record.enrollment_id
            for record in get_assigned_project_enrollments(
                ta, roll_no
            )
        }

        if type(project_id) is not int or project_id not in allowed_ids:
            return jsonify({
                "message": "Access denied"
            }), 403

    issue = data.get("issue")
    action = data.get("action_taken")
    recommendation = data.get("recommendation")

    if not isinstance(issue, str) or not issue.strip():
        return jsonify({
            "message": "Issue is required"
        }), 400

    if any(
        value is not None and not isinstance(value, str)
        for value in (action, recommendation)
    ):
        return jsonify({
            "message": "Invalid support information"
        }), 400

    try:
        follow_up_at = parse_follow_up(
            data.get("follow_up_at")
        )

    except (ValueError, OverflowError):
        return jsonify({
            "message": "Invalid follow-up date"
        }), 400
    
    record = SupportHistory(
        roll_no=roll_no,
        ta_id=ta.roll_no,
        ta_name=ta.name,
        course_enrollment_id=course_id,
        project_enrollment_id=project_id,
        issue=issue.strip(),
        action_taken=action,
        recommendation=recommendation,
        status="Open",
        follow_up_at=follow_up_at
    )

    db.session.add(record)
    db.session.commit()

    return jsonify({
        "message": "Support record created successfully",
        "support": support_to_dict(record)
    }), 201


@ta_bp.route(
    "/support/<int:support_id>",
    methods=["PUT"]
)
@role_required("ta")
def update_support(support_id):
    ta = get_current_ta()

    record = db.session.get(SupportHistory, support_id)

    if not record or record.ta_id != ta.roll_no:
        return jsonify({
            "message": "Support record not found"
        }), 404

    authorized_ids = {
        item.support_id
        for item in get_authorized_support_records(
            ta, record.roll_no
        )
    }

    if support_id not in authorized_ids:
        return jsonify({
            "message": "Access denied"
        }), 403

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "message": "Invalid JSON request"
        }), 400

    status = data.get("status", record.status)

    if status not in ("Open", "In Progress", "Resolved"):
        return jsonify({
            "message": "Invalid support status"
        }), 400

    if "follow_up_at" in data:
        try:
            record.follow_up_at = parse_follow_up(
                data["follow_up_at"]
            )

        except (ValueError, OverflowError):
            return jsonify({
                "message": "Invalid follow-up date"
            }), 400

    for field in ("action_taken", "recommendation"):
        if field in data and not isinstance(data[field], str):
            return jsonify({
                "message": f"Invalid {field}"
            }), 400

    for field in ("action_taken", "recommendation"):
        if field in data:
            setattr(record, field, data[field])

    if status == "Resolved" and record.status != "Resolved":
        record.resolved_at = utc_now()
    elif status != "Resolved":
        record.resolved_at = None

    record.status = status

    db.session.commit()

    return jsonify({
        "message": "Support record updated successfully",
        "support": support_to_dict(record)
    }), 200