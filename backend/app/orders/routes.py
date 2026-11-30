import uuid
from datetime import datetime
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt

from app.extensions import db
from app.models import Order, OrderItem, Product, Notification, StockAdjustment, LedgerEntry
from app.utils import paginate_query

orders_bp = Blueprint("orders", __name__)

VALID_STATUSES = ["pending", "approved", "rejected", "in_transit", "delivered", "confirmed", "cancelled"]

WHOLESALER_MOVES = {"approved", "rejected", "in_transit", "delivered"}
RETAILER_MOVES = {"cancelled", "confirmed"}

ALLOWED_FROM = {
    "approved": {"pending"},
    "rejected": {"pending"},
    "cancelled": {"pending"},
    "in_transit": {"approved"},
    "delivered": {"in_transit"},
    "confirmed": {"delivered"},
}

# Which timestamp field on Order gets stamped when a status is reached.
TIMESTAMP_FIELD = {
    "approved": "approved_at",
    "in_transit": "shipped_at",
    "delivered": "delivered_at",
    "confirmed": "confirmed_at",
}


def _order_or_403(order_id, uid):
    order = Order.query.get_or_404(order_id)
    if uid not in (order.retailer_id, order.wholesaler_id):
        return None
    return order


def _release_reserved_stock(order, reason):
    """Give back stock that was reserved at order-creation time — used on reject/cancel."""
    for item in order.items:
        product = Product.query.get(item.product_id)
        if not product:
            continue
        product.quantity += item.quantity
        db.session.add(StockAdjustment(
            product_id=product.id, change_qty=item.quantity, reason=reason, adjusted_by=order.wholesaler_id,
        ))


def _record_delivery_in_ledger(order):
    """Delivery is when the trade actually happened financially — post it to both
    businesses' ledgers so P&L, debt and dashboard numbers reflect real orders."""
    db.session.add(LedgerEntry(
        business_id=order.wholesaler_id, order_id=order.id,
        counterparty_name=order.retailer.business_name if order.retailer else "Retailer",
        entry_type="sale", amount=order.total_amount, status="unpaid",
        reference=f"Order #{order.id}",
    ))
    db.session.add(LedgerEntry(
        business_id=order.retailer_id, order_id=order.id,
        counterparty_name=order.wholesaler.business_name if order.wholesaler else "Wholesaler",
        entry_type="purchase", amount=order.total_amount, status="unpaid",
        reference=f"Order #{order.id}",
    ))


# ---- Create -----------------------------------------------------------------

@orders_bp.post("")
@jwt_required()
def create_order():
    uid = int(get_jwt_identity())
    if get_jwt().get("role") != "retailer":
        return jsonify({"error": "Only retailer accounts place orders."}), 403

    data = request.get_json() or {}
    wholesaler_id = data.get("wholesaler_id")
    items_data = data.get("items", [])
    if not wholesaler_id or not items_data:
        return jsonify({"error": "wholesaler_id and at least one item are required"}), 400

    order = Order(retailer_id=uid, wholesaler_id=wholesaler_id, notes=data.get("notes"))
    total = 0.0

    for item in items_data:
        product = Product.query.get(item["product_id"])
        if not product or product.owner_id != int(wholesaler_id):
            continue
        qty = int(item.get("quantity", 1))
        if qty <= 0:
            continue
        if qty > product.quantity:
            return jsonify({"error": f"Only {product.quantity} of '{product.name}' available"}), 400

        unit_price = product.sale_price
        total += qty * unit_price
        order.items.append(OrderItem(product_id=product.id, quantity=qty, unit_price=unit_price))

        # Reserve the stock immediately so two retailers can't both buy the last units.
        product.quantity -= qty
        db.session.add(StockAdjustment(
            product_id=product.id, change_qty=-qty,
            reason="Reserved for a new order", adjusted_by=uid,
        ))

    if not order.items:
        return jsonify({"error": "None of the items belong to that wholesaler, or had no stock"}), 400

    order.total_amount = round(total, 2)
    db.session.add(order)
    db.session.flush()

    db.session.add(Notification(
        user_id=wholesaler_id,
        message=f"New order received (#{order.id}) worth KES {order.total_amount:,.2f}",
        n_type="order_update",
    ))
    db.session.commit()
    return jsonify(order.to_dict()), 201


# ---- Read ---------------------------------------------------------------

@orders_bp.get("")
@jwt_required()
def list_orders():
    uid = int(get_jwt_identity())
    role = get_jwt().get("role")

    query = Order.query.filter_by(wholesaler_id=uid) if role == "wholesaler" else Order.query.filter_by(retailer_id=uid)

    status = request.args.get("status")
    if status:
        query = query.filter_by(status=status)

    query = query.order_by(Order.created_at.desc())
    result = paginate_query(query, request)
    return jsonify({
        "items": [o.to_dict(include_items=False) for o in result.items],
        "page": result.page,
        "pages": result.pages,
        "total": result.total,
    })


@orders_bp.get("/<int:order_id>")
@jwt_required()
def get_order(order_id):
    uid = int(get_jwt_identity())
    order = _order_or_403(order_id, uid)
    if not order:
        return jsonify({"error": "You don't have access to that order."}), 403
    return jsonify(order.to_dict())


@orders_bp.get("/track/<tracking_code>")
def track_order(tracking_code):
    """Public — no login required. What a QR code on the order resolves to."""
    order = Order.query.filter_by(tracking_code=tracking_code).first()
    if not order:
        return jsonify({"error": "No order found for that tracking code"}), 404
    return jsonify(order.to_public_dict())


# ---- Update type 1: Status Change (role- and sequence-gated) ---------------

@orders_bp.post("/<int:order_id>/status")
@jwt_required()
def change_status(order_id):
    uid = int(get_jwt_identity())
    order = _order_or_403(order_id, uid)
    if not order:
        return jsonify({"error": "You don't have access to that order."}), 403

    data = request.get_json() or {}
    new_status = data.get("status")

    if new_status not in VALID_STATUSES:
        return jsonify({"error": f"Status must be one of {VALID_STATUSES}"}), 400
    if new_status in WHOLESALER_MOVES and uid != order.wholesaler_id:
        return jsonify({"error": "Only the wholesaler fulfilling this order can do that."}), 403
    if new_status in RETAILER_MOVES and uid != order.retailer_id:
        return jsonify({"error": "Only the retailer who placed this order can do that."}), 403
    if order.status not in ALLOWED_FROM.get(new_status, set()):
        return jsonify({"error": f"Order can't move from '{order.status}' to '{new_status}'"}), 400

    order.status = new_status

    stamp_field = TIMESTAMP_FIELD.get(new_status)
    if stamp_field:
        setattr(order, stamp_field, datetime.utcnow())

    if new_status == "delivered":
        _record_delivery_in_ledger(order)

    if new_status in ("rejected", "cancelled"):
        _release_reserved_stock(order, reason=f"Order #{order.id} {new_status}")

    notify_id = order.retailer_id if uid == order.wholesaler_id else order.wholesaler_id
    db.session.add(Notification(
        user_id=notify_id,
        message=f"Order #{order.id} is now {new_status.replace('_', ' ')}",
        n_type="order_update",
    ))
    db.session.commit()
    return jsonify(order.to_dict())


# ---- Update type 2: Reassign -----------------------------------------------

@orders_bp.post("/<int:order_id>/reassign")
@jwt_required()
def reassign_order(order_id):
    uid = int(get_jwt_identity())
    order = _order_or_403(order_id, uid)
    if not order:
        return jsonify({"error": "You don't have access to that order."}), 403
    if uid != order.retailer_id:
        return jsonify({"error": "Only the retailer who placed this order can reassign it."}), 403
    if order.status != "pending":
        return jsonify({"error": "This order has already been actioned and can't be reassigned."}), 400

    data = request.get_json() or {}
    new_wholesaler_id = data.get("wholesaler_id")
    if not new_wholesaler_id:
        return jsonify({"error": "Provide a wholesaler_id to reassign to"}), 400

    # Release stock reserved with the old wholesaler before reassigning.
    _release_reserved_stock(order, reason=f"Order #{order.id} reassigned to another wholesaler")

    order.wholesaler_id = int(new_wholesaler_id)
    db.session.commit()
    return jsonify(order.to_dict())


# ---- Update type 3: Reschedule ---------------------------------------------

@orders_bp.post("/<int:order_id>/reschedule")
@jwt_required()
def reschedule_order(order_id):
    uid = int(get_jwt_identity())
    order = _order_or_403(order_id, uid)
    if not order:
        return jsonify({"error": "You don't have access to that order."}), 403
    if uid != order.wholesaler_id:
        return jsonify({"error": "Only the wholesaler fulfilling this order can set the delivery date."}), 403

    data = request.get_json() or {}
    new_date = data.get("delivery_date")
    if not new_date:
        return jsonify({"error": "delivery_date is required (ISO format)"}), 400
    try:
        order.delivery_date = datetime.fromisoformat(new_date.replace("Z", "+00:00"))
    except ValueError:
        return jsonify({"error": "delivery_date must be a valid ISO date"}), 400

    db.session.commit()
    return jsonify(order.to_dict())


# ---- Payment (recorded instantly once goods have arrived) -----------------

@orders_bp.post("/<int:order_id>/pay")
@jwt_required()
def pay_order(order_id):
    uid = int(get_jwt_identity())
    order = _order_or_403(order_id, uid)
    if not order:
        return jsonify({"error": "You don't have access to that order."}), 403
    if uid != order.retailer_id:
        return jsonify({"error": "Only the retailer who placed this order can pay for it."}), 403
    if order.status not in ("delivered", "confirmed"):
        return jsonify({"error": "Payment opens once the order has been delivered."}), 400
    if order.payment_status == "paid":
        return jsonify({"error": "This order has already been paid."}), 400

    order.payment_status = "paid"
    order.paid_at = datetime.utcnow()
    order.payment_reference = f"PAY-{uuid.uuid4().hex[:10].upper()}"

    # Keep both sides' ledgers in sync with the order's payment.
    LedgerEntry.query.filter_by(order_id=order.id).update({"status": "paid"})

    db.session.add(Notification(
        user_id=order.wholesaler_id,
        message=f"Order #{order.id} was paid — ref {order.payment_reference}",
        n_type="order_update",
    ))
    db.session.commit()
    return jsonify(order.to_dict())


# ---- Delete -----------------------------------------------------------------

@orders_bp.delete("/<int:order_id>")
@jwt_required()
def delete_order(order_id):
    uid = int(get_jwt_identity())
    order = _order_or_403(order_id, uid)
    if not order:
        return jsonify({"error": "You don't have access to that order."}), 403
    db.session.delete(order)
    db.session.commit()
    return jsonify({"message": "Order deleted"}), 200
