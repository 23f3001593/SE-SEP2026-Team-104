
from datetime import date


# --------------------------------------------------
# Academic Terms
# --------------------------------------------------

TERM_MONTHS = {
    "Jan": 0,
    "May": 1,
    "Sep": 2,
}


def get_current_term():
    today = date.today()

    if today.month >= 9:
        term = "Sep"
    elif today.month >= 5:
        term = "May"
    else:
        term = "Jan"

    return f"{term} {today.year}"


def calculate_terms_elapsed(level_start_term, current_term=None):
    if current_term is None:
        current_term = get_current_term()

    def term_index(term):
        if not isinstance(term, str):
            raise ValueError("Invalid academic term")

        parts = term.strip().split()

        if len(parts) != 2:
            raise ValueError(
                "Academic term must use the format 'Jan 2026'"
            )

        month, year = parts

        if month not in TERM_MONTHS:
            raise ValueError("Invalid academic term month")

        try:
            year = int(year)
        except ValueError:
            raise ValueError("Invalid academic term year")

        if year < 1:
            raise ValueError("Invalid academic term year")

        return year * 3 + TERM_MONTHS[month]

    start_index = term_index(level_start_term)
    current_index = term_index(current_term)

    if start_index > current_index:
        raise ValueError(
            "Level start term cannot be in the future"
        )

    return current_index - start_index + 1


# --------------------------------------------------
# Milestone Definitions
# --------------------------------------------------

FOUNDATION_MILESTONES = {
    4: {"courses": 4, "projects": 0},
    6: {"courses": 6, "projects": 0},
    9: {"courses": 8, "projects": 0},
}

DIPLOMA_MILESTONES = {
    3: {"courses": 3, "projects": 1},
    6: {"courses": 6, "projects": 2},
    9: {"courses": 9, "projects": 3},
    12: {"courses": 12, "projects": 4},
}


def get_milestones(level):
    if not isinstance(level, str):
        raise ValueError("Invalid academic level")

    level = level.strip().upper()

    if level == "F":
        return FOUNDATION_MILESTONES

    if level == "D":
        return DIPLOMA_MILESTONES

    raise ValueError("Invalid academic level")


# --------------------------------------------------
# Risk Calculation
# --------------------------------------------------

def calculate_risk(
    level,
    terms_elapsed,
    courses_completed,
    projects_completed=0
):
    milestones = get_milestones(level)

    if (
        not isinstance(terms_elapsed, int)
        or isinstance(terms_elapsed, bool)
        or not isinstance(courses_completed, int)
        or isinstance(courses_completed, bool)
        or not isinstance(projects_completed, int)
        or isinstance(projects_completed, bool)
    ):
        raise ValueError("Invalid academic progress values")

    if (
        terms_elapsed < 1
        or courses_completed < 0
        or projects_completed < 0
    ):
        raise ValueError("Invalid academic progress values")

    # Current term is ongoing.
    terms_completed = terms_elapsed - 1

    # HIGH RISK:
    # A completed milestone deadline was missed.
    for deadline, requirement in milestones.items():
        if terms_completed >= deadline:
            if (
                courses_completed < requirement["courses"]
                or projects_completed < requirement["projects"]
            ):
                return "High"

    # MEDIUM RISK:
    # At least one upcoming milestone requires progress
    # faster than the assumed rate of one course and
    # one project per remaining term.
    for deadline, requirement in milestones.items():
        if deadline <= terms_completed:
            continue

        terms_remaining = deadline - terms_completed

        courses_needed = max(
            0,
            requirement["courses"] - courses_completed
        )

        projects_needed = max(
            0,
            requirement["projects"] - projects_completed
        )

        if (
            courses_needed > terms_remaining
            or projects_needed > terms_remaining
        ):
            return "Medium"

    return "Low"


# --------------------------------------------------
# Calculate Risk for a Student
# --------------------------------------------------

def calculate_student_risk(student):
    if not student.level_start_term:
        raise ValueError(
            "Student level start term is missing"
        )

    terms_elapsed = calculate_terms_elapsed(
        student.level_start_term
    )

    return calculate_risk(
        level=student.level,
        terms_elapsed=terms_elapsed,
        courses_completed=student.courses_completed or 0,
        projects_completed=student.projects_completed or 0
    )


# --------------------------------------------------
# Shared Risk Information for Dashboards
# --------------------------------------------------

def get_student_risk_info(student):
    """
    Returns consistent risk information for Admin,
    TA and Student dashboards.

    Does not modify the database.
    """

    stored_risk = student.risk

    if not student.level_start_term:
        return {
            "risk_level": None,
            "stored_risk": stored_risk,
            "terms_elapsed": None,
            "status": "insufficient_data",
            "message": "Student level start term is missing"
        }

    try:
        terms_elapsed = calculate_terms_elapsed(
            student.level_start_term
        )

        risk_level = calculate_risk(
            level=student.level,
            terms_elapsed=terms_elapsed,
            courses_completed=student.courses_completed or 0,
            projects_completed=student.projects_completed or 0
        )

        return {
            "risk_level": risk_level,
            "stored_risk": stored_risk,
            "terms_elapsed": terms_elapsed,
            "status": "calculated"
        }

    except (ValueError, AttributeError, TypeError):
        return {
            "risk_level": None,
            "stored_risk": stored_risk,
            "terms_elapsed": None,
            "status": "invalid_data",
            "message": "Unable to calculate risk from academic data"
        }
