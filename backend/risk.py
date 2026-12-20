from datetime import date
from academic import get_academic_progress


TERM_MONTHS = {
    "Jan": 0,
    "May": 1,
    "Sep": 2
}


FOUNDATION_MILESTONES = {
    4: {"courses": 4, "projects": 0},
    6: {"courses": 6, "projects": 0},
    9: {"courses": 8, "projects": 0}
}


DIPLOMA_MILESTONES = {
    3: {"courses": 3, "projects": 1},
    6: {"courses": 6, "projects": 2},
    9: {"courses": 9, "projects": 3},
    12: {"courses": 12, "projects": 4}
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


def term_index(term):
    if not isinstance(term, str):
        raise ValueError("Invalid academic term")

    parts = term.strip().split()

    if len(parts) != 2:
        raise ValueError("Invalid academic term format")

    month, year = parts

    month = month[:3].title()

    if month not in TERM_MONTHS:
        raise ValueError("Invalid academic term month")

    year = int(year)

    if year < 1:
        raise ValueError("Invalid academic term year")

    return year * 3 + TERM_MONTHS[month]


def calculate_terms_elapsed(level_start_term, current_term=None):
    current_term = current_term or get_current_term()

    start_index = term_index(level_start_term)
    current_index = term_index(current_term)

    if start_index > current_index:
        raise ValueError("Level start term cannot be in the future")

    return current_index - start_index + 1


def get_milestones(level):
    if not isinstance(level, str):
        raise ValueError("Invalid academic level")

    level = level.strip().upper()

    if level == "F":
        return FOUNDATION_MILESTONES

    if level == "D":
        return DIPLOMA_MILESTONES

    raise ValueError("Invalid academic level")


LEGACY_CUTOFF = "May 2024"


def get_applicable_milestones(level, level_start_term=None):
    """Foundation 4/6-term and Diploma 3/6/9-term checkpoints only apply to
    students who started the level in May 2024 or later. Earlier starters are
    only bound by the final limit (Foundation 9 terms, Diploma 12 terms)."""
    milestones = get_milestones(level)

    if (
        level_start_term
        and term_index(level_start_term) < term_index(LEGACY_CUTOFF)
    ):
        final = max(milestones)
        return {final: milestones[final]}

    return milestones


def calculate_risk(
    level,
    terms_elapsed,
    courses_completed,
    projects_completed=0,
    level_start_term=None
):
    milestones = get_applicable_milestones(level, level_start_term)

    values = [
        terms_elapsed,
        courses_completed,
        projects_completed
    ]

    if any(type(value) is not int for value in values):
        raise ValueError("Invalid academic progress values")

    if (
        terms_elapsed < 1
        or courses_completed < 0
        or projects_completed < 0
    ):
        raise ValueError("Invalid academic progress values")

    terms_completed = terms_elapsed - 1

    if terms_completed == 0:
        final = milestones[max(milestones)]

        if (
            courses_completed >= final["courses"]
            and projects_completed >= final["projects"]
        ):
            return "Low"

        return "Insufficient data"

    final = milestones[max(milestones)]

    if terms_elapsed > max(milestones):
        if (
            courses_completed >= final["courses"]
            and projects_completed >= final["projects"]
        ):
            return "Low"

        return "High"

    course_rate = courses_completed / terms_completed
    project_rate = projects_completed / terms_completed

    for deadline, requirement in sorted(milestones.items()):
        if deadline < terms_elapsed:
            continue

        if (
            courses_completed >= requirement["courses"]
            and projects_completed >= requirement["projects"]
        ):
            continue

        terms_remaining = deadline - terms_completed

        # The current term is the milestone term and it is not met yet
        if terms_remaining == 1:
            return "High"

        projected_courses = (
            courses_completed + course_rate * terms_remaining
        )

        projected_projects = (
            projects_completed + project_rate * terms_remaining
        )

        if (
            projected_courses < requirement["courses"]
            or projected_projects < requirement["projects"]
        ):
            return "Medium"

    return "Low"


def get_student_completion_counts(student):
    progress = get_academic_progress(student)

    if (
        progress["curriculum_available"]
        and progress["has_completion_records"]
    ):
        return (
            progress["courses_completed"],
            progress["projects_completed"]
        )

    return (
        student.courses_completed,
        student.projects_completed
    )


def calculate_student_risk(student):
    if not student.level_start_term:
        return "Insufficient data"

    try:
        courses_completed, projects_completed = (
            get_student_completion_counts(student)
        )

        if courses_completed is None:
            return "Insufficient data"

        if student.level == "D" and projects_completed is None:
            return "Insufficient data"

        terms_elapsed = calculate_terms_elapsed(
            student.level_start_term
        )

        return calculate_risk(
            level=student.level,
            terms_elapsed=terms_elapsed,
            courses_completed=courses_completed,
            projects_completed=projects_completed or 0,
            level_start_term=student.level_start_term
        )

    except (ValueError, TypeError, AttributeError):
        return "Insufficient data"


def get_student_risk_info(student):
    result = {
        "risk_level": "Insufficient data",
        "stored_risk": student.risk,
        "terms_elapsed": None,
        "status": "insufficient_data"
    }

    if not student.level_start_term:
        result["message"] = "Student level start term is missing"
        return result

    try:
        result["terms_elapsed"] = calculate_terms_elapsed(
            student.level_start_term
        )

        risk_level = calculate_student_risk(student)

        result["risk_level"] = risk_level

        if risk_level == "Insufficient data":
            result["message"] = (
                "Insufficient academic progress information"
            )
        else:
            result["status"] = "calculated"

        return result

    except (ValueError, TypeError, AttributeError):
        result["status"] = "invalid_data"
        result["message"] = "Invalid academic data"

        return result
