# Quick Start Guide

## Starting the POS System

### Step 1: Start the Backend (Django)

1. Open a terminal/PowerShell and navigate to the backend directory:
```powershell
cd backend
```

2. Activate the virtual environment (if not already activated):
```powershell
venv\Scripts\activate
```

3. Run migrations (creates the database):
```powershell
python manage.py migrate
```

4. Create a superuser (admin account):
```powershell
python manage.py createsuperuser
```
   - Enter a username, email (optional), and password when prompted

5. Start the Django server:
```powershell
python manage.py runserver
```

The backend will be running at: **http://localhost:8000**

### Step 2: Start the Frontend (React)

1. Open a **NEW** terminal/PowerShell window and navigate to the frontend directory:
```powershell
cd frontend
```

2. Install dependencies (only needed the first time):
```powershell
npm install
```

3. Start the development server:
```powershell
npm run dev
```

The frontend will be running at: **http://localhost:5173**

### Step 3: Access the Application

1. Open your browser and go to: **http://localhost:5173**
2. Login with the superuser credentials you created
3. Start using the POS system!

## Troubleshooting

- **Backend won't start**: Make sure the virtual environment is activated and all dependencies are installed (`pip install -r requirements.txt`)
- **Frontend won't start**: Make sure Node.js is installed and run `npm install` first
- **Can't login**: Make sure you created a superuser with `python manage.py createsuperuser`
- **Database errors**: Run `python manage.py migrate` to create/update the database

## Next Steps

- Add products in the Products page
- Create categories in the Categories page
- Customize your store in Settings (name, colors, etc.)
- Start making sales in the POS page!

