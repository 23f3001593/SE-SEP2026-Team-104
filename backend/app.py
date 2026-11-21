
from flask import Flask, jsonify
from models import db
from auth import auth_bp
import os
from dotenv import load_dotenv
from admin import admin_bp

load_dotenv()
app = Flask(__name__)

app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///student_risk.db"

app.config["SECRET_KEY"] = os.environ["FLASK_SECRET_KEY"]
app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"

db.init_app(app)

app.register_blueprint(auth_bp, url_prefix="/api")
app.register_blueprint(admin_bp, url_prefix="/api/admin")


@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "message": "Student Risk Identification Backend",
        "status": "running"
    })


with app.app_context():
    db.create_all()


if __name__ == "__main__":
    app.run(debug=True)
