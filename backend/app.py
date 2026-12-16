import os

from dotenv import load_dotenv
from flask import Flask, jsonify
from flask_migrate import Migrate

from models import db
from auth import auth_bp
from admin import admin_bp
from ta import ta_bp
from student import student_bp
from quiz import quiz_bp
from notification import notification_bp
from bootstrap import initialize_admin


load_dotenv()

database_url = os.environ.get("DATABASE_URL", "")

if database_url.startswith("postgres://"):
    database_url = database_url.replace("postgres://", "postgresql+psycopg2://", 1)
elif database_url.startswith("postgresql://"):
    database_url = database_url.replace("postgresql://", "postgresql+psycopg2://", 1)

if not database_url:
    raise RuntimeError(
        "DATABASE_URL is not set. Set it to the Supabase Postgres "
        "connection string (postgresql://...)."
    )

if os.environ.get("VERCEL"):
    os.environ.setdefault("FLASK_SECRET_KEY", "team104-demo-secret")
    os.environ.setdefault("ADMIN_PASSWORD", "Admin@123")

app = Flask(__name__)

app.config["SQLALCHEMY_DATABASE_URI"] = database_url
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

app.config["SECRET_KEY"] = os.environ["FLASK_SECRET_KEY"]
app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"

db.init_app(app)
migrate = Migrate(app, db)

app.register_blueprint(auth_bp, url_prefix="/api")
app.register_blueprint(admin_bp, url_prefix="/api/admin")
app.register_blueprint(ta_bp, url_prefix="/api/ta")
app.register_blueprint(student_bp, url_prefix="/api/student")
app.register_blueprint(quiz_bp, url_prefix="/api")
app.register_blueprint(notification_bp, url_prefix="/api")


@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "message": "Student Risk Identification Backend",
        "status": "running"
    }), 200


try:
    with app.app_context():
        db.create_all()

    initialize_admin(app)
except Exception:
    app.logger.exception("Schema or admin bootstrap failed")

if os.environ.get("VERCEL"):
    with app.app_context():
        try:
            from models import AcademicTerm
            from seed_academic import seed_academic_data
            from seed_demo import seed_demo_accounts

            if not AcademicTerm.query.count():
                seed_academic_data()

            seed_demo_accounts()
        except Exception:
            db.session.rollback()
            app.logger.exception("Cold-start seeding failed")


if __name__ == "__main__":
    app.run(debug=True)