
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()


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


class Course(db.Model):
    __tablename__ = "courses"

    course_code = db.Column(db.String(20), primary_key=True)
    course_name = db.Column(db.String(100), nullable=False)
    credits = db.Column(db.Integer)

    prereq_1 = db.Column(db.String(20), db.ForeignKey("courses.course_code"))
    prereq_2 = db.Column(db.String(20), db.ForeignKey("courses.course_code"))
    coreq_1 = db.Column(db.String(20), db.ForeignKey("courses.course_code"))
    coreq_2 = db.Column(db.String(20), db.ForeignKey("courses.course_code"))


class Project(db.Model):
    __tablename__ = "projects"

    project_code = db.Column(db.String(20), primary_key=True)
    project_name = db.Column(db.String(100), nullable=False)
    credits = db.Column(db.Integer)

    prereq_1 = db.Column(db.String(20), db.ForeignKey("courses.course_code"))
    prereq_2 = db.Column(db.String(20), db.ForeignKey("courses.course_code"))
    coreq_1 = db.Column(db.String(20), db.ForeignKey("courses.course_code"))
    coreq_2 = db.Column(db.String(20), db.ForeignKey("courses.course_code"))

    milestone_completion_percent = db.Column(db.Numeric(5, 2))


class StudentProgress(db.Model):
    __tablename__ = "student_progress"

    roll_no = db.Column(
        db.String(20),
        db.ForeignKey("students.roll_no"),
        primary_key=True
    )
    t1c1 = db.Column(db.String(20), db.ForeignKey("courses.course_code"))
    t1c2 = db.Column(db.String(20), db.ForeignKey("courses.course_code"))
    t1c3 = db.Column(db.String(20), db.ForeignKey("courses.course_code"))
    t1c4 = db.Column(db.String(20), db.ForeignKey("courses.course_code"))

    t1p1 = db.Column(db.String(20), db.ForeignKey("projects.project_code"))
    t1p2 = db.Column(db.String(20), db.ForeignKey("projects.project_code"))
    t1p3 = db.Column(db.String(20), db.ForeignKey("projects.project_code"))
    t1p4 = db.Column(db.String(20), db.ForeignKey("projects.project_code"))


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
