
from flask import Blueprint, jsonify, request, session
from sqlalchemy import or_

from auth import role_required
from models import (
    TA,
    Student,
    StudentProgress,
    TermProgressCourse,
    Course,
    Project,
)
from risk import get_student_risk_info


ta_bp = Blueprint("ta", __name__)


# --------------------------------------------------
# Helper Functions
# --------------------------------------------------

def get_current_ta():
    return TA.query.filter_by(
        roll_no=session["login_id"]
    ).first()


def student_to_dict(student):
    risk_info = get_student_risk_info(student)

    return {
        "roll_no": student.roll_no,
        "name": student.name,
        "email": student.email,
        "level": student.level,
        "risk": risk_info["risk_level"],
        "risk_information": risk_info,
        "courses_completed": student.courses_completed or 0,
        "projects_completed": student.projects_completed or 0,
    }


def get_assigned_student_roll_numbers(course_code):
    if not course_code:
        return set()

    selected = StudentProgress.query.filter(
        or_(
            StudentProgress.t1c1 == course_code,
            StudentProgress.t1c2 == course_code,
            StudentProgress.t1c3 == course_code,
            StudentProgress.t1c4 == course_code,
        )
    ).all()

    progress_records = TermProgressCourse.query.filter_by(
        course_code=course_code
    ).all()

    roll_numbers = {
        record.roll_no
        for record in selected
    }

    roll_numbers.update(
        record.roll_no
        for record in progress_records
    )

    return roll_numbers


def get_assigned_students(ta):
    if not ta.course_code:
        return []

    roll_numbers = get_assigned_student_roll_numbers(
        ta.course_code
    )

    if not roll_numbers:
        return []

    return Student.query.filter(
        Student.roll_no.in_(roll_numbers)
    ).order_by(Student.roll_no).all()


def get_authorized_student(ta, roll_no):
    if not ta.course_code:
        return None

    roll_no = roll_no.strip().upper()

    assigned_roll_numbers = get_assigned_student_roll_numbers(
        ta.course_code
    )

    if roll_no not in assigned_roll_numbers:
        return None

    return Student.query.filter_by(
        roll_no=roll_no
    ).first()


def get_student_progress(roll_no, course_code):
    progress = StudentProgress.query.filter_by(
        roll_no=roll_no
    ).first()

    selected_courses = []
    selected_projects = []

    if progress:
        selected_courses = [
            getattr(progress, f"t1c{i}")
            for i in range(1, 5)
            if getattr(progress, f"t1c{i}") is not None
        ]

        selected_projects = [
            getattr(progress, f"t1p{i}")
            for i in range(1, 5)
            if getattr(progress, f"t1p{i}") is not None
        ]

    course_record = TermProgressCourse.query.filter_by(
        roll_no=roll_no,
        course_code=course_code
    ).first()

    course_progress = None

    if course_record:
        course_progress = {
            "course_code": course_record.course_code,
            "gaa_score": (
                float(course_record.gaa_score)
                if course_record.gaa_score is not None
                else None
            ),
            "end_sem_eligibility": course_record.end_sem_eligibility,
            "oppe_eligibility": course_record.oppe_eligibility,
            "et_score": (
                float(course_record.et_score)
                if course_record.et_score is not None
                else None
            ),
            "oppe1_score": (
                float(course_record.oppe1_score)
                if course_record.oppe1_score is not None
                else None
            ),
            "oppe2_score": (
                float(course_record.oppe2_score)
                if course_record.oppe2_score is not None
                else None
            ),
        }

    return {
        "selected_courses": selected_courses,
        "selected_projects": selected_projects,
        "assigned_course_progress": course_progress,
    }


# --------------------------------------------------
# TA Profile
# --------------------------------------------------

@ta_bp.route("/profile", methods=["GET"])
@role_required("ta")
def ta_profile():
    ta = get_current_ta()

    return jsonify({
        "roll_no": ta.roll_no,
        "name": ta.name,
        "email": ta.email,
        "phone": ta.phone,
        "course_code": ta.course_code,
    }), 200


# --------------------------------------------------
# View Assigned-Course Students
# --------------------------------------------------

@ta_bp.route("/students", methods=["GET"])
@role_required("ta")
def get_students():
    ta = get_current_ta()
    students = get_assigned_students(ta)

    level = request.args.get("level", "").strip().upper()
    risk = request.args.get("risk", "").strip().lower()

    if level and level not in ("F", "D"):
        return jsonify({
            "message": "Invalid level. Use F or D"
        }), 400

    if risk and risk not in ("low", "medium", "high"):
        return jsonify({
            "message": "Invalid risk level. Use Low, Medium or High"
        }), 400

    if level:
        students = [
            student
            for student in students
            if (student.level or "").strip().upper() == level
        ]

    if risk:
        students = [
            student
            for student in students
            if (
                get_student_risk_info(student)["risk_level"] or ""
            ).lower() == risk
        ]

    return jsonify([
        student_to_dict(student)
        for student in students
    ]), 200


# --------------------------------------------------
# View At-Risk Students in Assigned Course
# --------------------------------------------------

@ta_bp.route("/students/at-risk", methods=["GET"])
@role_required("ta")
def get_at_risk_students():
    ta = get_current_ta()
    students = get_assigned_students(ta)

    at_risk_students = [
        student
        for student in students
        if get_student_risk_info(student)["risk_level"] == "High"
    ]

    return jsonify([
        student_to_dict(student)
        for student in at_risk_students
    ]), 200


# --------------------------------------------------
# View Individual Student
# --------------------------------------------------

@ta_bp.route("/students/<string:roll_no>", methods=["GET"])
@role_required("ta")
def get_student_details(roll_no):
    ta = get_current_ta()

    student = get_authorized_student(
        ta,
        roll_no
    )

    if not student:
        return jsonify({
            "message": "Student not found in assigned course"
        }), 404

    result = student_to_dict(student)

    result["progress"] = get_student_progress(
        student.roll_no,
        ta.course_code
    )

    return jsonify(result), 200


# --------------------------------------------------
# View Assigned-Course Academic Progress
# --------------------------------------------------

@ta_bp.route(
    "/students/<string:roll_no>/progress",
    methods=["GET"]
)
@role_required("ta")
def get_student_academic_progress(roll_no):
    ta = get_current_ta()

    student = get_authorized_student(
        ta,
        roll_no
    )

    if not student:
        return jsonify({
            "message": "Student not found in assigned course"
        }), 404

    return jsonify({
        "roll_no": student.roll_no,
        "course_code": ta.course_code,
        "risk_information": get_student_risk_info(student),
        "progress": get_student_progress(
            student.roll_no,
            ta.course_code
        ),
    }), 200


# --------------------------------------------------
# View Assigned Course
# --------------------------------------------------

@ta_bp.route("/courses", methods=["GET"])
@role_required("ta")
def get_courses():
    ta = get_current_ta()

    if not ta.course_code:
        return jsonify([]), 200

    course = Course.query.filter_by(
        course_code=ta.course_code
    ).first()

    if not course:
        return jsonify([]), 200

    return jsonify([{
        "course_code": course.course_code,
        "course_name": course.course_name,
        "credits": course.credits,
        "prereq_1": course.prereq_1,
        "prereq_2": course.prereq_2,
        "coreq_1": course.coreq_1,
        "coreq_2": course.coreq_2,
    }]), 200


# --------------------------------------------------
# View Project Catalog
# --------------------------------------------------

@ta_bp.route("/projects", methods=["GET"])
@role_required("ta")
def get_projects():
    projects = Project.query.order_by(
        Project.project_code
    ).all()

    return jsonify([
        {
            "project_code": project.project_code,
            "project_name": project.project_name,
            "credits": project.credits,
        }
        for project in projects
    ]), 200
