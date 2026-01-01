from django.core.management.base import BaseCommand
from pos_app.models import Order, OrderItem, Customer, Product
from django.contrib.auth.models import User
from django.utils import timezone
from datetime import timedelta
import random
from decimal import Decimal


class Command(BaseCommand):
    help = 'Populate database with sample orders'

    def handle(self, *args, **options):
        # get or create user for cashier
        user, _ = User.objects.get_or_create(
            username='admin',
            defaults={'email': 'admin@example.com'}
        )
        
        # get all customers and products
        customers = list(Customer.objects.all())
        products = list(Product.objects.filter(is_active=True))
        
        if not customers:
            self.stdout.write(self.style.WARNING('No customers found. Please run populate_customers first.'))
            return
        
        if not products:
            self.stdout.write(self.style.WARNING('No products found. Please run populate_products first.'))
            return
        
        # status choices
        statuses = ['completed', 'completed', 'completed', 'pending', 'cancelled']  # mostly completed
        
        # payment methods
        payment_methods = ['cash', 'card', 'digital_wallet', 'bank_transfer']
        
        # create orders for last 30 days
        orders_created = 0
        for day in range(30):
            # create 2-5 orders per day
            orders_per_day = random.randint(2, 5)
            base_date = timezone.now() - timedelta(days=day)
            
            for order_num in range(orders_per_day):
                # random time during the day
                order_time = base_date.replace(
                    hour=random.randint(8, 20),
                    minute=random.randint(0, 59),
                    second=random.randint(0, 59)
                )
                
                # random customer (70% chance has customer, 30% walk-in)
                customer = random.choice(customers) if random.random() < 0.7 else None
                
                # random status
                status = random.choice(statuses)
                
                # create order
                order_number = f"ORD-{order_time.strftime('%Y%m%d')}-{order_num + 1:04d}"
                
                # select random products (1-5 per order)
                num_items = random.randint(1, 5)
                selected_products = random.sample(products, min(num_items, len(products)))
                
                # calc totals
                subtotal = Decimal('0.00')
                items_data = []
                
                for product in selected_products:
                    quantity = random.randint(1, 3)
                    price = product.price
                    item_subtotal = price * quantity
                    subtotal += item_subtotal
                    
                    items_data.append({
                        'product': product,
                        'quantity': quantity,
                        'price': price,
                        'subtotal': item_subtotal
                    })
                
                # apply discount randomly (20% chance)
                discount_type = None
                discount_value = Decimal('0.00')
                discount_amount = Decimal('0.00')
                
                if random.random() < 0.2:
                    if random.random() < 0.5:
                        # percentage discount
                        discount_type = 'percentage'
                        discount_value = Decimal(str(random.choice([5, 10, 15, 20])))
                        discount_amount = subtotal * (discount_value / 100)
                    else:
                        # fixed discount
                        discount_type = 'fixed'
                        discount_value = Decimal(str(random.choice([50, 100, 200, 500])))
                        discount_amount = min(discount_value, subtotal)
                
                # calc tax (assuming 12% vat)
                taxable_amount = subtotal - discount_amount
                tax_amount = taxable_amount * Decimal('0.12')
                total = taxable_amount + tax_amount
                
                # create order
                order = Order.objects.create(
                    order_number=order_number,
                    customer=customer,
                    cashier=user,
                    status=status,
                    subtotal=subtotal,
                    discount_type=discount_type or '',
                    discount_value=discount_value,
                    discount_amount=discount_amount,
                    tax_amount=tax_amount,
                    total=total,
                    payment_method=random.choice(payment_methods),
                    created_at=order_time,
                    updated_at=order_time
                )
                
                # create order items
                for item_data in items_data:
                    OrderItem.objects.create(
                        order=order,
                        product=item_data['product'],
                        quantity=item_data['quantity'],
                        price=item_data['price'],
                        discount=Decimal('0.00'),
                        subtotal=item_data['subtotal']
                    
                    # update product stock (only for completed orders)
                    if status == 'completed':
                        item_data['product'].stock_quantity -= item_data['quantity']
                        item_data['product'].save()
                
                orders_created += 1
        
        self.stdout.write(
            self.style.SUCCESS(f'Successfully created {orders_created} orders')
        )

