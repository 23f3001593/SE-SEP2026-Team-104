import os
import pytest

os.environ["DATABASE_URL"] = "sqlite:///:memory:"
os.environ["FLASK_SECRET_KEY"] = "pytest-only-secret"

from app import app
from models import (
    db,
    Admin,
    Student,
    TA,
    Course,
    AcademicTerm,
    CourseEnrollment,
    TermProgressCourse
)
from sqlalchemy.exc import IntegrityError
from werkzeug.security import (
    check_password_hash,
    generate_password_hash
)


@pytest.fixture(autouse=True)
def database():
    app.config["TESTING"] = True

    with app.app_context():
        assert db.engine.url.database == ":memory:"

        db.create_all()

        yield

        db.session.remove()
        db.drop_all()


@pytest.fixture
def client():
    with app.test_client() as test_client:
        yield test_client


@pytest.fixture
def student_data():
    return {
        "roll_no": "TEST-STUDENT-001",
        "name": "Test Student",
        "email": "student@example.com",
        "phone": "9876543210",
        "password": "Test@12345",
        "level": "F"
    }


@pytest.fixture
def academic_data():
    student = Student(
        roll_no="TEST-ACADEMIC-001",
        name="Academic Test Student",
        email="academic@example.com",
        password_hash="test-placeholder",
        level="F"
    )

    course = Course(
        course_code="TEST101",
        course_name="Test Course",
        credits=4
    )

    term1 = AcademicTerm(
        term_name="January 2026",
        year=2026,
        month=1
    )

    term2 = AcademicTerm(
        term_name="May 2026",
        year=2026,
        month=5
    )

    db.session.add_all([student, course, term1, term2])
    db.session.commit()

    return student, course, term1, term2


def test_student_registration(client, student_data):
    response = client.post("/api/register", json=student_data)

    assert response.status_code == 201, response.get_json()

    student = db.session.get(Student, student_data["roll_no"])

    assert student is not None
    assert student.name == student_data["name"]
    assert student.email == student_data["email"]
    assert student.level == "F"


def test_student_password_is_hashed(client, student_data):
    response = client.post("/api/register", json=student_data)

    assert response.status_code == 201

    student = db.session.get(Student, student_data["roll_no"])

    assert student.password_hash != student_data["password"]
    assert check_password_hash(
        student.password_hash,
        student_data["password"]
    )


def test_duplicate_student_registration(client, student_data):
    first = client.post("/api/register", json=student_data)
    second = client.post("/api/register", json=student_data)

    assert first.status_code == 201
    assert second.status_code == 409
    assert Student.query.count() == 1


def test_registration_without_phone(client, student_data):
    student_data.pop("phone")

    response = client.post("/api/register", json=student_data)

    assert response.status_code == 400
    assert response.get_json()["message"] == "phone is required"
    assert Student.query.count() == 0


def test_invalid_login_role(client):
    response = client.post("/api/login", json={
        "role": "invalid_role",
        "login_id": "TEST-USER",
        "password": "Test@123"
    })

    assert response.status_code == 400


@pytest.mark.parametrize("endpoint", [
    "/api/admin/profile",
    "/api/student/profile",
    "/api/ta/profile"
])
def test_dashboard_access_without_login(client, endpoint):
    response = client.get(endpoint)

    assert response.status_code == 401


def test_course_history_across_terms(academic_data):
    student, course, term1, term2 = academic_data

    first = CourseEnrollment(
        roll_no=student.roll_no,
        course_code=course.course_code,
        term_id=term1.term_id,
        status="Failed",
        et_score=30
    )

    second = CourseEnrollment(
        roll_no=student.roll_no,
        course_code=course.course_code,
        term_id=term2.term_id,
        status="Completed",
        et_score=80,
        progress_percent=100
    )

    db.session.add_all([first, second])
    db.session.commit()

    records = CourseEnrollment.query.filter_by(
        roll_no=student.roll_no,
        course_code=course.course_code
    ).all()

    assert len(records) == 2

    completed = CourseEnrollment.query.filter_by(
        roll_no=student.roll_no,
        status="Completed"
    ).first()

    assert completed.et_score == 80
    assert completed.progress_percent == 100


def test_duplicate_course_enrollment(academic_data):
    student, course, term1, _ = academic_data

    first = CourseEnrollment(
        roll_no=student.roll_no,
        course_code=course.course_code,
        term_id=term1.term_id
    )

    second = CourseEnrollment(
        roll_no=student.roll_no,
        course_code=course.course_code,
        term_id=term1.term_id
    )

    db.session.add_all([first, second])

    with pytest.raises(IntegrityError):
        db.session.commit()

    db.session.rollback()


def test_course_assessment_records(academic_data):
    student, course, _, _ = academic_data

    assessment = TermProgressCourse(
        roll_no=student.roll_no,
        course_code=course.course_code,
        gaa_score=85,
        quiz1_score=75,
        quiz2_score=80,
        oppe1_score=70,
        oppe2_score=90,
        et_score=85,
        end_sem_eligibility=True
    )

    db.session.add(assessment)
    db.session.commit()

    record = db.session.get(
        TermProgressCourse,
        (student.roll_no, course.course_code)
    )

    assert record.gaa_score == 85
    assert record.quiz1_score == 75
    assert record.quiz2_score == 80
    assert record.oppe1_score == 70
    assert record.oppe2_score == 90
    assert record.et_score == 85
    assert record.end_sem_eligibility is True


@pytest.mark.parametrize("percentage", [-10, 110])
def test_invalid_course_progress(academic_data, percentage):
    student, course, term1, _ = academic_data

    enrollment = CourseEnrollment(
        roll_no=student.roll_no,
        course_code=course.course_code,
        term_id=term1.term_id,
        progress_percent=percentage
    )

    db.session.add(enrollment)

    with pytest.raises(IntegrityError):
        db.session.commit()

    db.session.rollback()


    from models import Admin, TA
from werkzeug.security import generate_password_hash


@pytest.fixture
def role_accounts():
    password = "Test@12345"
    password_hash = generate_password_hash(
        password, method="pbkdf2:sha256"
    )

    admin = Admin(
        login_id="TEST-ADMIN",
        name="Test Admin",
        email="admin@example.com",
        password_hash=password_hash
    )

    student = Student(
        roll_no="TEST-STUDENT",
        name="Test Student",
        email="student@example.com",
        password_hash=password_hash,
        level="F"
    )

    db.session.add_all([admin, student])
    db.session.commit()

    ta = TA(
        roll_no="TEST-STUDENT",
        name="Test TA",
        email="ta@example.com",
        password_hash=password_hash,
        status="Active"
    )

    db.session.add(ta)
    db.session.commit()


@pytest.mark.parametrize("role, login_id", [
    ("admin", "TEST-ADMIN"),
    ("student", "TEST-STUDENT"),
    ("ta", "TEST-STUDENT")
])
def test_role_login_logout(client, role_accounts, role, login_id):
    response = client.post("/api/login", json={
        "role": role,
        "login_id": login_id,
        "password": "Test@12345"
    })

    assert response.status_code == 200
    assert response.get_json()["role"] == role

    response = client.get("/api/me")

    assert response.status_code == 200
    assert response.get_json()["role"] == role

    response = client.post("/api/logout")

    assert response.status_code == 200
    assert client.get("/api/me").status_code == 401


@pytest.mark.parametrize("role, login_id", [
    ("admin", "TEST-ADMIN"),
    ("student", "TEST-STUDENT"),
    ("ta", "TEST-STUDENT")
])
def test_role_password_change(
    client, role_accounts, role, login_id
):
    login_data = {
        "role": role,
        "login_id": login_id,
        "password": "Test@12345"
    }

    assert client.post(
        "/api/login", json=login_data
    ).status_code == 200

    response = client.put("/api/change-password", json={
        "current_password": "Test@12345",
        "new_password": "NewTest@12345"
    })

    assert response.status_code == 200

    client.post("/api/logout")

    assert client.post(
        "/api/login", json=login_data
    ).status_code == 401

    login_data["password"] = "NewTest@12345"

    assert client.post(
        "/api/login", json=login_data
    ).status_code == 200


@pytest.mark.parametrize("role", ["admin", "ta"])
def test_non_student_registration(client, student_data, role):
    student_data["role"] = role

    response = client.post("/api/register", json=student_data)

    assert response.status_code == 403
    assert Student.query.count() == 0


def test_student_cannot_access_admin_dashboard(
    client, role_accounts
):
    client.post("/api/login", json={
        "role": "student",
        "login_id": "TEST-STUDENT",
        "password": "Test@12345"
    })

    response = client.get("/api/admin/profile")

    assert response.status_code == 403


def test_inactive_ta_login(client, role_accounts):
    ta = db.session.get(TA, "TEST-STUDENT")
    ta.status = "Inactive"
    db.session.commit()

    response = client.post("/api/login", json={
        "role": "ta",
        "login_id": "TEST-STUDENT",
        "password": "Test@12345"
    })

    assert response.status_code == 403


def test_inactive_ta_existing_session(client, role_accounts):
    response = client.post("/api/login", json={
        "role": "ta",
        "login_id": "TEST-STUDENT",
        "password": "Test@12345"
    })

    assert response.status_code == 200

    ta = db.session.get(TA, "TEST-STUDENT")
    ta.status = "Inactive"
    db.session.commit()

    assert client.get("/api/me").status_code == 401
    assert client.get("/api/ta/profile").status_code == 401