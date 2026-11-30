import uuid
from datetime import datetime
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from app.extensions import db
from app.models import LedgerEntry, Order
from app.utils import paginate_query

ledger_bp = Blueprint("ledger", __name__)

VALID_STATUSES = ["paid", "partially_paid", "unpaid", "overdue"]
VALID_TYPES = ["sale", "purchase", "payment"]


def _owned_entry_or_none(entry_id, uid):
    return LedgerEntry.query.filter_by(id=entry_id, business_id=uid).first()


@ledger_bp.post("")
@jwt_required()
def create_entry():
    uid = int(get_jwt_identity())
    data = request.get_json() or {}

    if not data.get("counterparty_name") or data.get("amount") is None:
        return jsonify({"error": "counterparty_name and amount are required"}), 400

    entry = LedgerEntry(
        business_id=uid,
        counterparty_name=data["counterparty_name"].strip(),
        entry_type=data.get("entry_type", "sale") if data.get("entry_type") in VALID_TYPES else "sale",
        amount=float(data["amount"]),
        status=data.get("status", "unpaid") if data.get("status") in VALID_STATUSES else "unpaid",
        reference=data.get("reference"),
        notes=data.get("notes"),
    )
    if data.get("due_date"):
        entry.due_date = datetime.fromisoformat(data["due_date"].replace("Z", "+00:00"))

    db.session.add(entry)
    db.session.commit()
    return jsonify(entry.to_dict()), 201


@ledger_bp.get("")
@jwt_required()
def list_entries():
    uid = int(get_jwt_identity())
    query = LedgerEntry.query.filter_by(business_id=uid)

    status = request.args.get("status")
    if status:
        query = query.filter_by(status=status)

    query = query.order_by(LedgerEntry.created_at.desc())
    result = paginate_query(query, request)
    return jsonify({
        "items": [e.to_dict() for e in result.items],
        "page": result.page,
        "pages": result.pages,
        "total": result.total,
    })


@ledger_bp.get("/<int:entry_id>")
@jwt_required()
def get_entry(entry_id):
    uid = int(get_jwt_identity())
    entry = _owned_entry_or_none(entry_id, uid)
    if not entry:
        return jsonify({"error": "Ledger entry not found"}), 404
    return jsonify(entry.to_dict())


@ledger_bp.put("/<int:entry_id>")
@jwt_required()
def update_entry(entry_id):
    uid = int(get_jwt_identity())
    entry = _owned_entry_or_none(entry_id, uid)
    if not entry:
        return jsonify({"error": "Ledger entry not found"}), 404

    data = request.get_json() or {}
    for field in ["counterparty_name", "amount", "reference", "notes"]:
        if field in data:
            setattr(entry, field, data[field])
    db.session.commit()
    return jsonify(entry.to_dict())


# ---- Update type: Status Change (paid / partially paid / unpaid / overdue) --

@ledger_bp.post("/<int:entry_id>/status")
@jwt_required()
def change_status(entry_id):
    uid = int(get_jwt_identity())
    entry = _owned_entry_or_none(entry_id, uid)
    if not entry:
        return jsonify({"error": "Ledger entry not found"}), 404

    data = request.get_json() or {}
    new_status = data.get("status")

    if new_status not in VALID_STATUSES:
        return jsonify({"error": f"Status must be one of {VALID_STATUSES}"}), 400

    entry.status = new_status

    # If this entry came from an order and it's now paid, keep the order and
    # its sibling ledger entry (the other side of the trade) in sync.
    if entry.order_id and new_status == "paid":
        order = Order.query.get(entry.order_id)
        if order and order.payment_status != "paid":
            order.payment_status = "paid"
            order.paid_at = datetime.utcnow()
            order.payment_reference = order.payment_reference or f"PAY-{uuid.uuid4().hex[:10].upper()}"
        LedgerEntry.query.filter_by(order_id=entry.order_id).update({"status": "paid"})

    db.session.commit()
    return jsonify(entry.to_dict())


# ---- Update type: Reschedule (due date) ------------------------------------

@ledger_bp.post("/<int:entry_id>/reschedule")
@jwt_required()
def reschedule_entry(entry_id):
    uid = int(get_jwt_identity())
    entry = _owned_entry_or_none(entry_id, uid)
    if not entry:
        return jsonify({"error": "Ledger entry not found"}), 404

    data = request.get_json() or {}
    new_date = data.get("due_date")
    if not new_date:
        return jsonify({"error": "due_date is required (ISO format)"}), 400

    try:
        entry.due_date = datetime.fromisoformat(new_date.replace("Z", "+00:00"))
    except ValueError:
        return jsonify({"error": "due_date must be a valid ISO date"}), 400
    db.session.commit()
    return jsonify(entry.to_dict())


@ledger_bp.delete("/<int:entry_id>")
@jwt_required()
def delete_entry(entry_id):
    uid = int(get_jwt_identity())
    entry = _owned_entry_or_none(entry_id, uid)
    if not entry:
        return jsonify({"error": "Ledger entry not found"}), 404
    db.session.delete(entry)
    db.session.commit()
    return jsonify({"message": "Ledger entry deleted"}), 200
