from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity, get_jwt

from app.extensions import db, bcrypt
from app.models import User

auth_bp = Blueprint("auth", __name__)

VALID_ROLES = {"retailer", "wholesaler", "admin"}


@auth_bp.post("/register")
def register():
    data = request.get_json() or {}
    required = ["name", "email", "password", "business_name", "role"]
    missing = [f for f in required if not data.get(f)]
    if missing:
        return jsonify({"error": f"Missing fields: {', '.join(missing)}"}), 400

    if data["role"] not in VALID_ROLES:
        return jsonify({"error": "Role must be retailer, wholesaler, or admin"}), 400

    if User.query.filter_by(email=data["email"].lower().strip()).first():
        return jsonify({"error": "An account with this email already exists"}), 409

    hashed_pw = bcrypt.generate_password_hash(data["password"]).decode("utf-8")

    user = User(
        name=data["name"].strip(),
        email=data["email"].lower().strip(),
        password_hash=hashed_pw,
        business_name=data["business_name"].strip(),
        role=data["role"],
    )
    db.session.add(user)
    db.session.commit()

    token = create_access_token(
        identity=str(user.id), additional_claims={"role": user.role, "business_name": user.business_name}
    )
    return jsonify({"token": token, "user": user.to_dict()}), 201


@auth_bp.post("/login")
def login():
    data = request.get_json() or {}
    email = (data.get("email") or "").lower().strip()
    password = data.get("password") or ""

    user = User.query.filter_by(email=email).first()
    if not user or not bcrypt.check_password_hash(user.password_hash, password):
        return jsonify({"error": "Invalid email or password"}), 401

    if user.status != "active":
        return jsonify({"error": f"This account is {user.status}. Contact an admin."}), 403

    token = create_access_token(
        identity=str(user.id), additional_claims={"role": user.role, "business_name": user.business_name}
    )
    return jsonify({"token": token, "user": user.to_dict()})


@auth_bp.get("/businesses")
@jwt_required()
def list_businesses():
    """List businesses by role — lets a retailer pick a wholesaler to order from, and vice versa."""
    role = request.args.get("role")
    query = User.query.filter_by(status="active")
    if role in VALID_ROLES:
        query = query.filter_by(role=role)
    users = query.order_by(User.business_name).all()
    return jsonify([{"id": u.id, "business_name": u.business_name, "role": u.role} for u in users])


@auth_bp.post("/change-password")
@jwt_required()
def change_password():
    user = User.query.get_or_404(int(get_jwt_identity()))
    data = request.get_json() or {}
    current = data.get("current_password") or ""
    new = data.get("new_password") or ""

    if not bcrypt.check_password_hash(user.password_hash, current):
        return jsonify({"error": "Current password is incorrect"}), 401
    if len(new) < 6:
        return jsonify({"error": "New password must be at least 6 characters"}), 400

    user.password_hash = bcrypt.generate_password_hash(new).decode("utf-8")
    db.session.commit()
    return jsonify({"message": "Password updated"})


@auth_bp.get("/me")
@jwt_required()
def me():
    user = User.query.get_or_404(int(get_jwt_identity()))
    return jsonify(user.to_dict())


@auth_bp.put("/me")
@jwt_required()
def update_me():
    user = User.query.get_or_404(int(get_jwt_identity()))
    data = request.get_json() or {}
    for field in ["name", "business_name"]:
        if field in data:
            setattr(user, field, data[field])
    db.session.commit()
    return jsonify(user.to_dict())
