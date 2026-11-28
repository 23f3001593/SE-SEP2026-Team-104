import os
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ROOT, "backend"))

# Vercel functions are read-only apart from /tmp, so the SQLite demo DB lives there
os.environ.setdefault("DATABASE_URL", "sqlite:////tmp/student_risk.db")
os.environ.setdefault("FLASK_SECRET_KEY", "team104-demo-secret")

from app import app  # noqa: E402
import seed_sample  # noqa: E402

with app.app_context():
    if not seed_sample.Student.query.first():
        seed_sample.seed()
