from models import (
    CurriculumCourse,
    CurriculumProject,
    CourseEnrollment,
    ProjectEnrollment
)


def get_completed_codes(roll_no):
    courses = CourseEnrollment.query.filter_by(
        roll_no=roll_no,
        status="Completed"
    ).all()

    projects = ProjectEnrollment.query.filter_by(
        roll_no=roll_no,
        status="Completed"
    ).all()

    return (
        {record.course_code for record in courses},
        {record.project_code for record in projects}
    )


def get_academic_progress(student):
    completed_courses, completed_projects = get_completed_codes(
        student.roll_no
    )

    course_curriculum = CurriculumCourse.query.filter_by(
        level=student.level
    ).all()

    project_curriculum = CurriculumProject.query.filter_by(
        level=student.level
    ).all()

    required_courses = {
        record.course_code
        for record in course_curriculum
        if record.is_required
    }

    required_projects = {
        record.project_code
        for record in project_curriculum
        if record.is_required
    }

    course_count = len(required_courses & completed_courses)
    project_count = len(required_projects & completed_projects)

    groups = {}

    for record in course_curriculum:
        if record.alternative_group and record.pathway:
            pathway = groups.setdefault(
                record.alternative_group, {}
            ).setdefault(
                record.pathway,
                {"courses": set(), "projects": set()}
            )

            pathway["courses"].add(record.course_code)

    for record in project_curriculum:
        if record.alternative_group and record.pathway:
            pathway = groups.setdefault(
                record.alternative_group, {}
            ).setdefault(
                record.pathway,
                {"courses": set(), "projects": set()}
            )

            pathway["projects"].add(record.project_code)

    selected_pathways = {}

    for group, pathways in groups.items():
        progress = []

        for name, requirements in pathways.items():
            courses = len(
                requirements["courses"] & completed_courses
            )

            projects = len(
                requirements["projects"] & completed_projects
            )

            complete = (
                requirements["courses"] <= completed_courses
                and requirements["projects"] <= completed_projects
            )

            progress.append(
                (complete, courses + projects, courses, projects, name)
            )

        if progress:
            complete, total, courses, projects, name = max(progress)

            course_count += courses
            project_count += projects

            selected_pathways[group] = {
                "pathway": name if total > 0 else None,
                "completed": complete
            }

    return {
        "courses_completed": course_count,
        "projects_completed": project_count,
        "selected_pathways": selected_pathways,
        "curriculum_available": bool(course_curriculum),
        "has_completion_records": bool(
            completed_courses or completed_projects
        )
    }