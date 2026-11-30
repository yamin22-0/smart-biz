from flask import Flask, jsonify

from config import Config
from app.extensions import db, cors, jwt, bcrypt


def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)

    db.init_app(app)
    cors.init_app(app, resources={r"/api/*": {"origins": "*"}})
    jwt.init_app(app)
    bcrypt.init_app(app)

    from app.auth.routes import auth_bp
    from app.products.routes import products_bp
    from app.orders.routes import orders_bp
    from app.ledger.routes import ledger_bp
    from app.reports.routes import reports_bp
    from app.branches.routes import branches_bp
    from app.notifications.routes import notifications_bp

    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(products_bp, url_prefix="/api/products")
    app.register_blueprint(orders_bp, url_prefix="/api/orders")
    app.register_blueprint(ledger_bp, url_prefix="/api/ledger")
    app.register_blueprint(reports_bp, url_prefix="/api/reports")
    app.register_blueprint(branches_bp, url_prefix="/api/branches")
    app.register_blueprint(notifications_bp, url_prefix="/api/notifications")

    @app.get("/api/health")
    def health():
        return jsonify({"status": "ok", "service": "Smart Biz API"})

    @app.errorhandler(404)
    def not_found(e):
        return jsonify({"error": "Not found"}), 404

    @app.errorhandler(500)
    def server_error(e):
        return jsonify({"error": "Something went wrong on our end."}), 500

    with app.app_context():
        db.create_all()

    return app
