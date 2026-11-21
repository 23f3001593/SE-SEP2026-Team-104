
import pytest
from app import app


@pytest.fixture
def client():
    app.config["TESTING"] = True

    with app.test_client() as test_client:
        yield test_client


def test_backend_health_check(client):
    # API being tested: GET /

    response = client.get("/")

    # Expected output
    expected_status = 200
    expected_message = "Student Risk Identification Backend"
    expected_state = "running"

    # Actual output
    actual_data = response.get_json()

    # Verify expected vs actual
    assert response.status_code == expected_status
    assert actual_data["message"] == expected_message
    assert actual_data["status"] == expected_state




def test_login_invalid_role(client):
    # API being tested: POST /api/login

    # Input
    login_data = {
        "role": "invalid_role",
        "login_id": "TEST-USER-01",
        "password": "Test@123"
    }

    response = client.post("/api/login", json=login_data)

    # Expected output
    expected_status = 400

    # Actual output
    actual_status = response.status_code

    # Verify expected vs actual
    assert actual_status == expected_status



def test_admin_access_without_login(client):
    # API being tested: GET /api/admin/profile

    # Input: Request without login or session cookie
    response = client.get("/api/admin/profile")

    # Expected output
    expected_status = 401

    # Actual output
    actual_status = response.status_code

    # Verify expected vs actual
    assert actual_status == expected_status




def test_student_registration(client):
    # API being tested: POST /api/register

    # Input
    student_data = {
        "roll_no": "TEST-STUDENT-001",
        "name": "Test Student",
        "email": "teststudent001@example.com",
        "phone": "9876543210",
        "password": "Test@12345",
        "level": "F"
    }

    response = client.post("/api/register", json=student_data)

    # Expected output
    expected_status = 201

    # Actual output
    actual_status = response.status_code
    actual_data = response.get_json()

    # Verify expected vs actual
    assert actual_status == expected_status, actual_data



def test_duplicate_student_registration(client):
    # API being tested: POST /api/register

    student_data = {
        "roll_no": "TEST-DUPLICATE-001",
        "name": "Duplicate Test Student",
        "email": "duplicate001@example.com",
        "phone": "9876543210",
        "password": "Test@12345",
        "level": "F"
    }

    # First registration should succeed
    first_response = client.post("/api/register", json=student_data)
    assert first_response.status_code == 201, first_response.get_json()

    # Register again using the same details
    second_response = client.post("/api/register", json=student_data)

    # Expected: Duplicate registration rejected
    expected_status = 409

    # Actual output
    actual_status = second_response.status_code
    actual_data = second_response.get_json()

    assert actual_status == expected_status, actual_data




@pytest.mark.xfail(
    reason="Registration requires a phone number; expected 201 but API returns 400",
    strict=True
)
def test_registration_missing_phone_mismatch(client):
    # API: POST /api/register

    # Input: Registration without the required phone field
    student_data = {
        "roll_no": "TEST-MISMATCH-001",
        "name": "Mismatch Test Student",
        "email": "mismatch001@example.com",
        "password": "Test@12345",
        "level": "F"
    }

    response = client.post("/api/register", json=student_data)

    # Original expected output: 201 Created
    expected_status = 201

    # Actual output: 400 Bad Request
    actual_status = response.status_code
    actual_data = response.get_json()

    assert actual_status == 400
    assert actual_data["message"] == "phone is required"

    # Preserve the original expectation mismatch
    assert actual_status == expected_status
