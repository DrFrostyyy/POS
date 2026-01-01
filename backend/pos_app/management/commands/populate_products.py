from django.core.management.base import BaseCommand
from pos_app.models import Category, Product
from decimal import Decimal
import random


class Command(BaseCommand):
    help = 'Populate database with tech products'

    def handle(self, *args, **options):
        # Define categories and their products with proper brand names
        categories_data = {
            'Smartphones': [
                ('TechMax Pro 12', 'Premium smartphone with advanced features', 25999, 18000, 25),
                ('SpeedPhone Ultra', 'High-speed performance smartphone', 18999, 13000, 30),
                ('VisionPhone Plus', 'Beautiful design with great camera', 14999, 10000, 35),
                ('DuraPhone X', 'Durable and long-lasting smartphone', 12999, 8500, 40),
                ('PowerPhone Max', 'Powerful battery life smartphone', 16999, 11500, 28),
                ('ValuePhone Lite', 'Best value for money smartphone', 8999, 6000, 50),
                ('ElitePhone Pro', 'Elite class smartphone', 34999, 25000, 15),
                ('BasicPhone Entry', 'Affordable basic smartphone', 5999, 4000, 60),
                ('GamePhone Beast', 'Gaming-focused smartphone', 22999, 16000, 22),
                ('CameraPhone Pro', 'Professional camera smartphone', 27999, 20000, 18),
                ('BusinessPhone Elite', 'Business-oriented smartphone', 19999, 14000, 25),
                ('StudyPhone Student', 'Student-friendly smartphone', 7999, 5500, 45),
            ],
            'Laptops': [
                ('WorkBook Pro', 'Work-focused laptop', 34999, 25000, 20),
                ('GameBook Beast', 'High-performance gaming laptop', 59999, 45000, 12),
                ('StudyBook Student', 'Student-friendly laptop', 24999, 18000, 30),
                ('BusinessBook Pro', 'Professional business laptop', 44999, 32000, 18),
                ('ValueBook Entry', 'Affordable laptop option', 19999, 14000, 35),
                ('EliteBook Premium', 'Premium laptop experience', 79999, 60000, 8),
                ('PortableBook Light', 'Lightweight portable laptop', 39999, 29000, 22),
                ('DesignBook Creative', 'Design and creative work laptop', 54999, 40000, 15),
                ('OfficeBook Standard', 'Standard office laptop', 27999, 20000, 28),
                ('PowerBook Performance', 'High-performance laptop', 69999, 52000, 10),
                ('StarterBook Basic', 'Starter laptop for beginners', 17999, 12500, 40),
                ('UltraBook Premium', 'Ultra-premium laptop', 99999, 75000, 5),
            ],
            'Tablets': [
                ('ProTab Elite', 'Professional tablet device', 22999, 16000, 25),
                ('VisionTab Plus', 'Beautiful tablet design', 18999, 13000, 30),
                ('SpeedTab Fast', 'Fast performance tablet', 15999, 11000, 35),
                ('ValueTab Entry', 'Affordable tablet option', 9999, 7000, 45),
                ('EliteTab Premium', 'Premium tablet experience', 34999, 25000, 15),
                ('StudyTab Student', 'Student-friendly tablet', 12999, 9000, 40),
                ('BusinessTab Pro', 'Business tablet device', 27999, 20000, 20),
                ('GameTab Play', 'Gaming-focused tablet', 24999, 18000, 18),
                ('DesignTab Creative', 'Creative work tablet', 29999, 22000, 22),
                ('PortableTab Light', 'Lightweight portable tablet', 19999, 14000, 28),
                ('StarterTab Basic', 'Basic starter tablet', 7999, 5500, 50),
                ('KidsTab Safe', 'Safe tablet for kids', 14999, 10000, 32),
            ],
            'Accessories': [
                ('ProtectCase Pro', 'Protective phone case', 499, 300, 100),
                ('DuraCase Strong', 'Durable phone case', 799, 500, 80),
                ('StyleCase Design', 'Beautiful design phone case', 599, 400, 90),
                ('PowerBank Max 20000mAh', 'High-capacity power bank', 1299, 900, 60),
                ('PowerBank Value 10000mAh', 'Value power bank', 899, 600, 75),
                ('WirelessCharger Fast', 'Fast wireless charger', 1499, 1000, 50),
                ('Cable USB-C Pro', 'USB-C charging cable', 399, 250, 120),
                ('Cable Lightning Pro', 'Lightning charging cable', 499, 300, 110),
                ('Headphones Style', 'Beautiful headphones', 1999, 1300, 45),
                ('Headphones Premium', 'Premium quality headphones', 3999, 2800, 30),
                ('Earbuds Wireless Pro', 'Wireless earbuds', 2499, 1700, 55),
                ('Speaker Portable Pro', 'Portable Bluetooth speaker', 2999, 2000, 40),
            ],
            'Gaming': [
                ('GameMouse Pro', 'Professional gaming mouse', 2499, 1700, 35),
                ('GameKeyboard Mech', 'Mechanical gaming keyboard', 3999, 2800, 28),
                ('GameHeadset Pro', 'Professional gaming headset', 3499, 2400, 30),
                ('GameController X', 'Gaming controller device', 2999, 2100, 40),
                ('GamePad XL', 'Extra large gaming mousepad', 899, 600, 60),
                ('GameChair Comfort', 'Comfortable gaming chair', 8999, 6500, 15),
                ('GameDesk Setup', 'Gaming desk setup', 5999, 4200, 20),
                ('GameMonitor 144Hz', 'Fast refresh rate monitor', 12999, 9000, 18),
                ('GameWebcam HD', 'HD gaming webcam', 2999, 2100, 25),
                ('GameMic Clear', 'Clear gaming microphone', 2499, 1700, 32),
                ('GameStand Adjust', 'Adjustable gaming stand', 1999, 1400, 38),
                ('GameLight RGB', 'RGB gaming lighting', 1499, 1000, 45),
            ],
            'Audio': [
                ('Speaker Power Max', 'Powerful speaker system', 3999, 2800, 30),
                ('Speaker Portable Pro', 'Portable speaker device', 2499, 1700, 45),
                ('Headphones Elite', 'Premium headphones', 4999, 3500, 25),
                ('Headphones Value', 'Budget-friendly headphones', 1499, 1000, 55),
                ('Earbuds Wireless Elite', 'Professional wireless earbuds', 3499, 2400, 40),
                ('Earbuds Value', 'Budget wireless earbuds', 999, 700, 65),
                ('Mic Studio Pro', 'Professional studio microphone', 5999, 4200, 20),
                ('Mic Streaming USB', 'USB streaming microphone', 2999, 2100, 35),
                ('Amp Power Pro', 'Power audio amplifier', 7999, 5600, 18),
                ('DAC Digital Pro', 'Digital audio converter', 4499, 3200, 22),
                ('Cable Audio Premium', 'Premium audio cable', 799, 550, 80),
                ('Stand Mic Adjust', 'Adjustable microphone stand', 1499, 1000, 50),
            ],
            'Storage': [
                ('FlashDrive 32GB', '32GB USB flash drive', 399, 250, 100),
                ('FlashDrive 64GB', '64GB USB flash drive', 599, 400, 90),
                ('FlashDrive 128GB', '128GB USB flash drive', 999, 700, 75),
                ('SSD Internal 256GB', '256GB internal SSD', 2999, 2100, 40),
                ('SSD Internal 512GB', '512GB internal SSD', 4999, 3500, 35),
                ('SSD Internal 1TB', '1TB internal SSD', 7999, 5600, 25),
                ('HDD External 1TB', '1TB external hard drive', 2999, 2100, 45),
                ('HDD External 2TB', '2TB external hard drive', 4499, 3200, 35),
                ('HDD External 4TB', '4TB external hard drive', 6999, 4900, 20),
                ('SD Card 64GB', '64GB SD memory card', 499, 350, 85),
                ('SD Card 128GB', '128GB SD memory card', 899, 600, 70),
                ('SD Card 256GB', '256GB SD memory card', 1999, 1400, 55),
            ],
            'Networking': [
                ('Router WiFi Fast', 'Fast WiFi router', 2999, 2100, 30),
                ('Router Mesh System', 'Mesh WiFi router system', 5999, 4200, 18),
                ('Router Basic Entry', 'Basic budget router', 1499, 1000, 45),
                ('Extender WiFi Range', 'WiFi range extender', 1999, 1400, 35),
                ('Switch Network 8-Port', '8-port network switch', 2499, 1700, 28),
                ('Switch Network 16-Port', '16-port network switch', 4499, 3200, 20),
                ('Cable Ethernet Cat6', 'Cat6 Ethernet cable', 399, 250, 100),
                ('Cable Ethernet Cat7', 'Cat7 Ethernet cable', 599, 400, 85),
                ('Adapter USB WiFi', 'USB WiFi adapter', 899, 600, 60),
                ('Adapter USB Ethernet', 'USB to Ethernet adapter', 699, 500, 70),
                ('Modem Router Combo', 'Modem router combo', 3999, 2800, 25),
                ('Access Point WiFi', 'WiFi access point', 3499, 2400, 22),
            ],
            'Monitors': [
                ('Monitor HD 24"', '24-inch HD monitor', 6999, 4900, 25),
                ('Monitor FHD 27"', '27-inch Full HD monitor', 9999, 7000, 20),
                ('Monitor 4K 32"', '32-inch 4K monitor', 19999, 14000, 12),
                ('Monitor Gaming 144Hz', '144Hz gaming monitor', 14999, 10500, 18),
                ('Monitor Ultrawide 34"', '34-inch ultrawide monitor', 24999, 17500, 10),
                ('Monitor Budget 22"', '22-inch budget monitor', 4999, 3500, 35),
                ('Monitor Curved 27"', '27-inch curved monitor', 12999, 9000, 15),
                ('Monitor Portable 15"', '15-inch portable monitor', 7999, 5600, 22),
                ('Monitor Dual Setup', 'Dual monitor setup', 17999, 12600, 14),
                ('Monitor Touch 24"', '24-inch touch monitor', 17999, 12600, 12),
                ('Monitor Professional', 'Professional color monitor', 29999, 21000, 8),
                ('Monitor Basic 20"', '20-inch basic monitor', 3999, 2800, 40),
            ],
            'Peripherals': [
                ('Keyboard Mech Pro', 'Professional mechanical keyboard', 3999, 2800, 30),
                ('Keyboard Membrane', 'Membrane keyboard', 1499, 1000, 55),
                ('Keyboard Wireless', 'Wireless keyboard', 2499, 1700, 40),
                ('Mouse Gaming Pro', 'Professional gaming mouse', 2499, 1700, 45),
                ('Mouse Wireless', 'Wireless mouse', 999, 700, 65),
                ('Mouse Basic USB', 'Basic USB mouse', 499, 350, 80),
                ('Webcam HD 1080p', '1080p HD webcam', 2999, 2100, 35),
                ('Webcam 4K Ultra', '4K ultra webcam', 5999, 4200, 20),
                ('Printer Inkjet', 'Inkjet printer', 4999, 3500, 25),
                ('Printer Laser', 'Laser printer', 8999, 6300, 18),
                ('Scanner Document', 'Document scanner', 3999, 2800, 22),
                ('Pad Mouse Gaming', 'Gaming mouse pad', 899, 600, 70),
            ],
        }

        created_count = 0
        
        for category_name, products in categories_data.items():
            # Get or create category
            category, created = Category.objects.get_or_create(
                name=category_name,
                defaults={'description': f'{category_name} products'}
            )
            
            if created:
                self.stdout.write(self.style.SUCCESS(f'Created category: {category_name}'))
            
            # Create products for this category
            for product_data in products:
                name, description, price, cost, stock = product_data
                
                # Generate unique barcode
                barcode = f'BC{random.randint(100000, 999999)}{random.randint(1000, 9999)}'
                
                # Check if product already exists
                if not Product.objects.filter(name=name).exists():
                    Product.objects.create(
                        name=name,
                        description=description,
                        category=category,
                        price=Decimal(str(price)),
                        cost=Decimal(str(cost)),
                        stock_quantity=stock,
                        barcode=barcode,
                        is_active=True
                    )
                    created_count += 1
        
        self.stdout.write(
            self.style.SUCCESS(
                f'Successfully created {created_count} products across {len(categories_data)} categories!'
            )
        )
