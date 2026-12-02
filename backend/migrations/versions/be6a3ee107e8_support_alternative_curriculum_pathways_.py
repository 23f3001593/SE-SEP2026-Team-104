"""Support alternative curriculum pathways and project prerequisites

Revision ID: be6a3ee107e8
Revises: 8f9c6af9c461
Create Date: 2026-12-02 11:15:50.333138

"""

from alembic import op
import sqlalchemy as sa


revision = "be6a3ee107e8"
down_revision = "8f9c6af9c461"
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table("curriculum_courses") as batch_op:
        batch_op.add_column(
            sa.Column("alternative_group", sa.String(50), nullable=True)
        )
        batch_op.add_column(
            sa.Column("pathway", sa.String(50), nullable=True)
        )

    with op.batch_alter_table("curriculum_projects") as batch_op:
        batch_op.add_column(
            sa.Column("alternative_group", sa.String(50), nullable=True)
        )
        batch_op.add_column(
            sa.Column("pathway", sa.String(50), nullable=True)
        )

    with op.batch_alter_table("projects") as batch_op:
        batch_op.add_column(
            sa.Column(
                "prerequisite_project_code",
                sa.String(20),
                nullable=True
            )
        )

        batch_op.create_foreign_key(
            "fk_projects_prerequisite_project",
            "projects",
            ["prerequisite_project_code"],
            ["project_code"]
        )


def downgrade():
    with op.batch_alter_table("projects") as batch_op:
        batch_op.drop_constraint(
            "fk_projects_prerequisite_project",
            type_="foreignkey"
        )
        batch_op.drop_column("prerequisite_project_code")

    with op.batch_alter_table("curriculum_projects") as batch_op:
        batch_op.drop_column("pathway")
        batch_op.drop_column("alternative_group")

    with op.batch_alter_table("curriculum_courses") as batch_op:
        batch_op.drop_column("pathway")
        batch_op.drop_column("alternative_group")