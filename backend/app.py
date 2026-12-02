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

app = Flask(__name__)

app.config["SQLALCHEMY_DATABASE_URI"] = os.environ.get(
    "DATABASE_URL", "sqlite:///student_risk.db"
)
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


initialize_admin(app)


if __name__ == "__main__":
    app.run(debug=True)