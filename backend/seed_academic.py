from datetime import date

from app import app
from models import (
    db,
    Course,
    Project,
    AcademicTerm,
    CurriculumCourse,
    CurriculumProject
)


FOUNDATION_COURSES = [
    ("BSMA1001", "Mathematics for Data Science I", 4),
    ("BSMA1002", "Statistics for Data Science I", 4),
    ("BSCS1001", "Computational Thinking", 4),
    ("BSHS1001", "English I", 4),
    ("BSMA1003", "Mathematics for Data Science II", 4),
    ("BSMA1004", "Statistics for Data Science II", 4),
    ("BSCS1002", "Programming in Python", 4),
    ("BSHS1002", "English II", 4)
]


DIPLOMA_COURSES = [
    ("BSCS2001", "Database Management Systems", 4),
    ("BSCS2002", "Programming, Data Structures and Algorithms using Python", 4),
    ("BSCS2003", "Modern Application Development I", 4),
    ("BSCS2005", "Programming Concepts using Java", 4),
    ("BSCS2006", "Modern Application Development II", 4),
    ("BSSE2001", "System Commands", 3),
    ("BSCS2004", "Machine Learning Foundations", 4),
    ("BSMS2001", "Business Data Management", 4),
    ("BSCS2007", "Machine Learning Techniques", 4),
    ("BSCS2008", "Machine Learning Practice", 4),
    ("BSSE2002", "Tools in Data Science", 3),
    ("BSMS2002", "Business Analytics", 4),
    ("BSDA2001", "Introduction to Deep Learning and Generative AI", 4)
]


DIPLOMA_PROJECTS = [
    ("BSCS2003P", "Modern Application Development I - Project", 2),
    ("BSCS2006P", "Modern Application Development II - Project", 2),
    ("BSMS2001P", "Business Data Management - Project", 2),
    ("BSCS2008P", "Machine Learning Practice - Project", 2),
    ("BSDA2001P", "Deep Learning and Generative AI - Project", 2)
]


COURSE_REQUIREMENTS = {
    "BSMA1003": (["BSMA1001"], []),
    "BSMA1004": (["BSMA1002", "BSMA1001"], ["BSMA1003"]),
    "BSCS1002": (["BSCS1001"], []),
    "BSHS1002": (["BSHS1001"], []),
    "BSCS2003": ([], ["BSCS2001"]),
    "BSCS2006": (["BSCS2003"], []),
    "BSCS2007": ([], ["BSCS2004"]),
    "BSCS2008": (["BSCS2004", "BSCS2007"], []),
    "BSSE2002": ([], ["BSCS2008"]),
    "BSMS2002": (["BSMS2001"], []),
    "BSDA2001": ([], ["BSCS2008"])
}


PROJECT_REQUIREMENTS = {
    "BSCS2003P": ([], ["BSCS2003"], None),
    "BSCS2006P": ([], ["BSCS2006"], "BSCS2003P"),
    "BSMS2001P": ([], ["BSMS2001"], None),
    "BSCS2008P": ([], ["BSCS2008"], None),
    "BSDA2001P": (
        ["BSCS2007"],
        ["BSCS2008", "BSDA2001"],
        None
    )
}


ALTERNATIVE_COURSES = {
    "BSMS2002": "BA",
    "BSDA2001": "DLGENAI"
}


ALTERNATIVE_PROJECTS = {
    "BSMS2001P": "BA",
    "BSDA2001P": "DLGENAI"
}


def seed_terms():
    current_year = date.today().year

    for year in range(2021, current_year + 2):
        for month, name in [(1, "Jan"), (5, "May"), (9, "Sep")]:
            term = AcademicTerm.query.filter_by(
                year=year,
                month=month
            ).first()

            if term is None:
                term = AcademicTerm(
                    term_name=f"{name} {year}",
                    year=year,
                    month=month
                )

                db.session.add(term)

    db.session.flush()


def seed_courses():
    courses = FOUNDATION_COURSES + DIPLOMA_COURSES

    for code, name, credits in courses:
        course = db.session.get(Course, code)

        if course is None:
            course = Course(course_code=code)
            db.session.add(course)

        course.course_name = name
        course.credits = credits

    db.session.flush()

    for code, name, credits in courses:
        course = db.session.get(Course, code)

        prerequisites, corequisites = COURSE_REQUIREMENTS.get(
            code, ([], [])
        )

        course.prereq_1 = (
            prerequisites[0] if len(prerequisites) > 0 else None
        )

        course.prereq_2 = (
            prerequisites[1] if len(prerequisites) > 1 else None
        )

        course.coreq_1 = (
            corequisites[0] if len(corequisites) > 0 else None
        )

        course.coreq_2 = (
            corequisites[1] if len(corequisites) > 1 else None
        )

    db.session.flush()


def seed_projects():
    for code, name, credits in DIPLOMA_PROJECTS:
        project = db.session.get(Project, code)

        if project is None:
            project = Project(project_code=code)
            db.session.add(project)

        project.project_name = name
        project.credits = credits

    db.session.flush()

    for code, name, credits in DIPLOMA_PROJECTS:
        project = db.session.get(Project, code)

        prerequisites, corequisites, prerequisite_project = (
            PROJECT_REQUIREMENTS.get(code, ([], [], None))
        )

        project.prereq_1 = (
            prerequisites[0] if len(prerequisites) > 0 else None
        )

        project.prereq_2 = (
            prerequisites[1] if len(prerequisites) > 1 else None
        )

        project.coreq_1 = (
            corequisites[0] if len(corequisites) > 0 else None
        )

        project.coreq_2 = (
            corequisites[1] if len(corequisites) > 1 else None
        )

        project.prerequisite_project_code = prerequisite_project

    db.session.flush()


def seed_course_curriculum():
    for level, courses in [
        ("F", FOUNDATION_COURSES),
        ("D", DIPLOMA_COURSES)
    ]:
        for code, name, credits in courses:
            record = CurriculumCourse.query.filter_by(
                level=level,
                course_code=code
            ).first()

            if record is None:
                record = CurriculumCourse(
                    level=level,
                    course_code=code
                )

                db.session.add(record)

            pathway = ALTERNATIVE_COURSES.get(code)

            record.is_required = pathway is None
            record.alternative_group = (
                "DS_ELECTIVE" if pathway else None
            )
            record.pathway = pathway

    db.session.flush()


def seed_project_curriculum():
    for code, name, credits in DIPLOMA_PROJECTS:
        record = CurriculumProject.query.filter_by(
            level="D",
            project_code=code
        ).first()

        if record is None:
            record = CurriculumProject(
                level="D",
                project_code=code
            )

            db.session.add(record)

        pathway = ALTERNATIVE_PROJECTS.get(code)

        record.is_required = pathway is None
        record.alternative_group = (
            "DS_ELECTIVE" if pathway else None
        )
        record.pathway = pathway

    db.session.flush()


def seed_academic_data():
    with app.app_context():
        try:
            seed_terms()
            seed_courses()
            seed_projects()
            seed_course_curriculum()
            seed_project_curriculum()

            db.session.commit()

            print("Academic data seeded successfully")
            print("Total Courses:", Course.query.count())
            print("Total Projects:", Project.query.count())
            print("Academic Terms:", AcademicTerm.query.count())

            print(
                "Foundation Curriculum:",
                CurriculumCourse.query.filter_by(level="F").count()
            )

            print(
                "Diploma Course Curriculum:",
                CurriculumCourse.query.filter_by(level="D").count()
            )

            print(
                "Diploma Project Curriculum:",
                CurriculumProject.query.filter_by(level="D").count()
            )

        except Exception:
            db.session.rollback()
            raise


if __name__ == "__main__":
    seed_academic_data()