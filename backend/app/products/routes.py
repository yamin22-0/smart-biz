from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt

from app.extensions import db
from app.models import Product, PriceHistory, StockAdjustment
from app.utils import paginate_query

products_bp = Blueprint("products", __name__)


def _owned_product_or_none(product_id, uid):
    return Product.query.filter_by(id=product_id, owner_id=uid).first()


# ---- Create --------------------------------------------------------------

@products_bp.post("")
@jwt_required()
def create_product():
    uid = int(get_jwt_identity())
    if get_jwt().get("role") != "wholesaler":
        return jsonify({"error": "Only wholesaler accounts manage a product catalog."}), 403

    data = request.get_json() or {}

    if not data.get("name"):
        return jsonify({"error": "Product name is required"}), 400

    product = Product(
        owner_id=uid,
        branch_id=data.get("branch_id"),
        name=data["name"].strip(),
        sku=data.get("sku"),
        category=data.get("category"),
        cost_price=float(data.get("cost_price", 0)),
        sale_price=float(data.get("sale_price", 0)),
        quantity=int(data.get("quantity", 0)),
        low_stock_threshold=int(data.get("low_stock_threshold", 10)),
        image_url=data.get("image_url"),
    )
    db.session.add(product)
    db.session.commit()
    return jsonify(product.to_dict()), 201


# ---- Read ------------------------------------------------------------------

@products_bp.get("")
@jwt_required()
def list_products():
    uid = int(get_jwt_identity())
    query = Product.query.filter_by(owner_id=uid)

    status = request.args.get("status")
    category = request.args.get("category")
    search = request.args.get("q")

    if category:
        query = query.filter_by(category=category)
    if search:
        query = query.filter(Product.name.ilike(f"%{search}%"))

    query = query.order_by(Product.updated_at.desc())
    result = paginate_query(query, request)
    items = [p.to_dict() for p in result.items]

    if status:
        items = [p for p in items if p["status"] == status]

    return jsonify({
        "items": items,
        "page": result.page,
        "pages": result.pages,
        "total": result.total,
    })


@products_bp.get("/by-owner/<int:owner_id>")
@jwt_required()
def list_by_owner(owner_id):
    """Browse another business's catalog — intentionally cross-tenant-readable,
    so a retailer can pick products when placing an order with a wholesaler."""
    products = Product.query.filter_by(owner_id=owner_id).order_by(Product.name).all()
    return jsonify([p.to_dict() for p in products])


@products_bp.get("/<int:product_id>")
@jwt_required()
def get_product(product_id):
    uid = int(get_jwt_identity())
    product = _owned_product_or_none(product_id, uid)
    if not product:
        return jsonify({"error": "Product not found"}), 404
    return jsonify(product.to_dict())


@products_bp.get("/<int:product_id>/price-history")
@jwt_required()
def price_history(product_id):
    uid = int(get_jwt_identity())
    if not _owned_product_or_none(product_id, uid):
        return jsonify({"error": "Product not found"}), 404
    history = PriceHistory.query.filter_by(product_id=product_id).order_by(PriceHistory.effective_date.desc()).all()
    return jsonify([h.to_dict() for h in history])


@products_bp.get("/<int:product_id>/stock-history")
@jwt_required()
def stock_history(product_id):
    uid = int(get_jwt_identity())
    if not _owned_product_or_none(product_id, uid):
        return jsonify({"error": "Product not found"}), 404
    history = StockAdjustment.query.filter_by(product_id=product_id).order_by(StockAdjustment.created_at.desc()).all()
    return jsonify([h.to_dict() for h in history])


# ---- Update: general edit ---------------------------------------------

@products_bp.put("/<int:product_id>")
@jwt_required()
def update_product(product_id):
    uid = int(get_jwt_identity())
    product = _owned_product_or_none(product_id, uid)
    if not product:
        return jsonify({"error": "Product not found"}), 404

    data = request.get_json() or {}
    for field in ["name", "sku", "category", "low_stock_threshold", "image_url", "branch_id"]:
        if field in data:
            setattr(product, field, data[field])
    db.session.commit()
    return jsonify(product.to_dict())


# ---- Update type 1: Restock / Adjust Quantity ------------------------------

@products_bp.post("/<int:product_id>/restock")
@jwt_required()
def restock_product(product_id):
    uid = int(get_jwt_identity())
    product = _owned_product_or_none(product_id, uid)
    if not product:
        return jsonify({"error": "Product not found"}), 404

    data = request.get_json() or {}
    change_qty = data.get("change_qty")
    if change_qty is None:
        return jsonify({"error": "change_qty is required (positive to add, negative to remove)"}), 400

    change_qty = int(change_qty)
    new_qty = product.quantity + change_qty
    if new_qty < 0:
        return jsonify({"error": "Adjustment would make stock negative"}), 400

    product.quantity = new_qty
    adjustment = StockAdjustment(
        product_id=product.id,
        change_qty=change_qty,
        reason=data.get("reason", "restock"),
        adjusted_by=uid,
    )
    db.session.add(adjustment)
    db.session.commit()
    return jsonify({"product": product.to_dict(), "adjustment": adjustment.to_dict()})


# ---- Update type 2: Reprice, with history kept for accurate past P&L ------

@products_bp.post("/<int:product_id>/reprice")
@jwt_required()
def reprice_product(product_id):
    uid = int(get_jwt_identity())
    product = _owned_product_or_none(product_id, uid)
    if not product:
        return jsonify({"error": "Product not found"}), 404

    data = request.get_json() or {}
    new_price = data.get("new_price")
    if new_price is None:
        return jsonify({"error": "new_price is required"}), 400

    new_price = float(new_price)
    old_price = product.sale_price

    history = PriceHistory(
        product_id=product.id,
        old_price=old_price,
        new_price=new_price,
        changed_by=uid,
        reason=data.get("reason"),
    )
    product.sale_price = new_price

    db.session.add(history)
    db.session.commit()
    return jsonify({"product": product.to_dict(), "price_change": history.to_dict()})


# ---- Delete (with undo support handled client-side via a short grace window)

@products_bp.delete("/<int:product_id>")
@jwt_required()
def delete_product(product_id):
    uid = int(get_jwt_identity())
    product = _owned_product_or_none(product_id, uid)
    if not product:
        return jsonify({"error": "Product not found"}), 404
    db.session.delete(product)
    db.session.commit()
    return jsonify({"message": "Product deleted"}), 200
