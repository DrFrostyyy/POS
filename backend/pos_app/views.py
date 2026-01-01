from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Sum, Count, Q
from django.utils import timezone
from datetime import timedelta
from .models import (
    StoreSettings, Category, Product, Customer, Order, OrderItem
)
from .serializers import (
    StoreSettingsSerializer, CategorySerializer, ProductSerializer,
    CustomerSerializer, OrderSerializer, OrderCreateSerializer
)
from .utils import generate_pdf_receipt


class StoreSettingsViewSet(viewsets.ModelViewSet):
    queryset = StoreSettings.objects.all()
    serializer_class = StoreSettingsSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        # return single settings obj or create default
        settings = StoreSettings.objects.first()
        if not settings:
            settings = StoreSettings.objects.create()
        return StoreSettings.objects.filter(id=settings.id)


class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        queryset = Category.objects.all()
        search = self.request.query_params.get('search', None)
        if search:
            queryset = queryset.filter(name__icontains=search)
        return queryset


class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.all()
    serializer_class = ProductSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        queryset = Product.objects.filter(is_active=True)
        category = self.request.query_params.get('category', None)
        search = self.request.query_params.get('search', None)
        barcode = self.request.query_params.get('barcode', None)
        ordering = self.request.query_params.get('ordering', 'name')
        
        if category:
            queryset = queryset.filter(category_id=category)
        if search:
            queryset = queryset.filter(
                Q(name__icontains=search) | Q(barcode__icontains=search)
            )
        if barcode:
            queryset = queryset.filter(barcode=barcode)
        
        # apply ordering
        queryset = queryset.order_by(ordering)
        
        return queryset


class CustomerViewSet(viewsets.ModelViewSet):
    queryset = Customer.objects.all()
    serializer_class = CustomerSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        queryset = Customer.objects.all()
        search = self.request.query_params.get('search', None)
        if search:
            queryset = queryset.filter(
                Q(first_name__icontains=search) | 
                Q(last_name__icontains=search) | 
                Q(email__icontains=search) | 
                Q(phone__icontains=search)
            )
        return queryset


class OrderViewSet(viewsets.ModelViewSet):
    queryset = Order.objects.all()
    permission_classes = [IsAuthenticated]
    
    def get_serializer_class(self):
        if self.action == 'create':
            return OrderCreateSerializer
        return OrderSerializer
    
    def get_queryset(self):
        queryset = Order.objects.select_related('customer', 'cashier').prefetch_related('items__product').all()
        status_filter = self.request.query_params.get('status', None)
        date_from = self.request.query_params.get('date_from', None)
        date_to = self.request.query_params.get('date_to', None)
        search = self.request.query_params.get('search', None)
        ordering = self.request.query_params.get('ordering', '-created_at')
        
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        if date_from:
            queryset = queryset.filter(created_at__gte=date_from)
        if date_to:
            queryset = queryset.filter(created_at__lte=date_to)
        if search:
            queryset = queryset.filter(
                Q(order_number__icontains=search) |
                Q(customer__first_name__icontains=search) |
                Q(customer__last_name__icontains=search) |
                Q(customer__email__icontains=search) |
                Q(customer__phone__icontains=search) |
                Q(items__product__name__icontains=search)
            ).distinct()
        
        # apply ordering
        queryset = queryset.order_by(ordering)
        
        return queryset
    
    def create(self, request, *args, **kwargs):
        serializer = OrderCreateSerializer(data=request.data)
        if serializer.is_valid():
            order = serializer.save(cashier=request.user)
            return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=True, methods=['get'])
    def receipt(self, request, pk=None):
        """Generate PDF receipt for an order"""
        order = self.get_object()
        pdf_buffer = generate_pdf_receipt(order)
        
        from django.http import HttpResponse
        response = HttpResponse(pdf_buffer.getvalue(), content_type='application/pdf')
        response['Content-Disposition'] = f'attachment; filename="receipt_{order.order_number}.pdf"'
        return response
    
    @action(detail=True, methods=['post'])
    def refund(self, request, pk=None):
        """Process a refund for an order"""
        order = self.get_object()
        
        if order.status == 'refunded':
            return Response(
                {'error': 'Order has already been refunded'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        if order.status != 'completed':
            return Response(
                {'error': 'Only completed orders can be refunded'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        refund_reason = request.data.get('reason', '')
        
        # restore product stock
        for item in order.items.all():
            product = item.product
            product.stock_quantity += item.quantity
            product.save()
        
        # update order status
        order.status = 'refunded'
        order.refund_reason = refund_reason
        order.refunded_by = request.user
        order.refunded_at = timezone.now()
        order.save()
        
        return Response(OrderSerializer(order).data, status=status.HTTP_200_OK)
    
    @action(detail=False, methods=['get'])
    def analytics(self, request):
        """Get sales analytics data"""
        today = timezone.now().date()
        week_ago = today - timedelta(days=7)
        month_ago = today - timedelta(days=30)
        
        # get date filters from query params
        date_from = request.query_params.get('date_from', None)
        date_to = request.query_params.get('date_to', None)
        
        # base queryset for completed orders
        base_queryset = Order.objects.filter(status='completed')
        
        # apply date filters if provided
        from datetime import datetime
        if date_from:
            try:
                date_from_obj = datetime.strptime(date_from, '%Y-%m-%d').date()
                base_queryset = base_queryset.filter(created_at__date__gte=date_from_obj)
            except ValueError:
                pass
        
        if date_to:
            try:
                date_to_obj = datetime.strptime(date_to, '%Y-%m-%d').date()
                base_queryset = base_queryset.filter(created_at__date__lte=date_to_obj)
            except ValueError:
                pass
        
        # today's stats (only if no date filter applied)
        if not date_from and not date_to:
            today_orders = base_queryset.filter(created_at__date=today)
        else:
            today_orders = base_queryset.none()
        today_total = today_orders.aggregate(Sum('total'))['total__sum'] or 0
        today_count = today_orders.count()
        
        # this week's stats (only if no date filter applied)
        if not date_from and not date_to:
            week_orders = base_queryset.filter(created_at__date__gte=week_ago)
        else:
            week_orders = base_queryset
        week_total = week_orders.aggregate(Sum('total'))['total__sum'] or 0
        week_count = week_orders.count()
        
        # this month's stats (only if no date filter applied)
        if not date_from and not date_to:
            month_orders = base_queryset.filter(created_at__date__gte=month_ago)
        else:
            month_orders = base_queryset
        month_total = month_orders.aggregate(Sum('total'))['total__sum'] or 0
        month_count = month_orders.count()
        
        # daily sales for last 7 days (or filtered range)
        if date_from and date_to:
            try:
                start_date = datetime.strptime(date_from, '%Y-%m-%d').date()
                end_date = datetime.strptime(date_to, '%Y-%m-%d').date()
                # limit to 30 days max for perf
                if (end_date - start_date).days > 30:
                    end_date = start_date + timedelta(days=30)
            except ValueError:
                start_date = week_ago
                end_date = today
        else:
            start_date = week_ago
            end_date = today
        
        daily_sales = []
        current_date = start_date
        while current_date <= end_date:
            day_orders = base_queryset.filter(created_at__date=current_date)
            day_total = day_orders.aggregate(Sum('total'))['total__sum'] or 0
            daily_sales.append({
                'date': current_date.isoformat(),
                'total': float(day_total)
            })
            current_date += timedelta(days=1)
        
        # top products (for filtered period)
        from .models import OrderItem
        top_products = OrderItem.objects.filter(
            order__in=base_queryset
        ).values('product__name').annotate(
            total_sold=Sum('quantity')
        ).order_by('-total_sold')[:5]
        
        return Response({
            'today': {'total': float(today_total), 'count': today_count},
            'week': {'total': float(week_total), 'count': week_count},
            'month': {'total': float(month_total), 'count': month_count},
            'daily_sales': daily_sales,
            'top_products': list(top_products)
        })

