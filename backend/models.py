from datetime import datetime, timezone
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()


def utc_now():
    return datetime.now(timezone.utc)


class Admin(db.Model):
    __tablename__ = "admins"

    admin_id = db.Column(db.Integer, primary_key=True)
    login_id = db.Column(db.String(20), unique=True, nullable=False)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    phone = db.Column(db.String(15))
    password_hash = db.Column(db.String(255), nullable=False)


class Student(db.Model):
    __tablename__ = "students"

    roll_no = db.Column(db.String(20), primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    phone = db.Column(db.String(15))
    password_hash = db.Column(db.String(255), nullable=False)

    admission_term = db.Column(db.String(20))
    level_start_term = db.Column(db.String(20))
    courses_completed = db.Column(db.Integer, default=0)
    projects_completed = db.Column(db.Integer, default=0)

    quiz_otp = db.Column(db.String(6))
    level = db.Column(db.String(20))
    risk = db.Column(db.String(20))


class TA(db.Model):
    __tablename__ = "tas"

    roll_no = db.Column(
        db.String(20),
        db.ForeignKey("students.roll_no"),
        primary_key=True
    )

    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    phone = db.Column(db.String(15))
    password_hash = db.Column(db.String(255), nullable=False)

    course_code = db.Column(
        db.String(20),
        db.ForeignKey("courses.course_code")
    )

    status = db.Column(
        db.String(20),
        nullable=False,
        default="Active",
        server_default="Active"
    )


class Course(db.Model):
    __tablename__ = "courses"

    course_code = db.Column(db.String(20), primary_key=True)
    course_name = db.Column(db.String(100), nullable=False)
    credits = db.Column(db.Integer)

    prereq_1 = db.Column(
        db.String(20), db.ForeignKey("courses.course_code")
    )
    prereq_2 = db.Column(
        db.String(20), db.ForeignKey("courses.course_code")
    )
    coreq_1 = db.Column(
        db.String(20), db.ForeignKey("courses.course_code")
    )
    coreq_2 = db.Column(
        db.String(20), db.ForeignKey("courses.course_code")
    )


class Project(db.Model):
    __tablename__ = "projects"

    project_code = db.Column(db.String(20), primary_key=True)
    project_name = db.Column(db.String(100), nullable=False)
    credits = db.Column(db.Integer)

    prereq_1 = db.Column(
        db.String(20), db.ForeignKey("courses.course_code")
    )
    prereq_2 = db.Column(
        db.String(20), db.ForeignKey("courses.course_code")
    )
    coreq_1 = db.Column(
        db.String(20), db.ForeignKey("courses.course_code")
    )
    coreq_2 = db.Column(
        db.String(20), db.ForeignKey("courses.course_code")
    )

    prerequisite_project_code = db.Column(
        db.String(20),
        db.ForeignKey(
            "projects.project_code",
            name="fk_projects_prerequisite_project"
        )
    )

    milestone_completion_percent = db.Column(db.Numeric(5, 2))


class StudentProgress(db.Model):
    __tablename__ = "student_progress"

    roll_no = db.Column(
        db.String(20),
        db.ForeignKey("students.roll_no"),
        primary_key=True
    )

    t1c1 = db.Column(
        db.String(20), db.ForeignKey("courses.course_code")
    )
    t1c2 = db.Column(
        db.String(20), db.ForeignKey("courses.course_code")
    )
    t1c3 = db.Column(
        db.String(20), db.ForeignKey("courses.course_code")
    )
    t1c4 = db.Column(
        db.String(20), db.ForeignKey("courses.course_code")
    )

    t1p1 = db.Column(
        db.String(20), db.ForeignKey("projects.project_code")
    )
    t1p2 = db.Column(
        db.String(20), db.ForeignKey("projects.project_code")
    )
    t1p3 = db.Column(
        db.String(20), db.ForeignKey("projects.project_code")
    )
    t1p4 = db.Column(
        db.String(20), db.ForeignKey("projects.project_code")
    )


class TermProgressCourse(db.Model):
    __tablename__ = "term_progress_courses"

    roll_no = db.Column(
        db.String(20),
        db.ForeignKey("students.roll_no"),
        primary_key=True
    )

    course_code = db.Column(
        db.String(20),
        db.ForeignKey("courses.course_code"),
        primary_key=True
    )

    gaa_score = db.Column(db.Numeric(5, 2))
    quiz1_score = db.Column(db.Numeric(5, 2))
    quiz2_score = db.Column(db.Numeric(5, 2))
    end_sem_eligibility = db.Column(db.Boolean)
    oppe_eligibility = db.Column(db.Boolean)
    et_score = db.Column(db.Numeric(5, 2))
    oppe1_score = db.Column(db.Numeric(5, 2))
    oppe2_score = db.Column(db.Numeric(5, 2))


class TermProgressProject(db.Model):
    __tablename__ = "term_progress_projects"

    roll_no = db.Column(
        db.String(20),
        db.ForeignKey("students.roll_no"),
        primary_key=True
    )

    project_code = db.Column(
        db.String(20),
        db.ForeignKey("projects.project_code"),
        primary_key=True
    )

    milestones_submitted_percent = db.Column(db.Numeric(5, 2))
    level_1_viva_score = db.Column(db.Numeric(5, 2))
    level_2_viva_score = db.Column(db.Numeric(5, 2))


class AcademicTerm(db.Model):
    __tablename__ = "academic_terms"

    term_id = db.Column(db.Integer, primary_key=True)
    term_name = db.Column(db.String(20), unique=True, nullable=False)
    year = db.Column(db.Integer, nullable=False)
    month = db.Column(db.Integer, nullable=False)

    start_date = db.Column(db.Date)
    end_date = db.Column(db.Date)

    __table_args__ = (
        db.UniqueConstraint(
            "year", "month", name="uq_academic_term"
        ),
        db.CheckConstraint(
            "month IN (1, 5, 9)", name="ck_academic_term_month"
        ),
    )


class CurriculumCourse(db.Model):
    __tablename__ = "curriculum_courses"

    curriculum_id = db.Column(db.Integer, primary_key=True)
    level = db.Column(db.String(20), nullable=False)

    course_code = db.Column(
        db.String(20),
        db.ForeignKey("courses.course_code"),
        nullable=False
    )

    is_required = db.Column(
        db.Boolean, default=True, nullable=False
    )

    alternative_group = db.Column(db.String(50))
    pathway = db.Column(db.String(50))

    __table_args__ = (
        db.UniqueConstraint(
            "level", "course_code",
            name="uq_curriculum_course"
        ),
    )


class CurriculumProject(db.Model):
    __tablename__ = "curriculum_projects"

    curriculum_id = db.Column(db.Integer, primary_key=True)
    level = db.Column(db.String(20), nullable=False)

    project_code = db.Column(
        db.String(20),
        db.ForeignKey("projects.project_code"),
        nullable=False
    )

    is_required = db.Column(
        db.Boolean, default=True, nullable=False
    )

    alternative_group = db.Column(db.String(50))
    pathway = db.Column(db.String(50))

    __table_args__ = (
        db.UniqueConstraint(
            "level", "project_code",
            name="uq_curriculum_project"
        ),
    )


class CourseEnrollment(db.Model):
    __tablename__ = "course_enrollments"

    enrollment_id = db.Column(db.Integer, primary_key=True)

    roll_no = db.Column(
        db.String(20),
        db.ForeignKey("students.roll_no"),
        nullable=False,
        index=True
    )

    course_code = db.Column(
        db.String(20),
        db.ForeignKey("courses.course_code"),
        nullable=False,
        index=True
    )

    term_id = db.Column(
        db.Integer,
        db.ForeignKey("academic_terms.term_id"),
        nullable=False
    )

    status = db.Column(
        db.String(20), nullable=False, default="Enrolled"
    )

    progress_percent = db.Column(db.Numeric(5, 2))
    risk = db.Column(db.String(20), default="Insufficient data")

    gaa_score = db.Column(db.Numeric(5, 2))
    quiz1_score = db.Column(db.Numeric(5, 2))
    quiz2_score = db.Column(db.Numeric(5, 2))
    oppe1_score = db.Column(db.Numeric(5, 2))
    oppe2_score = db.Column(db.Numeric(5, 2))
    et_score = db.Column(db.Numeric(5, 2))

    end_sem_eligibility = db.Column(db.Boolean)
    oppe_eligibility = db.Column(db.Boolean)

    enrolled_at = db.Column(
        db.DateTime(timezone=True), default=utc_now
    )
    completed_at = db.Column(db.DateTime(timezone=True))

    __table_args__ = (
        db.UniqueConstraint(
            "roll_no", "course_code", "term_id",
            name="uq_course_enrollment"
        ),
        db.CheckConstraint(
            "progress_percent BETWEEN 0 AND 100",
            name="ck_course_progress"
        ),
        db.CheckConstraint(
            "status IN ('Enrolled', 'Completed', 'Failed', 'Withdrawn')",
            name="ck_course_enrollment_status"
        ),
    )


class ProjectEnrollment(db.Model):
    __tablename__ = "project_enrollments"

    enrollment_id = db.Column(db.Integer, primary_key=True)

    roll_no = db.Column(
        db.String(20),
        db.ForeignKey("students.roll_no"),
        nullable=False,
        index=True
    )

    project_code = db.Column(
        db.String(20),
        db.ForeignKey("projects.project_code"),
        nullable=False,
        index=True
    )

    term_id = db.Column(
        db.Integer,
        db.ForeignKey("academic_terms.term_id"),
        nullable=False
    )

    status = db.Column(
        db.String(20), nullable=False, default="Enrolled"
    )

    progress_percent = db.Column(db.Numeric(5, 2))
    risk = db.Column(db.String(20), default="Insufficient data")

    milestones_submitted_percent = db.Column(db.Numeric(5, 2))
    level_1_viva_score = db.Column(db.Numeric(5, 2))
    level_2_viva_score = db.Column(db.Numeric(5, 2))

    enrolled_at = db.Column(
        db.DateTime(timezone=True), default=utc_now
    )
    completed_at = db.Column(db.DateTime(timezone=True))

    __table_args__ = (
        db.UniqueConstraint(
            "roll_no", "project_code", "term_id",
            name="uq_project_enrollment"
        ),
        db.CheckConstraint(
            "progress_percent BETWEEN 0 AND 100",
            name="ck_project_progress"
        ),
        db.CheckConstraint(
            "milestones_submitted_percent BETWEEN 0 AND 100",
            name="ck_project_milestones"
        ),
        db.CheckConstraint(
            "status IN ('Enrolled', 'Completed', 'Failed', 'Withdrawn')",
            name="ck_project_enrollment_status"
        ),
    )


class TACourseAssignment(db.Model):
    __tablename__ = "ta_course_assignments"

    assignment_id = db.Column(db.Integer, primary_key=True)

    ta_id = db.Column(
        db.String(20),
        db.ForeignKey("tas.roll_no", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    course_code = db.Column(
        db.String(20),
        db.ForeignKey("courses.course_code"),
        nullable=False,
        index=True
    )

    term_id = db.Column(
        db.Integer,
        db.ForeignKey("academic_terms.term_id"),
        nullable=False
    )

    is_active = db.Column(db.Boolean, default=True, nullable=False)
    assigned_at = db.Column(
        db.DateTime(timezone=True), default=utc_now
    )

    __table_args__ = (
        db.UniqueConstraint(
            "ta_id", "course_code", "term_id",
            name="uq_ta_course_assignment"
        ),
    )


class TAProjectAssignment(db.Model):
    __tablename__ = "ta_project_assignments"

    assignment_id = db.Column(db.Integer, primary_key=True)

    ta_id = db.Column(
        db.String(20),
        db.ForeignKey("tas.roll_no", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    project_code = db.Column(
        db.String(20),
        db.ForeignKey("projects.project_code"),
        nullable=False,
        index=True
    )

    term_id = db.Column(
        db.Integer,
        db.ForeignKey("academic_terms.term_id"),
        nullable=False
    )

    is_active = db.Column(db.Boolean, default=True, nullable=False)
    assigned_at = db.Column(
        db.DateTime(timezone=True), default=utc_now
    )

    __table_args__ = (
        db.UniqueConstraint(
            "ta_id", "project_code", "term_id",
            name="uq_ta_project_assignment"
        ),
    )


class Notification(db.Model):
    __tablename__ = "notifications"

    notification_id = db.Column(db.Integer, primary_key=True)

    roll_no = db.Column(
        db.String(20),
        db.ForeignKey("students.roll_no"),
        nullable=False,
        index=True
    )

    title = db.Column(db.String(200), nullable=False)
    message = db.Column(db.Text, nullable=False)
    notification_type = db.Column(
        db.String(30), default="General", nullable=False
    )

    is_read = db.Column(db.Boolean, default=False, nullable=False)

    created_at = db.Column(
        db.DateTime(timezone=True), default=utc_now, nullable=False
    )

    due_at = db.Column(db.DateTime(timezone=True))
    read_at = db.Column(db.DateTime(timezone=True))


class Quiz(db.Model):
    __tablename__ = "quizzes"

    quiz_id = db.Column(db.Integer, primary_key=True)

    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text)
    level = db.Column(db.String(20))
    version = db.Column(db.Integer, default=1, nullable=False)

    is_active = db.Column(db.Boolean, default=False, nullable=False)
    duration_minutes = db.Column(db.Integer)

    created_by = db.Column(
        db.Integer,
        db.ForeignKey("admins.admin_id", ondelete="SET NULL")
    )

    created_at = db.Column(
        db.DateTime(timezone=True), default=utc_now, nullable=False
    )

    available_from = db.Column(db.DateTime(timezone=True))
    available_until = db.Column(db.DateTime(timezone=True))

    __table_args__ = (
        db.UniqueConstraint(
            "title", "version", name="uq_quiz_version"
        ),
    )


class QuizQuestion(db.Model):
    __tablename__ = "quiz_questions"

    question_id = db.Column(db.Integer, primary_key=True)

    quiz_id = db.Column(
        db.Integer,
        db.ForeignKey("quizzes.quiz_id"),
        nullable=False,
        index=True
    )

    question_text = db.Column(db.Text, nullable=False)
    marks = db.Column(db.Numeric(6, 2), default=1, nullable=False)
    question_order = db.Column(db.Integer, nullable=False)

    __table_args__ = (
        db.UniqueConstraint(
            "quiz_id", "question_order",
            name="uq_quiz_question_order"
        ),
        db.CheckConstraint(
            "marks > 0", name="ck_question_marks"
        ),
    )


class QuizOption(db.Model):
    __tablename__ = "quiz_options"

    option_id = db.Column(db.Integer, primary_key=True)

    question_id = db.Column(
        db.Integer,
        db.ForeignKey("quiz_questions.question_id"),
        nullable=False,
        index=True
    )

    option_text = db.Column(db.Text, nullable=False)
    is_correct = db.Column(db.Boolean, default=False, nullable=False)
    option_order = db.Column(db.Integer, nullable=False)

    __table_args__ = (
        db.UniqueConstraint(
            "question_id", "option_order",
            name="uq_quiz_option_order"
        ),
    )


class QuizAttempt(db.Model):
    __tablename__ = "quiz_attempts"

    attempt_id = db.Column(db.Integer, primary_key=True)

    quiz_id = db.Column(
        db.Integer,
        db.ForeignKey("quizzes.quiz_id"),
        nullable=False
    )

    roll_no = db.Column(
        db.String(20),
        db.ForeignKey("students.roll_no"),
        nullable=False,
        index=True
    )

    score = db.Column(db.Numeric(8, 2))
    total_marks = db.Column(db.Numeric(8, 2))

    status = db.Column(
        db.String(20), default="In Progress", nullable=False
    )

    started_at = db.Column(
        db.DateTime(timezone=True), default=utc_now, nullable=False
    )

    submitted_at = db.Column(db.DateTime(timezone=True))

    __table_args__ = (
        db.CheckConstraint(
            "status IN ('In Progress', 'Submitted', 'Expired')",
            name="ck_quiz_attempt_status"
        ),
    )


class QuizAnswer(db.Model):
    __tablename__ = "quiz_answers"

    answer_id = db.Column(db.Integer, primary_key=True)

    attempt_id = db.Column(
        db.Integer,
        db.ForeignKey("quiz_attempts.attempt_id"),
        nullable=False,
        index=True
    )

    question_id = db.Column(
        db.Integer,
        db.ForeignKey("quiz_questions.question_id"),
        nullable=False
    )

    selected_option_id = db.Column(
        db.Integer,
        db.ForeignKey("quiz_options.option_id")
    )

    is_correct = db.Column(db.Boolean)
    marks_awarded = db.Column(db.Numeric(6, 2))

    __table_args__ = (
        db.UniqueConstraint(
            "attempt_id", "question_id",
            name="uq_quiz_answer"
        ),
    )


class SupportHistory(db.Model):
    __tablename__ = "support_history"

    support_id = db.Column(db.Integer, primary_key=True)

    roll_no = db.Column(
        db.String(20),
        db.ForeignKey("students.roll_no"),
        nullable=False,
        index=True
    )

    ta_id = db.Column(
        db.String(20),
        db.ForeignKey("tas.roll_no", ondelete="SET NULL")
    )

    ta_name = db.Column(db.String(100), nullable=False)

    course_enrollment_id = db.Column(
        db.Integer,
        db.ForeignKey("course_enrollments.enrollment_id")
    )

    project_enrollment_id = db.Column(
        db.Integer,
        db.ForeignKey("project_enrollments.enrollment_id")
    )

    issue = db.Column(db.Text, nullable=False)
    action_taken = db.Column(db.Text)
    recommendation = db.Column(db.Text)

    status = db.Column(
        db.String(20), default="Open", nullable=False
    )

    created_at = db.Column(
        db.DateTime(timezone=True), default=utc_now, nullable=False
    )

    follow_up_at = db.Column(db.DateTime(timezone=True))
    resolved_at = db.Column(db.DateTime(timezone=True))

    __table_args__ = (
        db.CheckConstraint(
            """
            (course_enrollment_id IS NOT NULL
             AND project_enrollment_id IS NULL)
            OR
            (course_enrollment_id IS NULL
             AND project_enrollment_id IS NOT NULL)
            """,
            name="ck_support_enrollment"
        ),
        db.CheckConstraint(
            "status IN ('Open', 'In Progress', 'Resolved')",
            name="ck_support_status"
        ),
    )


class AuditLog(db.Model):
    __tablename__ = "audit_logs"

    log_id = db.Column(db.Integer, primary_key=True)

    actor_admin_id = db.Column(
        db.Integer,
        db.ForeignKey("admins.admin_id", ondelete="SET NULL")
    )

    actor_login_id = db.Column(db.String(20), nullable=False)
    actor_name = db.Column(db.String(100), nullable=False)

    action = db.Column(db.String(50), nullable=False)
    entity_type = db.Column(db.String(50), nullable=False)
    entity_id = db.Column(db.String(50))

    description = db.Column(db.Text)
    old_values = db.Column(db.JSON)
    new_values = db.Column(db.JSON)

    created_at = db.Column(
        db.DateTime(timezone=True),
        default=utc_now,
        nullable=False,
        index=True
    )