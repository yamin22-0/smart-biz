"""
Seed the database with demo data so the app is ready to demo immediately.
Run with: python seed.py
"""
from datetime import datetime, timedelta

from app import create_app
from app.extensions import db, bcrypt
from app.models import User, Branch, Product, Order, OrderItem, LedgerEntry, Notification

app = create_app()


def pw(plain):
    return bcrypt.generate_password_hash(plain).decode("utf-8")


with app.app_context():
    db.drop_all()
    db.create_all()

    wholesaler = User(
        name="James Mwangi", email="james@wholesalehub.co.ke", password_hash=pw("pass123"),
        role="wholesaler", business_name="Wholesale Hub Ltd",
    )
    retailer = User(
        name="Aisha Njoroge", email="aisha@dukastore.co.ke", password_hash=pw("pass123"),
        role="retailer", business_name="Aisha's Duka",
    )
    db.session.add_all([wholesaler, retailer])
    db.session.commit()

    main_branch = Branch(owner_id=retailer.id, name="Main Shop", location="Nairobi CBD", is_main=True)
    db.session.add(main_branch)
    db.session.commit()

    products = [
        Product(owner_id=wholesaler.id, name="Rice 25kg", sku="RC-25", category="Grains",
                cost_price=2200, sale_price=2600, quantity=140, low_stock_threshold=20),
        Product(owner_id=wholesaler.id, name="Cooking Oil 5L", sku="CO-5L", category="Oils",
                cost_price=900, sale_price=1150, quantity=8, low_stock_threshold=15),
        Product(owner_id=retailer.id, name="Sugar 2kg", sku="SG-2", category="Groceries",
                cost_price=220, sale_price=280, quantity=60, low_stock_threshold=10, branch_id=main_branch.id),
        Product(owner_id=retailer.id, name="Maize Flour 2kg", sku="MF-2", category="Groceries",
                cost_price=150, sale_price=190, quantity=5, low_stock_threshold=10, branch_id=main_branch.id),
    ]
    db.session.add_all(products)
    db.session.commit()

    order = Order(
        retailer_id=retailer.id, wholesaler_id=wholesaler.id, status="approved",
        delivery_date=datetime.utcnow() + timedelta(days=2), notes="Weekly restock",
    )
    order.items.append(OrderItem(product_id=products[0].id, quantity=10, unit_price=products[0].sale_price))
    order.items.append(OrderItem(product_id=products[1].id, quantity=15, unit_price=products[1].sale_price))
    order.total_amount = round(10 * products[0].sale_price + 15 * products[1].sale_price, 2)
    db.session.add(order)

    ledger_entries = [
        LedgerEntry(business_id=retailer.id, counterparty_name="Wholesale Hub Ltd", entry_type="purchase",
                    amount=26000, status="unpaid", due_date=datetime.utcnow() + timedelta(days=7),
                    reference="INV-1001"),
        LedgerEntry(business_id=retailer.id, counterparty_name="Walk-in customer", entry_type="sale",
                    amount=3400, status="paid", reference="INV-1002"),
        LedgerEntry(business_id=retailer.id, counterparty_name="Peter Kamau (credit)", entry_type="sale",
                    amount=1500, status="overdue", due_date=datetime.utcnow() - timedelta(days=3),
                    reference="INV-1003"),
    ]
    db.session.add_all(ledger_entries)

    db.session.add(Notification(user_id=retailer.id, message="Maize Flour 2kg is low on stock (5 left)",
                                 n_type="low_stock"))
    db.session.add(Notification(user_id=retailer.id, message="Invoice INV-1003 is overdue by 3 days",
                                 n_type="overdue_debt"))

    db.session.commit()
    print("Seed complete.")
    print("Wholesaler login: james@wholesalehub.co.ke / pass123")
    print("Retailer login:   aisha@dukastore.co.ke / pass123")
