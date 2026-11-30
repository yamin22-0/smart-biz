from datetime import datetime
import uuid
from app.extensions import db


def now():
    return datetime.utcnow()


def new_tracking_code():
    return uuid.uuid4().hex[:12]


# ---------------------------------------------------------------------------
# Users & Branches
# ---------------------------------------------------------------------------

class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(150), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)

    # 'retailer' | 'wholesaler' | 'admin'
    role = db.Column(db.String(20), nullable=False, default="retailer")
    business_name = db.Column(db.String(150), nullable=False)

    # 'active' | 'inactive' | 'suspended'
    status = db.Column(db.String(20), nullable=False, default="active")

    created_at = db.Column(db.DateTime, default=now)

    branches = db.relationship("Branch", backref="owner", lazy=True, cascade="all, delete-orphan")
    products = db.relationship("Product", backref="owner", lazy=True, cascade="all, delete-orphan")
    notifications = db.relationship("Notification", backref="user", lazy=True, cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "email": self.email,
            "role": self.role,
            "business_name": self.business_name,
            "status": self.status,
            "created_at": self.created_at.isoformat(),
        }


class Branch(db.Model):
    """Stretch feature: multi-branch/location support."""
    __tablename__ = "branches"

    id = db.Column(db.Integer, primary_key=True)
    owner_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    name = db.Column(db.String(120), nullable=False)
    location = db.Column(db.String(200), nullable=True)
    is_main = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=now)

    products = db.relationship("Product", backref="branch", lazy=True)

    def to_dict(self):
        return {
            "id": self.id,
            "owner_id": self.owner_id,
            "name": self.name,
            "location": self.location,
            "is_main": self.is_main,
            "created_at": self.created_at.isoformat(),
        }


# ---------------------------------------------------------------------------
# Products / Stock
# ---------------------------------------------------------------------------

class Product(db.Model):
    __tablename__ = "products"

    id = db.Column(db.Integer, primary_key=True)
    owner_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    branch_id = db.Column(db.Integer, db.ForeignKey("branches.id"), nullable=True)

    name = db.Column(db.String(150), nullable=False)
    sku = db.Column(db.String(60), nullable=True)
    category = db.Column(db.String(80), nullable=True)

    cost_price = db.Column(db.Float, nullable=False, default=0.0)
    sale_price = db.Column(db.Float, nullable=False, default=0.0)
    quantity = db.Column(db.Integer, nullable=False, default=0)
    low_stock_threshold = db.Column(db.Integer, nullable=False, default=10)

    image_url = db.Column(db.String(300), nullable=True)
    created_at = db.Column(db.DateTime, default=now)
    updated_at = db.Column(db.DateTime, default=now, onupdate=now)

    price_history = db.relationship("PriceHistory", backref="product", lazy=True, cascade="all, delete-orphan")
    stock_adjustments = db.relationship("StockAdjustment", backref="product", lazy=True, cascade="all, delete-orphan")

    @property
    def status(self):
        if self.quantity <= 0:
            return "out_of_stock"
        if self.quantity <= self.low_stock_threshold:
            return "low_stock"
        return "in_stock"

    @property
    def margin(self):
        if self.sale_price is None:
            return 0
        return round(self.sale_price - self.cost_price, 2)

    def to_dict(self):
        return {
            "id": self.id,
            "owner_id": self.owner_id,
            "branch_id": self.branch_id,
            "name": self.name,
            "sku": self.sku,
            "category": self.category,
            "cost_price": self.cost_price,
            "sale_price": self.sale_price,
            "quantity": self.quantity,
            "low_stock_threshold": self.low_stock_threshold,
            "status": self.status,
            "margin": self.margin,
            "image_url": self.image_url,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat(),
        }


class PriceHistory(db.Model):
    """Supports the 'Reprice' update action — keeps price history for accurate past P&L."""
    __tablename__ = "price_history"

    id = db.Column(db.Integer, primary_key=True)
    product_id = db.Column(db.Integer, db.ForeignKey("products.id"), nullable=False)
    old_price = db.Column(db.Float, nullable=False)
    new_price = db.Column(db.Float, nullable=False)
    effective_date = db.Column(db.DateTime, nullable=False, default=now)
    changed_by = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    reason = db.Column(db.String(200), nullable=True)
    created_at = db.Column(db.DateTime, default=now)

    def to_dict(self):
        return {
            "id": self.id,
            "product_id": self.product_id,
            "old_price": self.old_price,
            "new_price": self.new_price,
            "effective_date": self.effective_date.isoformat(),
            "changed_by": self.changed_by,
            "reason": self.reason,
            "created_at": self.created_at.isoformat(),
        }


class StockAdjustment(db.Model):
    """Supports the 'Restock / Adjust Quantity' update action."""
    __tablename__ = "stock_adjustments"

    id = db.Column(db.Integer, primary_key=True)
    product_id = db.Column(db.Integer, db.ForeignKey("products.id"), nullable=False)
    change_qty = db.Column(db.Integer, nullable=False)  # positive = restock, negative = removal
    reason = db.Column(db.String(200), nullable=True)  # damaged, returned, recount, restock...
    adjusted_by = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    created_at = db.Column(db.DateTime, default=now)

    def to_dict(self):
        return {
            "id": self.id,
            "product_id": self.product_id,
            "change_qty": self.change_qty,
            "reason": self.reason,
            "adjusted_by": self.adjusted_by,
            "created_at": self.created_at.isoformat(),
        }


# ---------------------------------------------------------------------------
# Orders (wholesaler <-> retailer)
# ---------------------------------------------------------------------------

class Order(db.Model):
    __tablename__ = "orders"

    id = db.Column(db.Integer, primary_key=True)
    retailer_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    wholesaler_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)

    # pending -> approved -> in_transit -> delivered -> confirmed  (or rejected / cancelled)
    status = db.Column(db.String(20), nullable=False, default="pending")
    total_amount = db.Column(db.Float, nullable=False, default=0.0)
    delivery_date = db.Column(db.DateTime, nullable=True)
    notes = db.Column(db.String(300), nullable=True)

    # Public tracking — lets a QR code resolve to order status with no login needed.
    tracking_code = db.Column(db.String(32), unique=True, nullable=False, default=new_tracking_code)

    # Payment (simulated — recorded instantly, no real gateway involved)
    payment_status = db.Column(db.String(20), nullable=False, default="unpaid")  # unpaid | paid
    payment_reference = db.Column(db.String(40), nullable=True)
    paid_at = db.Column(db.DateTime, nullable=True)

    # Lifecycle timestamps — stamped as the order moves, so the full journey can be shown
    approved_at = db.Column(db.DateTime, nullable=True)
    shipped_at = db.Column(db.DateTime, nullable=True)
    delivered_at = db.Column(db.DateTime, nullable=True)
    confirmed_at = db.Column(db.DateTime, nullable=True)

    created_at = db.Column(db.DateTime, default=now)
    updated_at = db.Column(db.DateTime, default=now, onupdate=now)

    items = db.relationship("OrderItem", backref="order", lazy=True, cascade="all, delete-orphan")

    retailer = db.relationship("User", foreign_keys=[retailer_id])
    wholesaler = db.relationship("User", foreign_keys=[wholesaler_id])

    def to_dict(self, include_items=True):
        data = {
            "id": self.id,
            "retailer_id": self.retailer_id,
            "retailer_name": self.retailer.business_name if self.retailer else None,
            "wholesaler_id": self.wholesaler_id,
            "wholesaler_name": self.wholesaler.business_name if self.wholesaler else None,
            "status": self.status,
            "total_amount": self.total_amount,
            "delivery_date": self.delivery_date.isoformat() if self.delivery_date else None,
            "notes": self.notes,
            "tracking_code": self.tracking_code,
            "payment_status": self.payment_status,
            "payment_reference": self.payment_reference,
            "paid_at": self.paid_at.isoformat() if self.paid_at else None,
            "created_at": self.created_at.isoformat(),
            "approved_at": self.approved_at.isoformat() if self.approved_at else None,
            "shipped_at": self.shipped_at.isoformat() if self.shipped_at else None,
            "delivered_at": self.delivered_at.isoformat() if self.delivered_at else None,
            "confirmed_at": self.confirmed_at.isoformat() if self.confirmed_at else None,
            "updated_at": self.updated_at.isoformat(),
        }
        if include_items:
            data["items"] = [i.to_dict() for i in self.items]
        return data

    def to_public_dict(self):
        """Safe subset shown on the public /track/<code> page — no login required."""
        return {
            "id": self.id,
            "retailer_name": self.retailer.business_name if self.retailer else None,
            "wholesaler_name": self.wholesaler.business_name if self.wholesaler else None,
            "status": self.status,
            "total_amount": self.total_amount,
            "payment_status": self.payment_status,
            "paid_at": self.paid_at.isoformat() if self.paid_at else None,
            "created_at": self.created_at.isoformat(),
            "approved_at": self.approved_at.isoformat() if self.approved_at else None,
            "shipped_at": self.shipped_at.isoformat() if self.shipped_at else None,
            "delivered_at": self.delivered_at.isoformat() if self.delivered_at else None,
            "confirmed_at": self.confirmed_at.isoformat() if self.confirmed_at else None,
            "items": [i.to_dict() for i in self.items],
        }


class OrderItem(db.Model):
    __tablename__ = "order_items"

    id = db.Column(db.Integer, primary_key=True)
    order_id = db.Column(db.Integer, db.ForeignKey("orders.id"), nullable=False)
    product_id = db.Column(db.Integer, db.ForeignKey("products.id"), nullable=False)
    quantity = db.Column(db.Integer, nullable=False, default=1)
    unit_price = db.Column(db.Float, nullable=False, default=0.0)

    product = db.relationship("Product")

    def to_dict(self):
        return {
            "id": self.id,
            "order_id": self.order_id,
            "product_id": self.product_id,
            "product_name": self.product.name if self.product else None,
            "quantity": self.quantity,
            "unit_price": self.unit_price,
            "subtotal": round(self.quantity * self.unit_price, 2),
        }


# ---------------------------------------------------------------------------
# Ledger (debt book / invoicing)
# ---------------------------------------------------------------------------

class LedgerEntry(db.Model):
    __tablename__ = "ledger_entries"

    id = db.Column(db.Integer, primary_key=True)
    business_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    counterparty_name = db.Column(db.String(150), nullable=False)

    # Set when this entry was generated automatically from a delivered order —
    # lets payment made on either side stay in sync.
    order_id = db.Column(db.Integer, db.ForeignKey("orders.id"), nullable=True)

    # 'sale' | 'purchase' | 'payment'
    entry_type = db.Column(db.String(20), nullable=False, default="sale")
    amount = db.Column(db.Float, nullable=False, default=0.0)

    # 'paid' | 'partially_paid' | 'unpaid' | 'overdue'
    status = db.Column(db.String(20), nullable=False, default="unpaid")

    due_date = db.Column(db.DateTime, nullable=True)
    reference = db.Column(db.String(80), nullable=True)  # invoice number
    notes = db.Column(db.String(300), nullable=True)

    created_at = db.Column(db.DateTime, default=now)
    updated_at = db.Column(db.DateTime, default=now, onupdate=now)

    def to_dict(self):
        return {
            "id": self.id,
            "business_id": self.business_id,
            "counterparty_name": self.counterparty_name,
            "order_id": self.order_id,
            "entry_type": self.entry_type,
            "amount": self.amount,
            "status": self.status,
            "due_date": self.due_date.isoformat() if self.due_date else None,
            "reference": self.reference,
            "notes": self.notes,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat(),
        }


# ---------------------------------------------------------------------------
# Notifications (stretch)
# ---------------------------------------------------------------------------

class Notification(db.Model):
    __tablename__ = "notifications"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    message = db.Column(db.String(300), nullable=False)

    # 'low_stock' | 'overdue_debt' | 'order_update' | 'general'
    n_type = db.Column(db.String(30), nullable=False, default="general")
    is_read = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=now)

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "message": self.message,
            "type": self.n_type,
            "is_read": self.is_read,
            "created_at": self.created_at.isoformat(),
        }
