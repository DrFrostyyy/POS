from rest_framework import serializers
from django.contrib.auth.models import User
from .models import (
    StoreSettings, Category, Product, Customer, Order, OrderItem
)


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name']


class StoreSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = StoreSettings
        fields = '__all__'


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = '__all__'


class ProductSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    
    class Meta:
        model = Product
        fields = '__all__'


class CustomerSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(read_only=True)
    full_address = serializers.CharField(read_only=True)
    last_purchase_date = serializers.SerializerMethodField()
    total_spend = serializers.SerializerMethodField()
    
    class Meta:
        model = Customer
        fields = '__all__'
    
    def get_last_purchase_date(self, obj):
        last_purchase = obj.get_last_purchase_date()
        return last_purchase.isoformat() if last_purchase else None
    
    def get_total_spend(self, obj):
        return float(obj.get_total_spend())
    
    def validate(self, data):
        """make sure at least email or phone is provided"""
        email = data.get('email', '')
        phone = data.get('phone', '')
        if not email and not phone:
            raise serializers.ValidationError('Either email address or phone number must be provided.')
        return data


class OrderItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    product_barcode = serializers.CharField(source='product.barcode', read_only=True)
    
    class Meta:
        model = OrderItem
        fields = '__all__'


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    customer_name = serializers.SerializerMethodField()
    customer_email = serializers.CharField(source='customer.email', read_only=True)
    customer_phone = serializers.CharField(source='customer.phone', read_only=True)
    cashier_name = serializers.CharField(source='cashier.username', read_only=True)
    
    class Meta:
        model = Order
        fields = '__all__'
    
    def get_customer_name(self, obj):
        if obj.customer:
            return f"{obj.customer.first_name} {obj.customer.last_name}".strip()
        return None


class OrderCreateSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True)
    
    class Meta:
        model = Order
        fields = ['customer', 'payment_method', 'notes', 'items', 'discount_type', 'discount_value']
    
    def create(self, validated_data):
        items_data = validated_data.pop('items')
        discount_type = validated_data.pop('discount_type', None)
        discount_value = validated_data.pop('discount_value', 0) or 0
        
        # generate order number if not provided
        if 'order_number' not in validated_data:
            from django.utils import timezone
            last_order = Order.objects.order_by('-id').first()
            order_num = last_order.id + 1 if last_order else 1
            validated_data['order_number'] = f"ORD-{timezone.now().strftime('%Y%m%d')}-{order_num:04d}"
        
        order = Order.objects.create(**validated_data)
        
        subtotal = 0
        for item_data in items_data:
            from .models import Product
            product_id = item_data['product']
            product = Product.objects.get(id=product_id)
            quantity = item_data['quantity']
            price = item_data['price']
            item_discount = item_data.get('discount', 0) or 0
            item_subtotal = (price * quantity) - item_discount
            
            OrderItem.objects.create(
                order=order,
                product=product,
                quantity=quantity,
                price=price,
                discount=item_discount,
                subtotal=item_subtotal
            )
            
            # update product stock
            product.stock_quantity -= quantity
            product.save()
            
            subtotal += item_subtotal
        
        # calc discount
        discount_amount = 0
        if discount_type and discount_value > 0:
            if discount_type == 'percentage':
                discount_amount = subtotal * (discount_value / 100)
            else:  # fixed
                discount_amount = min(discount_value, subtotal)
        
        # calc tax and total (on subtotal after discount)
        settings = StoreSettings.objects.first()
        tax_rate = settings.tax_rate if settings else 0
        taxable_amount = subtotal - discount_amount
        tax_amount = taxable_amount * (tax_rate / 100)
        total = taxable_amount + tax_amount
        
        order.subtotal = subtotal
        order.discount_type = discount_type or ''
        order.discount_value = discount_value
        order.discount_amount = discount_amount
        order.tax_amount = tax_amount
        order.total = total
        order.status = 'completed'
        order.save()
        
        return order

