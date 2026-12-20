from datetime import timedelta, timezone

from flask import Blueprint, jsonify
from sqlalchemy.exc import SQLAlchemyError

from models import (
    db,
    Student,
    Notification,
    Quiz,
    QuizAttempt,
    SupportHistory,
    utc_now
)

from auth import role_required, get_authenticated_user

from risk import (
    get_current_term,
    get_student_risk_info,
    get_applicable_milestones,
    get_student_completion_counts
)


notification_bp = Blueprint("notification", __name__)


def normalize_datetime(value):
    if value is None:
        return None

    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)

    return value.astimezone(timezone.utc)


def create_notification(
    roll_no,
    title,
    message,
    notification_type="General",
    due_at=None
):
    existing = Notification.query.filter_by(
        roll_no=roll_no,
        title=title,
        message=message,
        notification_type=notification_type,
        due_at=due_at
    ).first()

    if existing:
        return 0

    notification = Notification(
        roll_no=roll_no,
        title=title,
        message=message,
        notification_type=notification_type,
        due_at=due_at
    )

    db.session.add(notification)

    return 1


def generate_risk_notification(student):
    risk_info = get_student_risk_info(student)
    risk = risk_info["risk_level"]
    current_term = get_current_term()

    if risk == "High":
        return create_notification(
            student.roll_no,
            f"High Risk Alert - {current_term}",
            "You have not met one or more academic completion "
            "milestones. Please contact your Teaching Assistant "
            "for guidance and academic support.",
            "Risk Alert"
        )

    if risk == "Medium":
        return create_notification(
            student.roll_no,
            f"Medium Risk Alert - {current_term}",
            "Your current academic progress indicates that "
            "you may miss an upcoming completion milestone. "
            "Review your remaining courses and projects.",
            "Risk Alert"
        )

    return 0


def generate_milestone_reminder(student):
    risk_info = get_student_risk_info(student)
    terms_elapsed = risk_info["terms_elapsed"]

    if (
        terms_elapsed is None
        or risk_info["status"] != "calculated"
    ):
        return 0

    milestones = get_applicable_milestones(
        student.level, student.level_start_term
    )

    completed_courses, completed_projects = get_student_completion_counts(student)

    completed_courses = completed_courses or 0
    completed_projects = completed_projects or 0

    for deadline, requirement in milestones.items():
        if deadline < terms_elapsed:
            continue

        remaining_courses = max(
            requirement["courses"] - completed_courses, 0
        )

        remaining_projects = max(
            requirement["projects"] - completed_projects, 0
        )

        if remaining_courses == 0 and remaining_projects == 0:
            continue

        terms_remaining = deadline - terms_elapsed + 1

        if terms_remaining > 2:
            return 0

        message = (
            f"Your academic milestone requires completion of "
            f"{requirement['courses']} courses"
        )

        if requirement["projects"] > 0:
            message += f" and {requirement['projects']} projects"

        message += f" by the end of term {deadline}. "

        message += (
            f"You still need to complete "
            f"{remaining_courses} course(s)"
        )

        if student.level == "D":
            message += f" and {remaining_projects} project(s)"

        message += (
            f". Terms remaining, including the current term: "
            f"{terms_remaining}."
        )

        return create_notification(
            student.roll_no,
            f"Academic Milestone Reminder - Term {deadline}",
            message,
            "Academic Reminder"
        )

    return 0


def generate_quiz_notifications(student):
    now = utc_now()
    created = 0

    quizzes = Quiz.query.filter_by(is_active=True).all()

    for quiz in quizzes:
        if quiz.level and quiz.level != student.level:
            continue

        available_from = normalize_datetime(
            quiz.available_from
        )

        available_until = normalize_datetime(
            quiz.available_until
        )

        if available_from and now < available_from:
            continue

        if available_until and now >= available_until:
            continue

        submitted = QuizAttempt.query.filter_by(
            quiz_id=quiz.quiz_id,
            roll_no=student.roll_no,
            status="Submitted"
        ).first()

        if submitted:
            continue

        created += create_notification(
            student.roll_no,
            f"New Quiz Available - Quiz {quiz.quiz_id}",
            f"The quiz '{quiz.title}' is available. "
            "Visit the Quiz section to attempt it.",
            "Quiz Alert",
            quiz.available_until
        )

        if (
            available_until
            and available_until - now <= timedelta(days=2)
        ):
            created += create_notification(
                student.roll_no,
                f"Quiz Deadline Reminder - Quiz {quiz.quiz_id}",
                f"The quiz '{quiz.title}' will close within "
                "48 hours. Complete your attempt before "
                "the deadline.",
                "Quiz Reminder",
                quiz.available_until
            )

    return created


def generate_support_reminders(student):
    now = utc_now()
    created = 0

    records = SupportHistory.query.filter(
        SupportHistory.roll_no == student.roll_no,
        SupportHistory.status.in_(["Open", "In Progress"]),
        SupportHistory.follow_up_at.isnot(None)
    ).all()

    for record in records:
        follow_up = normalize_datetime(record.follow_up_at)

        if follow_up > now + timedelta(days=2):
            continue

        if follow_up <= now:
            title = f"Overdue Support Follow-up - {record.support_id}"

            message = (
                f"Your academic support follow-up with "
                f"{record.ta_name or 'your TA'} is due or overdue. "
                "Please contact your Teaching Assistant."
            )

        else:
            title = f"Upcoming Support Follow-up - {record.support_id}"

            message = (
                f"You have an upcoming academic support "
                f"follow-up with {record.ta_name or 'your TA'}. "
                "Please prepare for the follow-up."
            )

        created += create_notification(
            student.roll_no,
            title,
            message,
            "Support Reminder",
            record.follow_up_at
        )

    return created


def generate_student_notifications(student):
    created = 0

    created += generate_risk_notification(student)
    created += generate_milestone_reminder(student)
    created += generate_quiz_notifications(student)
    created += generate_support_reminders(student)

    return created


@notification_bp.route(
    "/student/notifications/refresh",
    methods=["POST"]
)
@role_required("student")
def refresh_student_notifications():
    student = get_authenticated_user()

    try:
        created = generate_student_notifications(student)

        db.session.commit()

        unread_count = Notification.query.filter_by(
            roll_no=student.roll_no,
            is_read=False
        ).count()

        return jsonify({
            "message": "Notifications refreshed successfully",
            "notifications_created": created,
            "unread_count": unread_count
        }), 200

    except SQLAlchemyError:
        db.session.rollback()

        return jsonify({
            "message": "Unable to refresh notifications"
        }), 500


@notification_bp.route(
    "/admin/notifications/generate",
    methods=["POST"]
)
@role_required("admin")
def generate_all_notifications():
    students = Student.query.all()

    try:
        created = 0

        for student in students:
            created += generate_student_notifications(student)

        db.session.commit()

        return jsonify({
            "message": "Notifications generated successfully",
            "students_processed": len(students),
            "notifications_created": created
        }), 200

    except SQLAlchemyError:
        db.session.rollback()

        return jsonify({
            "message": "Unable to generate notifications"
        }), 500


@notification_bp.route(
    "/student/notifications/read-all",
    methods=["PUT"]
)
@role_required("student")
def mark_all_notifications_read():
    student = get_authenticated_user()

    try:
        updated = Notification.query.filter_by(
            roll_no=student.roll_no,
            is_read=False
        ).update({
            "is_read": True,
            "read_at": utc_now()
        })

        db.session.commit()

        return jsonify({
            "message": "All notifications marked as read",
            "notifications_updated": updated
        }), 200

    except SQLAlchemyError:
        db.session.rollback()

        return jsonify({
            "message": "Unable to update notifications"
        }), 500
