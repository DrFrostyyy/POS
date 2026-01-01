from reportlab.lib.pagesizes import letter, A4
from reportlab.lib import colors
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_RIGHT
from io import BytesIO
from .models import StoreSettings
from decimal import Decimal

CURRENCY_SYMBOLS = {
    'PHP': '₱',
    'USD': '$',
    'EUR': '€',
    'GBP': '£',
    'JPY': '¥',
    'AUD': 'A$',
}

def format_currency(amount, currency='PHP'):
    """Format currency amount with symbol"""
    symbol = CURRENCY_SYMBOLS.get(currency, '$')
    if currency == 'JPY':
        return f"{symbol}{int(amount)}"
    return f"{symbol}{float(amount):.2f}"


def generate_pdf_receipt(order):
    """Generate a PDF receipt for an order"""
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, topMargin=0.5*inch, bottomMargin=0.5*inch)
    
    # Get store settings
    settings = StoreSettings.objects.first()
    if not settings:
        settings = StoreSettings.objects.create()
    
    # Story to hold elements
    story = []
    styles = getSampleStyleSheet()
    
    # Custom styles
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=24,
        textColor=colors.HexColor(settings.primary_color),
        alignment=TA_CENTER,
        spaceAfter=12
    )
    
    heading_style = ParagraphStyle(
        'CustomHeading',
        parent=styles['Heading2'],
        fontSize=14,
        textColor=colors.HexColor(settings.secondary_color),
        spaceAfter=6
    )
    
    # Store header
    story.append(Paragraph(settings.store_name, title_style))
    
    if settings.address:
        story.append(Paragraph(settings.address, styles['Normal']))
    if settings.phone:
        story.append(Paragraph(f"Phone: {settings.phone}", styles['Normal']))
    if settings.email:
        story.append(Paragraph(f"Email: {settings.email}", styles['Normal']))
    
    story.append(Spacer(1, 0.2*inch))
    
    # Order info
    story.append(Paragraph(f"<b>Order #:</b> {order.order_number}", styles['Normal']))
    story.append(Paragraph(f"<b>Date:</b> {order.created_at.strftime('%Y-%m-%d %H:%M:%S')}", styles['Normal']))
    if order.customer:
        story.append(Paragraph(f"<b>Customer:</b> {order.customer.name}", styles['Normal']))
    if order.cashier:
        story.append(Paragraph(f"<b>Cashier:</b> {order.cashier.get_full_name() or order.cashier.username}", styles['Normal']))
    
    story.append(Spacer(1, 0.2*inch))
    
    # Get currency symbol
    currency = settings.currency or 'PHP'
    
    # Items table
    data = [['Item', 'Qty', 'Price', 'Subtotal']]
    for item in order.items.all():
        data.append([
            item.product.name,
            str(item.quantity),
            format_currency(item.price, currency),
            format_currency(item.subtotal, currency)
        ])
    
    # Totals
    data.append(['', '', '<b>Subtotal:</b>', format_currency(order.subtotal, currency)])
    if order.discount_amount > 0:
        discount_label = f"Discount ({order.discount_value}%)" if order.discount_type == 'percentage' else "Discount"
        data.append(['', '', f'<b>{discount_label}:</b>', f"-{format_currency(order.discount_amount, currency)}"])
    if order.tax_amount > 0:
        data.append(['', '', '<b>Tax:</b>', format_currency(order.tax_amount, currency)])
    data.append(['', '', '<b>Total:</b>', f"<b>{format_currency(order.total, currency)}</b>"])
    
    table = Table(data, colWidths=[3*inch, 0.8*inch, 1*inch, 1*inch])
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor(settings.primary_color)),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('ALIGN', (1, 0), (1, -1), 'CENTER'),
        ('ALIGN', (2, 0), (-1, -1), 'RIGHT'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 12),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
        ('BACKGROUND', (0, 1), (-1, -4), colors.beige),
        ('GRID', (0, 0), (-1, -1), 1, colors.grey),
        ('ROWBACKGROUNDS', (0, 1), (-1, -4), [colors.white, colors.lightgrey]),
    ]))
    
    story.append(table)
    story.append(Spacer(1, 0.3*inch))
    
    # Footer
    story.append(Paragraph("Thank you for your business!", styles['Normal']))
    story.append(Paragraph(f"Payment Method: {order.payment_method.upper()}", styles['Normal']))
    
    # Build PDF
    doc.build(story)
    buffer.seek(0)
    return buffer

