
from datetime import date

TERM_MONTHS = {
    "Jan": 0,
    "May": 1,
    "Sep": 2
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
        month, year = term.split()
        return int(year) * 3 + TERM_MONTHS[month]

    start_index = term_index(level_start_term)
    current_index = term_index(current_term)

    if start_index > current_index:
        raise ValueError("Level start term cannot be in the future")

    return current_index - start_index + 1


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


def get_milestones(level):
    level = level.strip().upper()

    if level == "F":
        return FOUNDATION_MILESTONES

    if level == "D":
        return DIPLOMA_MILESTONES

    raise ValueError("Invalid academic level")


def calculate_risk(level, terms_elapsed, courses_completed, projects_completed=0):
    milestones = get_milestones(level)

    if terms_elapsed < 1 or courses_completed < 0 or projects_completed < 0:
        raise ValueError("Invalid academic progress values")

    terms_completed = terms_elapsed - 1

    for deadline, requirement in milestones.items():
        if terms_completed >= deadline:
            if (courses_completed < requirement["courses"] or
                    projects_completed < requirement["projects"]):
                return "High"

    for deadline, requirement in milestones.items():
        if terms_elapsed <= deadline:
            courses_needed = requirement["courses"] - courses_completed
            projects_needed = requirement["projects"] - projects_completed
            terms_remaining = deadline - terms_completed

            if (courses_needed > terms_remaining or
                    projects_needed > terms_remaining):
                return "Medium"

            break

    return "Low"


def calculate_student_risk(student):
    if not student.level_start_term:
        raise ValueError("Student level start term is missing")

    terms_elapsed = calculate_terms_elapsed(student.level_start_term)

    risk = calculate_risk(
        level=student.level,
        terms_elapsed=terms_elapsed,
        courses_completed=student.courses_completed or 0,
        projects_completed=student.projects_completed or 0
    )

    return risk