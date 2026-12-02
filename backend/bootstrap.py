import os

from sqlalchemy import inspect
from werkzeug.security import generate_password_hash

from models import db, Admin


def initialize_admin(app):
    with app.app_context():

        if not inspect(db.engine).has_table("admins"):
            return

        if Admin.query.first():
            return

        password = os.environ.get("ADMIN_PASSWORD")

        if not password or not 8 <= len(password) <= 256:
            raise RuntimeError(
                "Set a valid ADMIN_PASSWORD in the .env file"
            )

        admin = Admin(
            login_id="ADM-001",
            name="System Admin",
            email="admin@system.local",
            phone="0000000000",
            password_hash=generate_password_hash(
                password,
                method="pbkdf2:sha256"
            )
        )

        db.session.add(admin)
        db.session.commit()

        app.logger.info("Initial Admin created successfully")