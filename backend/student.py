
from flask import Blueprint, jsonify, session

from auth import role_required
from models import (
    Student,
    StudentProgress,
    TermProgressCourse,
    TermProgressProject,
)
from risk import get_student_risk_info


student_bp = Blueprint("student", __name__)


# Foundation: 8 courses
# Diploma: 12 courses
LEVEL_COURSE_TARGETS = {
    "F": 8,
    "D": 12,
}


# --------------------------------------------------
# Helper Functions
# --------------------------------------------------

def get_current_student():
    return Student.query.filter_by(
        roll_no=session["login_id"]
    ).first()


def student_to_dict(student):
    risk_info = get_student_risk_info(student)

    return {
        "roll_no": student.roll_no,
        "name": student.name,
        "email": student.email,
        "phone": student.phone,
        "admission_term": student.admission_term,
        "level_start_term": student.level_start_term,
        "level": student.level,
        "risk": risk_info["risk_level"],
        "risk_information": risk_info,
        "courses_completed": student.courses_completed or 0,
        "projects_completed": student.projects_completed or 0,
    }


def get_selected_courses_and_projects(roll_no):
    progress = StudentProgress.query.filter_by(
        roll_no=roll_no
    ).first()

    if not progress:
        return {
            "selected_courses": [],
            "selected_projects": [],
        }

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

    return {
        "selected_courses": selected_courses,
        "selected_projects": selected_projects,
    }


def get_course_progress(roll_no):
    records = TermProgressCourse.query.filter_by(
        roll_no=roll_no
    ).order_by(
        TermProgressCourse.course_code
    ).all()

    return [
        {
            "course_code": record.course_code,
            "gaa_score": (
                float(record.gaa_score)
                if record.gaa_score is not None
                else None
            ),
            "end_sem_eligibility": record.end_sem_eligibility,
            "oppe_eligibility": record.oppe_eligibility,
            "et_score": (
                float(record.et_score)
                if record.et_score is not None
                else None
            ),
            "oppe1_score": (
                float(record.oppe1_score)
                if record.oppe1_score is not None
                else None
            ),
            "oppe2_score": (
                float(record.oppe2_score)
                if record.oppe2_score is not None
                else None
            ),
        }
        for record in records
    ]


def get_project_progress(roll_no):
    records = TermProgressProject.query.filter_by(
        roll_no=roll_no
    ).order_by(
        TermProgressProject.project_code
    ).all()

    return [
        {
            "project_code": record.project_code,
            "milestones_submitted_percent": (
                float(record.milestones_submitted_percent)
                if record.milestones_submitted_percent is not None
                else None
            ),
            "level_1_viva_score": (
                float(record.level_1_viva_score)
                if record.level_1_viva_score is not None
                else None
            ),
            "level_2_viva_score": (
                float(record.level_2_viva_score)
                if record.level_2_viva_score is not None
                else None
            ),
        }
        for record in records
    ]


# --------------------------------------------------
# Student Profile
# --------------------------------------------------

@student_bp.route("/profile", methods=["GET"])
@role_required("student")
def student_profile():
    student = get_current_student()

    return jsonify(
        student_to_dict(student)
    ), 200


# --------------------------------------------------
# Student Dashboard
# --------------------------------------------------

@student_bp.route("/dashboard", methods=["GET"])
@role_required("student")
def student_dashboard():
    student = get_current_student()

    level = (student.level or "").strip().upper()
    total_courses = LEVEL_COURSE_TARGETS.get(level)

    completed_courses = student.courses_completed or 0

    remaining_courses = (
        max(0, total_courses - completed_courses)
        if total_courses is not None
        else None
    )

    return jsonify({
        "student": student_to_dict(student),
        "academic_summary": {
            "level": level,
            "courses_completed": completed_courses,
            "projects_completed": student.projects_completed or 0,
            "total_courses_required": total_courses,
            "courses_remaining": remaining_courses,
        },
        "risk_information": get_student_risk_info(student),
    }), 200


# --------------------------------------------------
# Completed Courses
# --------------------------------------------------

@student_bp.route("/courses/completed", methods=["GET"])
@role_required("student")
def completed_courses():
    student = get_current_student()

    course_records = get_course_progress(
        student.roll_no
    )

    return jsonify({
        "roll_no": student.roll_no,
        "level": student.level,
        "completed_courses_count": student.courses_completed or 0,
        "completed_course_codes": None,
        "course_progress_records": course_records,
        "message": (
            "Completed course count is available. "
            "Individual completed course codes are not yet tracked."
        ),
    }), 200


# --------------------------------------------------
# Remaining Courses
# --------------------------------------------------

@student_bp.route("/courses/remaining", methods=["GET"])
@role_required("student")
def remaining_courses():
    student = get_current_student()

    level = (student.level or "").strip().upper()

    if level not in LEVEL_COURSE_TARGETS:
        return jsonify({
            "message": "Invalid or unsupported academic level"
        }), 400

    total_required = LEVEL_COURSE_TARGETS[level]
    completed = student.courses_completed or 0

    remaining = max(
        0,
        total_required - completed
    )

    selected = get_selected_courses_and_projects(
        student.roll_no
    )

    return jsonify({
        "roll_no": student.roll_no,
        "level": level,
        "total_courses_required": total_required,
        "courses_completed": completed,
        "courses_remaining": remaining,
        "remaining_course_codes": None,
        "selected_course_codes": selected["selected_courses"],
        "message": (
            "Remaining course count is based on the level milestone target. "
            "Individual remaining courses cannot be identified "
            "without verified completed course codes."
        ),
    }), 200


# --------------------------------------------------
# Academic Progress
# --------------------------------------------------

@student_bp.route("/progress", methods=["GET"])
@role_required("student")
def student_progress():
    student = get_current_student()

    selected = get_selected_courses_and_projects(
        student.roll_no
    )

    course_progress = get_course_progress(
        student.roll_no
    )

    project_progress = get_project_progress(
        student.roll_no
    )

    return jsonify({
        "roll_no": student.roll_no,
        "level": student.level,
        "courses_completed": student.courses_completed or 0,
        "projects_completed": student.projects_completed or 0,
        "selected_courses": selected["selected_courses"],
        "selected_projects": selected["selected_projects"],
        "course_progress": course_progress,
        "project_progress": project_progress,
    }), 200
