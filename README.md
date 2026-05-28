# TableOS — Restaurant Management System

TableOS is a tablet-first Restaurant Management System with a React frontend and Django REST API backend.

**mcc-profe6** — Object Oriented Programming Project for PROFE6

## Local development

### Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
python manage.py migrate
python manage.py seed_data
python manage.py runserver
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```
