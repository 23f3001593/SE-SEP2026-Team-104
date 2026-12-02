from flask import Blueprint, jsonify, session

from auth import role_required
from models import (
    db,
    Student,
    Course,
    Project,
    AcademicTerm,
    CurriculumCourse,
    CurriculumProject,
    CourseEnrollment,
    ProjectEnrollment,
    StudentProgress,
    TermProgressCourse,
    TermProgressProject,
    Notification,
    utc_now
)
from risk import get_student_risk_info, get_current_term, term_index, get_student_completion_counts

from notification import generate_student_notifications
from sqlalchemy.exc import SQLAlchemyError


student_bp = Blueprint("student", __name__)

LEVEL_COURSE_TARGETS = {"F": 8, "D": 12}
LEVEL_PROJECT_TARGETS = {"F": 0, "D": 4}


def get_current_student():
    return db.session.get(Student, session["login_id"])


def number(value):
    return float(value) if value is not None else None


def format_date(value):
    return value.isoformat() if value else None


def completed_course_count(student):
    courses, projects = get_student_completion_counts(student)
    return courses or 0


def completed_project_count(student):
    courses, projects = get_student_completion_counts(student)
    return projects or 0


def student_to_dict(student):
    risk_info = get_student_risk_info(student)

    return {
        "roll_no": student.roll_no,
        "name": student.name,
        "email": student.email,
        "phone": student.phone,
        "admission_term": student.admission_term,
        "level_start_term": student.level_start_term,
        "current_term": get_current_term(),
        "level": student.level,
        "risk": risk_info["risk_level"],
        "risk_information": risk_info,
        "courses_completed": completed_course_count(student),
        "projects_completed": completed_project_count(student)
    }


def get_current_term_record():
    current = term_index(get_current_term())

    year = current // 3
    month = [1, 5, 9][current % 3]

    return AcademicTerm.query.filter_by(
        year=year,
        month=month
    ).first()


def course_to_dict(course):
    return {
        "course_code": course.course_code,
        "course_name": course.course_name,
        "credits": course.credits,
        "prerequisites": [
            code for code in
            [course.prereq_1, course.prereq_2]
            if code
        ],
        "corequisites": [
            code for code in
            [course.coreq_1, course.coreq_2]
            if code
        ]
    }


def project_to_dict(project):
    return {
        "project_code": project.project_code,
        "project_name": project.project_name,
        "credits": project.credits,
        "prerequisites": [
            code for code in [
                project.prereq_1,
                project.prereq_2,
                project.prerequisite_project_code
            ]
            if code
        ],
        "prerequisite_project_code": project.prerequisite_project_code,
        "corequisites": [
            code for code in [
                project.coreq_1,
                project.coreq_2
            ]
            if code
        ]
    }


def course_assessment(record):
    return {
        "gaa_score": number(record.gaa_score),
        "quiz1_score": number(record.quiz1_score),
        "quiz2_score": number(record.quiz2_score),
        "oppe1_score": number(record.oppe1_score),
        "oppe2_score": number(record.oppe2_score),
        "et_score": number(record.et_score),
        "end_sem_eligibility": record.end_sem_eligibility,
        "oppe_eligibility": record.oppe_eligibility
    }


def project_assessment(record):
    return {
        "milestones_submitted_percent": number(
            record.milestones_submitted_percent
        ),
        "level_1_viva_score": number(record.level_1_viva_score),
        "level_2_viva_score": number(record.level_2_viva_score)
    }


def course_enrollment_to_dict(record):
    course = db.session.get(Course, record.course_code)
    term = db.session.get(AcademicTerm, record.term_id)

    return {
        **course_to_dict(course),
        **course_assessment(record),
        "enrollment_id": record.enrollment_id,
        "term": term.term_name if term else None,
        "status": record.status,
        "progress_percent": number(record.progress_percent),
        "risk": record.risk,
        "completed_at": format_date(record.completed_at)
    }


def project_enrollment_to_dict(record):
    project = db.session.get(Project, record.project_code)
    term = db.session.get(AcademicTerm, record.term_id)

    return {
        **project_to_dict(project),
        **project_assessment(record),
        "enrollment_id": record.enrollment_id,
        "term": term.term_name if term else None,
        "status": record.status,
        "progress_percent": number(record.progress_percent),
        "risk": record.risk,
        "completed_at": format_date(record.completed_at)
    }


def get_completed_courses(roll_no):
    records = CourseEnrollment.query.filter_by(
        roll_no=roll_no,
        status="Completed"
    ).order_by(CourseEnrollment.enrollment_id.desc()).all()

    courses = {}

    for record in records:
        if record.course_code not in courses:
            courses[record.course_code] = (
                course_enrollment_to_dict(record)
            )

    return list(courses.values())


def get_completed_projects(roll_no):
    records = ProjectEnrollment.query.filter_by(
        roll_no=roll_no,
        status="Completed"
    ).order_by(ProjectEnrollment.enrollment_id.desc()).all()

    projects = {}

    for record in records:
        if record.project_code not in projects:
            projects[record.project_code] = (
                project_enrollment_to_dict(record)
            )

    return list(projects.values())


def get_remaining_courses(student):
    completed_codes = {
        course["course_code"]
        for course in get_completed_courses(student.roll_no)
    }

    selected = get_curriculum_pathways(student)

    curriculum = CurriculumCourse.query.filter_by(
        level=student.level
    ).all()

    remaining = []

    for record in curriculum:
        if not include_curriculum_record(record, selected):
            continue

        if record.course_code in completed_codes:
            continue

        course = db.session.get(Course, record.course_code)

        if course:
            details = course_to_dict(course)
            details["is_required"] = record.is_required
            details["alternative_group"] = record.alternative_group
            details["pathway"] = record.pathway

            remaining.append(details)

    return remaining


def get_curriculum_pathways(student):
    course_records = CurriculumCourse.query.filter_by(
        level=student.level
    ).all()

    project_records = CurriculumProject.query.filter_by(
        level=student.level
    ).all()

    course_enrollments = CourseEnrollment.query.filter_by(
        roll_no=student.roll_no
    ).all()

    project_enrollments = ProjectEnrollment.query.filter_by(
        roll_no=student.roll_no
    ).all()

    course_codes = {
        record.course_code
        for record in course_enrollments
        if record.status in ("Enrolled", "Completed")
    }

    project_codes = {
        record.project_code
        for record in project_enrollments
        if record.status in ("Enrolled", "Completed")
    }

    selected = {}

    for record in course_records:
        if record.alternative_group and record.course_code in course_codes:
            selected.setdefault(
                record.alternative_group, set()
            ).add(record.pathway)

    for record in project_records:
        if record.alternative_group and record.project_code in project_codes:
            selected.setdefault(
                record.alternative_group, set()
            ).add(record.pathway)

    return selected


def include_curriculum_record(record, selected):
    if record.is_required:
        return True

    if not record.alternative_group:
        return False

    pathways = selected.get(record.alternative_group, set())

    if len(pathways) == 1:
        return record.pathway in pathways

    return True


def get_remaining_projects(student):
    completed_codes = {
        project["project_code"]
        for project in get_completed_projects(student.roll_no)
    }

    selected = get_curriculum_pathways(student)

    curriculum = CurriculumProject.query.filter_by(
        level=student.level
    ).all()

    remaining = []

    for record in curriculum:
        if not include_curriculum_record(record, selected):
            continue

        if record.project_code in completed_codes:
            continue

        project = db.session.get(Project, record.project_code)

        if project:
            details = project_to_dict(project)
            details["is_required"] = record.is_required
            details["alternative_group"] = record.alternative_group
            details["pathway"] = record.pathway

            remaining.append(details)

    return remaining


def get_enrolled_courses(roll_no):
    term = get_current_term_record()

    if not term:
        return []

    records = CourseEnrollment.query.filter_by(
        roll_no=roll_no,
        term_id=term.term_id,
        status="Enrolled"
    ).all()

    return [
        course_enrollment_to_dict(record)
        for record in records
    ]


def get_enrolled_projects(roll_no):
    term = get_current_term_record()

    if not term:
        return []

    records = ProjectEnrollment.query.filter_by(
        roll_no=roll_no,
        term_id=term.term_id,
        status="Enrolled"
    ).all()

    return [
        project_enrollment_to_dict(record)
        for record in records
    ]


def get_selected_courses_and_projects(roll_no):
    courses = get_enrolled_courses(roll_no)
    projects = get_enrolled_projects(roll_no)

    selected_courses = [
        course["course_code"] for course in courses
    ]

    selected_projects = [
        project["project_code"] for project in projects
    ]

    progress = db.session.get(StudentProgress, roll_no)

    if progress:
        if not selected_courses:
            selected_courses = [
                getattr(progress, f"t1c{i}")
                for i in range(1, 5)
                if getattr(progress, f"t1c{i}") is not None
            ]

        if not selected_projects:
            selected_projects = [
                getattr(progress, f"t1p{i}")
                for i in range(1, 5)
                if getattr(progress, f"t1p{i}") is not None
            ]

    return {
        "selected_courses": selected_courses,
        "selected_projects": selected_projects
    }


def get_course_progress(roll_no):
    records = CourseEnrollment.query.filter_by(
        roll_no=roll_no
    ).all()

    if records:
        return [
            course_enrollment_to_dict(record)
            for record in records
        ]

    records = TermProgressCourse.query.filter_by(
        roll_no=roll_no
    ).all()

    return [
        {
            "course_code": record.course_code,
            **course_assessment(record)
        }
        for record in records
    ]


def get_project_progress(roll_no):
    records = ProjectEnrollment.query.filter_by(
        roll_no=roll_no
    ).all()

    if records:
        return [
            project_enrollment_to_dict(record)
            for record in records
        ]

    records = TermProgressProject.query.filter_by(
        roll_no=roll_no
    ).all()

    return [
        {
            "project_code": record.project_code,
            **project_assessment(record)
        }
        for record in records
    ]


def notification_to_dict(record):
    return {
        "notification_id": record.notification_id,
        "title": record.title,
        "message": record.message,
        "notification_type": record.notification_type,
        "is_read": record.is_read,
        "created_at": format_date(record.created_at),
        "due_at": format_date(record.due_at),
        "read_at": format_date(record.read_at)
    }


def get_notifications(roll_no):
    records = Notification.query.filter_by(
        roll_no=roll_no
    ).order_by(Notification.created_at.desc()).all()

    return [
        notification_to_dict(record)
        for record in records
    ]


@student_bp.route("/profile", methods=["GET"])
@role_required("student")
def student_profile():
    return jsonify(
        student_to_dict(get_current_student())
    ), 200


@student_bp.route("/dashboard", methods=["GET"])
@role_required("student")
def student_dashboard():
    student = get_current_student()
    roll_no = student.roll_no

    total_courses = LEVEL_COURSE_TARGETS.get(student.level)
    total_projects = LEVEL_PROJECT_TARGETS.get(student.level)

    completed_courses = completed_course_count(student)
    completed_projects = completed_project_count(student)

    try:
        generate_student_notifications(student)
        db.session.commit()

    except SQLAlchemyError:
        db.session.rollback()

    notifications = get_notifications(roll_no)

    return jsonify({
        "student": student_to_dict(student),
        "academic_summary": {
            "level": student.level,
            "courses_completed": completed_courses,
            "projects_completed": completed_projects,
            "total_courses_required": total_courses,
            "total_projects_required": total_projects,
            "courses_remaining": (
                max(0, total_courses - completed_courses)
                if total_courses is not None else None
            ),
            "projects_remaining": (
                max(0, total_projects - completed_projects)
                if total_projects is not None else None
            )
        },
        "completed_courses": get_completed_courses(roll_no),
        "remaining_courses": get_remaining_courses(student),
        "completed_projects": get_completed_projects(roll_no),
        "remaining_projects": get_remaining_projects(student),
        "enrolled_courses": get_enrolled_courses(roll_no),
        "enrolled_projects": get_enrolled_projects(roll_no),
        "notifications": notifications,
        "unread_notifications": sum(
            not item["is_read"] for item in notifications
        ),
        "risk_information": get_student_risk_info(student)
    }), 200


@student_bp.route("/courses/completed", methods=["GET"])
@role_required("student")
def completed_courses():
    student = get_current_student()
    courses = get_completed_courses(student.roll_no)

    return jsonify({
        "roll_no": student.roll_no,
        "level": student.level,
        "completed_courses_count": len(courses),
        "current_level_completed_count": completed_course_count(student),
        "completed_course_codes": [
            course["course_code"] for course in courses
        ],
        "completed_courses": courses,
        "course_progress_records": get_course_progress(
            student.roll_no
        ),
        "records_complete": None
    }), 200


@student_bp.route("/courses/remaining", methods=["GET"])
@role_required("student")
def remaining_courses():
    student = get_current_student()
    total = LEVEL_COURSE_TARGETS.get(student.level)

    if total is None:
        return jsonify({
            "message": "Invalid academic level"
        }), 400

    courses = get_remaining_courses(student)
    completed = completed_course_count(student)

    return jsonify({
        "roll_no": student.roll_no,
        "level": student.level,
        "total_courses_required": total,
        "courses_completed": completed,
        "courses_remaining": max(0, total - completed),
        "remaining_course_codes": [
            course["course_code"] for course in courses
        ],
        "remaining_courses": courses,
        "selected_course_codes": (
            get_selected_courses_and_projects(
                student.roll_no
            )["selected_courses"]
        ),
        "records_complete": None
    }), 200


@student_bp.route("/projects/completed", methods=["GET"])
@role_required("student")
def completed_projects():
    student = get_current_student()
    projects = get_completed_projects(student.roll_no)

    return jsonify({
        "completed_projects_count": len(projects),
        "current_level_completed_count": completed_project_count(student),
        "completed_projects": projects,
        "records_complete": None
    }), 200


@student_bp.route("/projects/remaining", methods=["GET"])
@role_required("student")
def remaining_projects():
    student = get_current_student()

    return jsonify({
        "remaining_projects": get_remaining_projects(student)
    }), 200


@student_bp.route("/courses/enrolled", methods=["GET"])
@role_required("student")
def enrolled_courses():
    return jsonify({
        "enrolled_courses": get_enrolled_courses(
            session["login_id"]
        )
    }), 200


@student_bp.route("/projects/enrolled", methods=["GET"])
@role_required("student")
def enrolled_projects():
    return jsonify({
        "enrolled_projects": get_enrolled_projects(
            session["login_id"]
        )
    }), 200


@student_bp.route("/courses/<course_code>", methods=["GET"])
@role_required("student")
def course_details(course_code):
    records = CourseEnrollment.query.filter_by(
        roll_no=session["login_id"],
        course_code=course_code.upper()
    ).all()

    if not records:
        return jsonify({
            "message": "Course enrollment not found"
        }), 404

    course = db.session.get(Course, course_code.upper())

    return jsonify({
        **course_to_dict(course),
        "enrollment_history": [
            course_enrollment_to_dict(record)
            for record in records
        ]
    }), 200


@student_bp.route("/projects/<project_code>", methods=["GET"])
@role_required("student")
def project_details(project_code):
    records = ProjectEnrollment.query.filter_by(
        roll_no=session["login_id"],
        project_code=project_code.upper()
    ).all()

    if not records:
        return jsonify({
            "message": "Project enrollment not found"
        }), 404

    project = db.session.get(Project, project_code.upper())

    return jsonify({
        **project_to_dict(project),
        "enrollment_history": [
            project_enrollment_to_dict(record)
            for record in records
        ]
    }), 200


@student_bp.route("/progress", methods=["GET"])
@role_required("student")
def student_progress():
    student = get_current_student()
    roll_no = student.roll_no

    selected = get_selected_courses_and_projects(roll_no)

    return jsonify({
        "roll_no": roll_no,
        "level": student.level,
        "courses_completed": completed_course_count(student),
        "projects_completed": completed_project_count(student),
        **selected,
        "course_progress": get_course_progress(roll_no),
        "project_progress": get_project_progress(roll_no),
        "completed_courses": get_completed_courses(roll_no),
        "completed_projects": get_completed_projects(roll_no)
    }), 200


@student_bp.route("/notifications", methods=["GET"])
@role_required("student")
def student_notifications():
    return jsonify({
        "notifications": get_notifications(session["login_id"])
    }), 200


@student_bp.route(
    "/notifications/<int:notification_id>/read",
    methods=["PUT"]
)
@role_required("student")
def mark_notification_read(notification_id):
    notification = Notification.query.filter_by(
        notification_id=notification_id,
        roll_no=session["login_id"]
    ).first()

    if not notification:
        return jsonify({
            "message": "Notification not found"
        }), 404

    if not notification.is_read:
        notification.is_read = True
        notification.read_at = utc_now()
        db.session.commit()

    return jsonify({
        "message": "Notification marked as read"
    }), 200