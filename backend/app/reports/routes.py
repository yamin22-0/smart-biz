from datetime import datetime, timedelta
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt

from app.models import Product, LedgerEntry, Order

reports_bp = Blueprint("reports", __name__)


@reports_bp.get("/profit-loss")
@jwt_required()
def profit_loss():
    uid = int(get_jwt_identity())
    days = request.args.get("days", 30, type=int)
    since = datetime.utcnow() - timedelta(days=days)

    sales = LedgerEntry.query.filter(
        LedgerEntry.business_id == uid,
        LedgerEntry.entry_type == "sale",
        LedgerEntry.created_at >= since,
    ).all()
    purchases = LedgerEntry.query.filter(
        LedgerEntry.business_id == uid,
        LedgerEntry.entry_type == "purchase",
        LedgerEntry.created_at >= since,
    ).all()

    total_sales = round(sum(s.amount for s in sales), 2)
    total_purchases = round(sum(p.amount for p in purchases), 2)
    profit = round(total_sales - total_purchases, 2)

    # Simple daily series for charting
    daily = {}
    for s in sales:
        key = s.created_at.date().isoformat()
        daily.setdefault(key, {"sales": 0, "purchases": 0})
        daily[key]["sales"] += s.amount
    for p in purchases:
        key = p.created_at.date().isoformat()
        daily.setdefault(key, {"sales": 0, "purchases": 0})
        daily[key]["purchases"] += p.amount

    series = [
        {"date": d, "sales": round(v["sales"], 2), "purchases": round(v["purchases"], 2),
         "profit": round(v["sales"] - v["purchases"], 2)}
        for d, v in sorted(daily.items())
    ]

    return jsonify({
        "period_days": days,
        "total_sales": total_sales,
        "total_purchases": total_purchases,
        "profit": profit,
        "series": series,
    })


@reports_bp.get("/dashboard-summary")
@jwt_required()
def dashboard_summary():
    uid = int(get_jwt_identity())
    role = get_jwt().get("role")

    products = Product.query.filter_by(owner_id=uid).all()
    low_stock = [p for p in products if p.status == "low_stock"]
    out_of_stock = [p for p in products if p.status == "out_of_stock"]

    orders = Order.query.filter(
        (Order.retailer_id == uid) | (Order.wholesaler_id == uid)
    ).order_by(Order.created_at.desc()).limit(5).all()
    orders_count = Order.query.filter((Order.retailer_id == uid) | (Order.wholesaler_id == uid)).count()

    debts = LedgerEntry.query.filter_by(business_id=uid).filter(
        LedgerEntry.status.in_(["unpaid", "overdue", "partially_paid"])
    ).all()
    total_owed = round(sum(d.amount for d in debts), 2)

    # Orders that have actually posted to the ledger (i.e. delivered) — what this
    # business has bought or sold through the marketplace, not manual entries.
    recent_order_ledger = (
        LedgerEntry.query.filter_by(business_id=uid)
        .filter(LedgerEntry.order_id.isnot(None))
        .order_by(LedgerEntry.created_at.desc())
        .limit(5)
        .all()
    )
    unpaid_order_count = (
        LedgerEntry.query.filter_by(business_id=uid)
        .filter(LedgerEntry.order_id.isnot(None))
        .filter(LedgerEntry.status != "paid")
        .count()
    )

    top_products = sorted(products, key=lambda p: p.quantity, reverse=True)[:5]

    return jsonify({
        "role": role,
        "product_count": len(products),
        "low_stock_count": len(low_stock),
        "out_of_stock_count": len(out_of_stock),
        "total_outstanding_debt": total_owed,
        "orders_count": orders_count,
        "unpaid_order_count": unpaid_order_count,
        "recent_orders": [o.to_dict(include_items=False) for o in orders],
        "recent_order_ledger": [e.to_dict() for e in recent_order_ledger],
        "top_products_by_stock": [p.to_dict() for p in top_products],
    })
