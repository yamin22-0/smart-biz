from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from app.extensions import db
from app.models import Branch

branches_bp = Blueprint("branches", __name__)


@branches_bp.post("")
@jwt_required()
def create_branch():
    uid = int(get_jwt_identity())
    data = request.get_json() or {}
    if not data.get("name"):
        return jsonify({"error": "Branch name is required"}), 400

    branch = Branch(
        owner_id=uid,
        name=data["name"].strip(),
        location=data.get("location"),
        is_main=bool(data.get("is_main", False)),
    )
    db.session.add(branch)
    db.session.commit()
    return jsonify(branch.to_dict()), 201


@branches_bp.get("")
@jwt_required()
def list_branches():
    uid = int(get_jwt_identity())
    branches = Branch.query.filter_by(owner_id=uid).order_by(Branch.created_at).all()
    return jsonify([b.to_dict() for b in branches])


@branches_bp.put("/<int:branch_id>")
@jwt_required()
def update_branch(branch_id):
    uid = int(get_jwt_identity())
    branch = Branch.query.filter_by(id=branch_id, owner_id=uid).first()
    if not branch:
        return jsonify({"error": "Branch not found"}), 404

    data = request.get_json() or {}
    for field in ["name", "location", "is_main"]:
        if field in data:
            setattr(branch, field, data[field])
    db.session.commit()
    return jsonify(branch.to_dict())


@branches_bp.delete("/<int:branch_id>")
@jwt_required()
def delete_branch(branch_id):
    uid = int(get_jwt_identity())
    branch = Branch.query.filter_by(id=branch_id, owner_id=uid).first()
    if not branch:
        return jsonify({"error": "Branch not found"}), 404
    db.session.delete(branch)
    db.session.commit()
    return jsonify({"message": "Branch deleted"}), 200
