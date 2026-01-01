from django.core.management.base import BaseCommand
from pos_app.models import Customer
import random


class Command(BaseCommand):
    help = 'Populate database with customers with Filipino names'

    def handle(self, *args, **options):
        # Filipino names - common first names and surnames
        first_names = [
            'Maria', 'Jose', 'Juan', 'Ana', 'Carlos', 'Rosa', 'Pedro', 'Carmen',
            'Antonio', 'Elena', 'Manuel', 'Rita', 'Francisco', 'Luz', 'Miguel', 'Teresa',
            'Ricardo', 'Sofia', 'Roberto', 'Isabel', 'Fernando', 'Cristina', 'Ramon', 'Patricia',
            'Alberto', 'Monica', 'Eduardo', 'Gloria', 'Alfredo', 'Amelia', 'Rodrigo', 'Victoria',
            'Enrique', 'Andrea', 'Jorge', 'Diana', 'Luis', 'Maricel', 'Angel', 'Jennifer',
            'Mario', 'Michelle', 'Rafael', 'Angela', 'Sergio', 'Grace', 'Daniel', 'Karen',
            'Andres', 'Melissa', 'Felipe', 'Stephanie', 'Gabriel', 'Nicole', 'Hector', 'Christine'
        ]
        
        surnames = [
            'Santos', 'Reyes', 'Cruz', 'Bautista', 'Ocampo', 'Garcia', 'Mendoza', 'Torres',
            'Fernandez', 'Villanueva', 'Ramos', 'Gonzales', 'Del Rosario', 'Castillo', 'Rivera', 'Morales',
            'Aquino', 'Dela Cruz', 'Lopez', 'Martinez', 'Sanchez', 'Romero', 'Flores', 'Dela Rosa',
            'Villanueva', 'Perez', 'Gutierrez', 'Dela Torre', 'Navarro', 'Jimenez', 'Alvarez', 'Moreno',
            'Herrera', 'Medina', 'Ortega', 'Vargas', 'Silva', 'Castro', 'Molina', 'Dominguez',
            'Vega', 'Ramos', 'Guerrero', 'Pena', 'Soto', 'Contreras', 'Valdez', 'Espinoza',
            'Mercado', 'Salazar', 'Vasquez', 'Cortez', 'Aguilar', 'Marquez', 'Velasco', 'Fuentes'
        ]
        
        # Common Philippine phone number prefixes
        phone_prefixes = ['0917', '0918', '0919', '0920', '0921', '0922', '0923', '0925', '0926', '0927', '0928', '0929', '0930', '0931', '0932', '0933', '0934', '0935', '0936', '0937', '0938', '0939', '0940', '0941', '0942', '0943', '0946', '0947', '0948', '0949', '0950', '0951', '0953', '0954', '0955', '0956', '0961', '0962', '0963', '0965', '0966', '0967', '0970', '0971', '0973', '0974', '0975', '0977', '0978', '0979', '0981', '0989', '0992', '0993', '0994', '0995', '0997', '0998', '0999']
        
        # Common Philippine addresses
        addresses = [
            '123 Rizal Street, Quezon City',
            '456 EDSA, Mandaluyong City',
            '789 Taft Avenue, Manila',
            '321 Ayala Avenue, Makati City',
            '654 Ortigas Avenue, Pasig City',
            '987 Shaw Boulevard, Mandaluyong',
            '147 Commonwealth Avenue, Quezon City',
            '258 Katipunan Avenue, Quezon City',
            '369 España Boulevard, Manila',
            '741 Boni Avenue, Mandaluyong',
            '852 Timog Avenue, Quezon City',
            '963 Aurora Boulevard, Quezon City',
            '159 Maginhawa Street, Quezon City',
            '357 Tomas Morato Avenue, Quezon City',
            '468 Kalayaan Avenue, Quezon City',
            '579 West Avenue, Quezon City',
            '680 East Avenue, Quezon City',
            '791 Kamias Road, Quezon City',
            '802 Visayas Avenue, Quezon City',
            '913 Mindanao Avenue, Quezon City'
        ]
        
        created_count = 0
        
        # Generate 50 customers
        for i in range(50):
            first_name = random.choice(first_names)
            surname = random.choice(surnames)
            full_name = f"{first_name} {surname}"
            
            # Check if customer already exists
            if not Customer.objects.filter(name=full_name).exists():
                # Generate email
                email = f"{first_name.lower()}.{surname.lower()}@email.com"
                
                # Generate phone number
                phone = f"{random.choice(phone_prefixes)}{random.randint(100000, 999999)}"
                
                # Random address
                address = random.choice(addresses)
                
                Customer.objects.create(
                    name=full_name,
                    email=email,
                    phone=phone,
                    address=address
                )
                created_count += 1
        
        self.stdout.write(
            self.style.SUCCESS(
                f'Successfully created {created_count} customers with Filipino names!'
            )
        )

