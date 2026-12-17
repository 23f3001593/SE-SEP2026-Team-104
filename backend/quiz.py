import secrets
from datetime import datetime, timezone, timedelta
from decimal import Decimal, InvalidOperation

from flask import Blueprint, request, jsonify
from sqlalchemy.exc import SQLAlchemyError

from models import (
    db,
    Quiz,
    QuizQuestion,
    QuizOption,
    QuizAttempt,
    QuizAnswer,
    utc_now
)

from auth import role_required, get_authenticated_user


quiz_bp = Blueprint("quiz", __name__)


def normalize_datetime(value):
    if value is None:
        return None

    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)

    return value.astimezone(timezone.utc)


def parse_datetime(value):
    if value is None:
        return None

    if not isinstance(value, str):
        raise ValueError("Invalid date and time")

    result = datetime.fromisoformat(
        value.replace("Z", "+00:00")
    )

    if result.tzinfo is None:
        raise ValueError("Timezone is required")

    return normalize_datetime(result)


def format_datetime(value):
    value = normalize_datetime(value)
    return value.isoformat() if value else None


def number(value):
    return float(value) if value is not None else None


def get_json_data():
    data = request.get_json(silent=True)
    return data if isinstance(data, dict) else None


def get_questions(quiz_id):
    return QuizQuestion.query.filter_by(
        quiz_id=quiz_id
    ).order_by(QuizQuestion.question_order).all()


def get_options(question_id):
    return QuizOption.query.filter_by(
        question_id=question_id
    ).order_by(QuizOption.option_order).all()


def get_total_marks(quiz_id):
    return sum(
        (question.marks for question in get_questions(quiz_id)),
        Decimal("0")
    )


def quiz_to_dict(quiz):
    return {
        "quiz_id": quiz.quiz_id,
        "title": quiz.title,
        "description": quiz.description,
        "level": quiz.level,
        "version": quiz.version,
        "is_active": quiz.is_active,
        "duration_minutes": quiz.duration_minutes,
        "question_count": QuizQuestion.query.filter_by(
            quiz_id=quiz.quiz_id
        ).count(),
        "total_marks": number(get_total_marks(quiz.quiz_id)),
        "available_from": format_datetime(quiz.available_from),
        "available_until": format_datetime(quiz.available_until),
        "created_at": format_datetime(quiz.created_at)
    }


def question_to_dict(question, reveal_answers=False):
    options = []

    for option in get_options(question.question_id):
        result = {
            "option_id": option.option_id,
            "option_text": option.option_text,
            "option_order": option.option_order
        }

        if reveal_answers:
            result["is_correct"] = option.is_correct

        options.append(result)

    return {
        "question_id": question.question_id,
        "question_text": question.question_text,
        "question_order": question.question_order,
        "marks": number(question.marks),
        "options": options
    }


def quiz_is_available(quiz, student):
    now = utc_now()

    if not quiz.is_active:
        return False

    if quiz.level and quiz.level != student.level:
        return False

    available_from = normalize_datetime(quiz.available_from)
    available_until = normalize_datetime(quiz.available_until)

    if available_from and now < available_from:
        return False

    if available_until and now >= available_until:
        return False

    return True


def get_attempt_deadline(attempt, quiz):
    deadlines = []

    if quiz.duration_minutes:
        deadlines.append(
            normalize_datetime(attempt.started_at)
            + timedelta(minutes=quiz.duration_minutes)
        )

    if quiz.available_until:
        deadlines.append(
            normalize_datetime(quiz.available_until)
        )

    return min(deadlines) if deadlines else None


def attempt_is_expired(attempt, quiz):
    deadline = get_attempt_deadline(attempt, quiz)

    return deadline is not None and utc_now() >= deadline


def expire_attempt(attempt):
    attempt.status = "Expired"
    attempt.submitted_at = utc_now()


def attempt_to_dict(attempt):
    quiz = db.session.get(Quiz, attempt.quiz_id)

    return {
        "attempt_id": attempt.attempt_id,
        "quiz_id": attempt.quiz_id,
        "quiz_title": quiz.title if quiz else None,
        "roll_no": attempt.roll_no,
        "score": number(attempt.score),
        "total_marks": number(attempt.total_marks),
        "status": attempt.status,
        "started_at": format_datetime(attempt.started_at),
        "submitted_at": format_datetime(attempt.submitted_at),
        "deadline": format_datetime(
            get_attempt_deadline(attempt, quiz)
        ) if quiz else None
    }


def commit_changes():
    try:
        db.session.commit()
        return None

    except SQLAlchemyError:
        db.session.rollback()

        return jsonify({
            "message": "Database operation failed"
        }), 500


def validate_questions(questions):
    if not isinstance(questions, list) or not questions:
        raise ValueError("At least one question is required")

    validated = []

    for question in questions:
        if not isinstance(question, dict):
            raise ValueError("Invalid question")

        text = question.get("question_text")

        if not isinstance(text, str) or not text.strip():
            raise ValueError("Question text is required")

        try:
            marks = Decimal(str(question.get("marks", 1)))

            if (
                not marks.is_finite()
                or marks <= 0
                or marks > Decimal("9999.99")
                or marks != marks.quantize(Decimal("0.01"))
            ):
                raise ValueError("Invalid question marks")

        except (InvalidOperation, ValueError):
            raise ValueError("Invalid question marks")

        options = question.get("options")

        if not isinstance(options, list) or len(options) < 2:
            raise ValueError(
                "Each question requires at least two options"
            )

        validated_options = []

        for option in options:
            if not isinstance(option, dict):
                raise ValueError("Invalid option")

            option_text = option.get("option_text")
            is_correct = option.get("is_correct", False)

            if (
                not isinstance(option_text, str)
                or not option_text.strip()
                or not isinstance(is_correct, bool)
            ):
                raise ValueError("Invalid option data")

            validated_options.append({
                "option_text": option_text.strip(),
                "is_correct": is_correct
            })

        correct_count = sum(
            option["is_correct"]
            for option in validated_options
        )

        if correct_count != 1:
            raise ValueError(
                "Each question must have exactly one correct answer"
            )

        validated.append({
            "question_text": text.strip(),
            "marks": marks,
            "options": validated_options
        })

    total = sum(
        (question["marks"] for question in validated),
        Decimal("0")
    )

    if total > Decimal("999999.99"):
        raise ValueError("Total quiz marks exceed allowed limit")

    return validated


@quiz_bp.route("/admin/quizzes", methods=["POST"])
@role_required("admin")
def create_quiz():
    data = get_json_data()

    if data is None:
        return jsonify({"message": "Invalid JSON request"}), 400

    title = data.get("title")
    description = data.get("description")
    level = data.get("level")
    duration = data.get("duration_minutes")
    is_active = data.get("is_active", False)

    if (
        not isinstance(title, str)
        or not title.strip()
        or len(title.strip()) > 200
    ):
        return jsonify({"message": "Invalid quiz title"}), 400

    title = title.strip()

    if description is not None and not isinstance(description, str):
        return jsonify({"message": "Invalid description"}), 400

    if level not in (None, "F", "D"):
        return jsonify({"message": "Invalid level"}), 400

    if duration is not None and (
        type(duration) is not int or duration <= 0
    ):
        return jsonify({"message": "Invalid duration"}), 400

    if not isinstance(is_active, bool):
        return jsonify({"message": "Invalid activation status"}), 400

    try:
        available_from = parse_datetime(
            data.get("available_from")
        )

        available_until = parse_datetime(
            data.get("available_until")
        )

        if (
            available_from
            and available_until
            and available_from >= available_until
        ):
            raise ValueError("Invalid availability period")

        questions = validate_questions(data.get("questions"))

    except (ValueError, OverflowError) as error:
        return jsonify({"message": str(error)}), 400

    latest = Quiz.query.filter_by(
        title=title
    ).order_by(Quiz.version.desc()).first()

    version = latest.version + 1 if latest else 1

    admin = get_authenticated_user()

    quiz = Quiz(
        title=title,
        description=description,
        level=level,
        version=version,
        duration_minutes=duration,
        is_active=is_active,
        created_by=admin.admin_id,
        available_from=available_from,
        available_until=available_until
    )

    try:
        db.session.add(quiz)
        db.session.flush()

        for question_order, item in enumerate(questions, 1):
            question = QuizQuestion(
                quiz_id=quiz.quiz_id,
                question_text=item["question_text"],
                marks=item["marks"],
                question_order=question_order
            )

            db.session.add(question)
            db.session.flush()

            for option_order, option in enumerate(
                item["options"], 1
            ):
                db.session.add(QuizOption(
                    question_id=question.question_id,
                    option_text=option["option_text"],
                    is_correct=option["is_correct"],
                    option_order=option_order
                ))

        db.session.commit()

    except SQLAlchemyError:
        db.session.rollback()

        return jsonify({
            "message": "Quiz creation failed"
        }), 409

    return jsonify({
        "message": "Quiz created successfully",
        "quiz": quiz_to_dict(quiz)
    }), 201


@quiz_bp.route("/admin/quizzes", methods=["GET"])
@role_required("admin")
def get_admin_quizzes():
    quizzes = Quiz.query.order_by(
        Quiz.created_at.desc()
    ).all()

    return jsonify({
        "quizzes": [quiz_to_dict(quiz) for quiz in quizzes],
        "total": len(quizzes)
    }), 200


@quiz_bp.route("/admin/quizzes/<int:quiz_id>", methods=["GET"])
@role_required("admin")
def get_admin_quiz_details(quiz_id):
    quiz = db.session.get(Quiz, quiz_id)

    if not quiz:
        return jsonify({"message": "Quiz not found"}), 404

    result = quiz_to_dict(quiz)

    result["questions"] = [
        question_to_dict(question, reveal_answers=True)
        for question in get_questions(quiz_id)
    ]

    return jsonify(result), 200


@quiz_bp.route(
    "/admin/quizzes/<int:quiz_id>/status",
    methods=["PUT"]
)
@role_required("admin")
def update_quiz_status(quiz_id):
    quiz = db.session.get(Quiz, quiz_id)

    if not quiz:
        return jsonify({"message": "Quiz not found"}), 404

    data = get_json_data()

    if data is None or not isinstance(data.get("is_active"), bool):
        return jsonify({"message": "Invalid activation status"}), 400

    if data["is_active"] and not get_questions(quiz_id):
        return jsonify({"message": "Quiz has no questions"}), 400

    quiz.is_active = data["is_active"]

    error = commit_changes()

    if error:
        return error

    return jsonify({
        "message": "Quiz status updated",
        "quiz": quiz_to_dict(quiz)
    }), 200


@quiz_bp.route("/student/quizzes", methods=["GET"])
@role_required("student")
def get_available_quizzes():
    student = get_authenticated_user()

    quizzes = Quiz.query.filter_by(
        is_active=True
    ).order_by(Quiz.created_at.desc()).all()

    available = [
        quiz_to_dict(quiz)
        for quiz in quizzes
        if quiz_is_available(quiz, student)
    ]

    return jsonify({
        "quizzes": available,
        "total": len(available)
    }), 200


@quiz_bp.route(
    "/student/quizzes/<int:quiz_id>",
    methods=["GET"]
)
@role_required("student")
def get_student_quiz_details(quiz_id):
    student = get_authenticated_user()
    quiz = db.session.get(Quiz, quiz_id)

    if not quiz or not quiz_is_available(quiz, student):
        return jsonify({"message": "Quiz unavailable"}), 404

    return jsonify(quiz_to_dict(quiz)), 200


@quiz_bp.route(
    "/student/quizzes/<int:quiz_id>/start",
    methods=["POST"]
)
@role_required("student")
def start_quiz(quiz_id):
    student = get_authenticated_user()

    quiz = Quiz.query.filter_by(
        quiz_id=quiz_id
    ).with_for_update().first()

    if not quiz or not quiz_is_available(quiz, student):
        return jsonify({"message": "Quiz unavailable"}), 404

    attempt = QuizAttempt.query.filter_by(
        quiz_id=quiz_id,
        roll_no=student.roll_no,
        status="In Progress"
    ).order_by(QuizAttempt.attempt_id.desc()).first()

    if attempt and attempt_is_expired(attempt, quiz):
        expire_attempt(attempt)
        attempt = None

    created = attempt is None

    if created:
        questions = get_questions(quiz_id)

        if not questions:
            return jsonify({"message": "Quiz has no questions"}), 400

        attempt = QuizAttempt(
            quiz_id=quiz_id,
            roll_no=student.roll_no,
            total_marks=get_total_marks(quiz_id),
            status="In Progress"
        )

        db.session.add(attempt)

    error = commit_changes()

    if error:
        return error

    return jsonify({
        "attempt": attempt_to_dict(attempt),
        "questions": [
            question_to_dict(question)
            for question in get_questions(quiz_id)
        ]
    }), 201 if created else 200


@quiz_bp.route(
    "/student/quiz-attempts/<int:attempt_id>/submit",
    methods=["POST"]
)
@role_required("student")
def submit_quiz(attempt_id):
    student = get_authenticated_user()

    attempt = QuizAttempt.query.filter_by(
        attempt_id=attempt_id,
        roll_no=student.roll_no
    ).with_for_update().first()

    if not attempt:
        return jsonify({"message": "Attempt not found"}), 404

    if attempt.status != "In Progress":
        return jsonify({
            "message": "Attempt is already closed"
        }), 409

    quiz = db.session.get(Quiz, attempt.quiz_id)

    if attempt_is_expired(attempt, quiz):
        expire_attempt(attempt)

        error = commit_changes()

        if error:
            return error

        return jsonify({"message": "Quiz time expired"}), 409

    data = get_json_data()

    if data is None or not isinstance(data.get("answers"), list):
        return jsonify({"message": "Invalid answers"}), 400

    questions = get_questions(quiz.quiz_id)

    question_map = {
        question.question_id: question
        for question in questions
    }

    selected_answers = {}

    for answer in data["answers"]:
        if not isinstance(answer, dict):
            return jsonify({"message": "Invalid answer"}), 400

        question_id = answer.get("question_id")
        option_id = answer.get("selected_option_id")

        if (
            type(question_id) is not int
            or question_id not in question_map
            or question_id in selected_answers
        ):
            return jsonify({"message": "Invalid question ID"}), 400

        if option_id is not None:
            if type(option_id) is not int:
                return jsonify({"message": "Invalid option ID"}), 400

            option = db.session.get(QuizOption, option_id)

            if not option or option.question_id != question_id:
                return jsonify({
                    "message": "Option does not belong to question"
                }), 400

        selected_answers[question_id] = option_id

    score = Decimal("0")

    for question in questions:
        option_id = selected_answers.get(question.question_id)

        option = (
            db.session.get(QuizOption, option_id)
            if option_id is not None else None
        )

        is_correct = bool(option and option.is_correct)

        marks_awarded = (
            question.marks if is_correct else Decimal("0")
        )

        score += marks_awarded

        db.session.add(QuizAnswer(
            attempt_id=attempt.attempt_id,
            question_id=question.question_id,
            selected_option_id=option_id,
            is_correct=is_correct,
            marks_awarded=marks_awarded
        ))

    attempt.score = score
    attempt.status = "Submitted"
    attempt.submitted_at = utc_now()

    student.quiz_otp = str(secrets.randbelow(900000) + 100000)

    error = commit_changes()

    if error:
        return error

    return jsonify({
        "message": "Quiz submitted successfully",
        "attempt": attempt_to_dict(attempt),
        "quiz_otp": student.quiz_otp
    }), 200


@quiz_bp.route("/student/quiz-history", methods=["GET"])
@role_required("student")
def get_quiz_history():
    student = get_authenticated_user()

    attempts = QuizAttempt.query.filter_by(
        roll_no=student.roll_no
    ).order_by(QuizAttempt.started_at.desc()).all()

    changed = False

    for attempt in attempts:
        if attempt.status != "In Progress":
            continue

        quiz = db.session.get(Quiz, attempt.quiz_id)

        if quiz and attempt_is_expired(attempt, quiz):
            expire_attempt(attempt)
            changed = True

    if changed:
        error = commit_changes()

        if error:
            return error

    return jsonify({
        "attempts": [
            attempt_to_dict(attempt)
            for attempt in attempts
        ],
        "total": len(attempts)
    }), 200


@quiz_bp.route(
    "/student/quiz-attempts/<int:attempt_id>",
    methods=["GET"]
)
@role_required("student")
def get_attempt_details(attempt_id):
    student = get_authenticated_user()

    attempt = QuizAttempt.query.filter_by(
        attempt_id=attempt_id,
        roll_no=student.roll_no
    ).first()

    if not attempt:
        return jsonify({"message": "Attempt not found"}), 404

    quiz = db.session.get(Quiz, attempt.quiz_id)

    if (
        attempt.status == "In Progress"
        and attempt_is_expired(attempt, quiz)
    ):
        expire_attempt(attempt)

        error = commit_changes()

        if error:
            return error

    submitted = attempt.status == "Submitted"

    answers = {
        answer.question_id: answer
        for answer in QuizAnswer.query.filter_by(
            attempt_id=attempt_id
        ).all()
    }

    questions = []

    for question in get_questions(attempt.quiz_id):
        result = question_to_dict(
            question,
            reveal_answers=submitted
        )

        if submitted:
            answer = answers.get(question.question_id)

            result.update({
                "selected_option_id": (
                    answer.selected_option_id if answer else None
                ),
                "is_correct": (
                    answer.is_correct if answer else False
                ),
                "marks_awarded": (
                    number(answer.marks_awarded) if answer else 0
                )
            })

        questions.append(result)

    return jsonify({
        "attempt": attempt_to_dict(attempt),
        "questions": questions
    }), 200


@quiz_bp.route(
    "/admin/quizzes/<int:quiz_id>/attempts",
    methods=["GET"]
)
@role_required("admin")
def get_admin_quiz_attempts(quiz_id):
    if not db.session.get(Quiz, quiz_id):
        return jsonify({"message": "Quiz not found"}), 404

    attempts = QuizAttempt.query.filter_by(
        quiz_id=quiz_id
    ).order_by(QuizAttempt.started_at.desc()).all()

    return jsonify({
        "attempts": [
            attempt_to_dict(attempt)
            for attempt in attempts
        ],
        "total": len(attempts)
    }), 200
