from django.core.management.base import BaseCommand
from pos_app.models import Product
from django.core.management import call_command


class Command(BaseCommand):
    help = 'Clear all products and repopulate with new data'

    def handle(self, *args, **options):
        # Delete all existing products
        count = Product.objects.count()
        Product.objects.all().delete()
        self.stdout.write(self.style.SUCCESS(f'Deleted {count} existing products'))
        
        # Repopulate with new data
        call_command('populate_products')
        self.stdout.write(self.style.SUCCESS('Products reset and repopulated successfully!'))

