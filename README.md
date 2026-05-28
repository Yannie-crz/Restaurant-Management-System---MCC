# TableOS — Restaurant Management System

TableOS is a **production-grade tablet-first Restaurant Management System** built with React frontend and Django REST API backend. Designed for efficient multi-user restaurant operations with real-time coordination.

**mcc-profe6** — Object Oriented Programming Project for PROFE6

## Features

### Core Modules
- **Floor Plan** — Visual table management with drag-drop, merge, clear operations, and zone organization
- **Reservations** — Booking system with conflict detection, time slot validation, and party sizing
- **Menu** — Dynamic menu management with categories, items, tags (allergies/dietary), and pricing
- **Kitchen Display System (KDS)** — Real-time order tracking with status progression and notifications

### Authentication & Authorization
- PIN-based login (4 roles: kitchen, waiter, manager, admin)
- JWT token-based session management (8h access, 1d refresh)
- Role-based access control with permission hierarchy

### API Endpoints
- **Restaurant Meta** — Settings, business hours, currency, time zone
- **Tables** — CRUD with zones, capacity, status (available/reserved/occupied/blocked)
- **Reservations** — Full lifecycle: upcoming → seated → no-show/completed, with conflict detection
- **Menu** — Categories and items with tags and pricing
- **Orders** — Order creation, status progression (open → sent → preparing → ready → served → closed)
- **Zones** — Spatial organization of tables

## Local Development

### Backend Setup

```bash
cd backend
python -m venv venv
venv\Scripts\activate  # Windows
# source venv/bin/activate  # Linux/Mac
pip install -r requirements.txt
copy .env.example .env  # Windows
# cp .env.example .env  # Linux/Mac
python manage.py migrate
python manage.py seed_data
python manage.py runserver
```

Backend runs on **http://localhost:8000**

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on **http://localhost:5173** with Vite proxy routing `/api` to backend

## API Authentication

All requests (except `/api/auth/login/`) require JWT Bearer token:

```bash
# Login with PIN (1234=admin, 5678=manager, 0000=waiter, 9999=kitchen)
curl -X POST http://localhost:8000/api/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{"pin":"1234"}'

# Response: { "access": "...", "refresh": "...", "user": {...} }

# Use access token for all requests
curl -H "Authorization: Bearer <access_token>" \
  http://localhost:8000/api/tables/
```

## Data Models

### UserProfile
- Roles: kitchen (1) < waiter (2) < manager (3) < admin (4)
- Maps PIN credentials to Django User

### RestaurantMeta
- Business hours, currency, timezone, slot duration
- Single instance per restaurant

### Table
- Status: available/reserved/occupied/blocked
- Relationships: Zone (spatial grouping), Reservations, Orders

### Reservation
- Status: upcoming/seated/no-show/cancelled/completed
- Conflict detection: prevents overlapping reservations on same table
- Supports multi-table reservations

### Order
- Status: open/sent/preparing/ready/served/closed
- Items with pricing, allergies, add-ons
- Linked to Table and optionally Reservation

### MenuItem
- Tags for dietary restrictions (vegan, GF, spicy, nuts, dairy, shellfish)
- Category-based organization
- Price in cents (integer)

## Architecture

### Frontend (React + Vite + Tailwind)
- `App.jsx` — Global state management with `useReducer`, API hydration on auth
- `apiClient.js` — Centralized API layer with JWT token management
- Component modules — FloorPlan, Reservations, MenuModule, Kitchen (KDS)
- Drawer component — Unified form for reservation and order creation
- Real-time KDS polling every 15 seconds

### Backend (Django 5 + DRF + JWT)
- `models.py` — 8 core models with relationships and validation
- `serializers.py` — DRF serializers with field mapping (camelCase ↔ snake_case)
- `views.py` — ViewSets with custom actions (clear, seat, send_to_kitchen, advance_status)
- `permissions.py` — Role-based access control (IsAdmin, IsManagerOrAbove, IsWaiterOrAbove)
- `seed_data.py` — Management command to populate demo data
- SQLite for local dev, PostgreSQL recommended for production

## Environment Variables

### Backend (.env)
```
SECRET_KEY=dev-secret-key-for-testing
DEBUG=True
DATABASE_URL=sqlite:///tableos.db  # or postgres://...
ALLOWED_HOSTS=localhost,127.0.0.1
CORS_ALLOWED_ORIGINS=http://localhost:5173
```

### Frontend
- API URL: `http://localhost:8000/api` (via Vite proxy in dev)
- In production: Set `VITE_API_URL` environment variable

## Deployment (Render.yaml)

The `render.yaml` file contains a multi-service deployment:
- **Frontend** — Static site built with Vite
- **Backend** — Python runtime with Django + Gunicorn
- **Database** — PostgreSQL (auto-provisioned)

## Testing Credentials

After `python manage.py seed_data`:

| Role | PIN | Permission Level |
|------|-----|------------------|
| Admin | 1234 | Full access (create, edit, delete) |
| Manager | 5678 | Tables, reservations, menu (no delete) |
| Waiter | 0000 | View tables, manage reservations |
| Kitchen | 9999 | View orders only, advance status |

## Development Workflow

1. **Start Backend** — Terminal 1
   ```bash
   cd backend && venv\Scripts\activate && python manage.py runserver
   ```

2. **Start Frontend** — Terminal 2
   ```bash
   cd frontend && npm run dev
   ```

3. **Access App** — Browser to http://localhost:5173
   - Select role → Enter PIN → Dashboard

## Key Implementation Details

### Conflict Detection
- Backend: `ReservationSerializer.validate()` checks overlapping reservations
- Frontend: UI blocks reservation creation if conflict detected
- Returns detailed conflict message with conflicting reservation ID

### KDS Polling
- Polls `/api/orders/?status=sent,preparing,ready` every 15 seconds
- Uses `useRef` to avoid stale closures in `setInterval`
- Triggers success toast on status transition to 'ready'

### API Field Mapping
- Frontend uses camelCase: `userId`, `tableIds`, `startTime`
- Backend uses snake_case: `user_id`, `table_ids`, `start_time`
- Automatic conversion in `App.jsx` via mapper functions
- Tag enums: frontend "Vegan" ↔ backend "vegan"

### Multi-Table Reservations
- `table_ids` JSONField stores array of related table IDs
- Conflict detection checks all tables in the array
- Status transitions atomically update all tables

## Project Structure

```
frontend/
├── src/
│   ├── App.jsx                          # Global state, reducers, mappers
│   ├── apiClient.js                     # JWT auth, API layer
│   ├── main.jsx                         # React entry point
│   └── app/components/
│       ├── AuthScreen.jsx               # PIN login (1234/5678/0000/9999)
│       ├── TopNav.jsx                   # Navigation, logout
│       ├── FloorPlan.jsx                # Table CRUD, drag-drop, merge
│       ├── Reservations.jsx             # Booking system, conflict detection
│       ├── MenuModule.jsx               # Menu management
│       ├── Kitchen.jsx                  # KDS with 15s polling
│       ├── Settings.jsx                 # Meta settings, CSV export
│       ├── Drawer.jsx                   # Unified reservation/order forms
│       ├── Modal.jsx, Toast.jsx, etc.   # UI components
│       └── ui/                          # shadcn/ui components
├── package.json                         # React, Tailwind, Vite, Lucide
└── vite.config.js                       # /api proxy to backend

backend/
├── manage.py                            # Django CLI
├── requirements.txt                     # Django, DRF, Psycopg2, python-decouple, dj-database-url
├── .env.example                         # Environment template
├── tableos/
│   ├── settings.py                      # Django config, INSTALLED_APPS, JWT
│   ├── urls.py                          # URL routing (admin, /api/*, /auth/*)
│   └── wsgi.py                          # WSGI app
└── api/
    ├── models.py                        # 8 models: UserProfile, RestaurantMeta, Zone, Table, Category, MenuItem, Reservation, Order
    ├── serializers.py                   # DRF serializers, conflict detection
    ├── views.py                         # ViewSets with custom actions
    ├── permissions.py                   # Role-based permission classes
    ├── urls.py                          # Router config
    └── management/commands/seed_data.py # Demo data initialization
```

## Common Tasks

### Create a new table type
1. Edit `TABLE_DIMS` in `App.jsx`
2. In FloorPlan component, add to dropdown
3. Tables created with new type automatically get dimensions

### Add a menu tag
1. Update `TAG_FROM_API` and `TAG_TO_API` in `App.jsx`
2. Add choice in backend `MenuItem` model tags field
3. Frontend automatically converts on create/update

### Add new orders filter
- Edit `Kitchen.jsx` polling query parameter
- Example: `?status=sent,preparing` to exclude 'ready' orders

### Export reservation data
- Use Settings.jsx CSV export button
- Exports all reservations with dates, guest info, pricing

## Error Handling

### Frontend
- 401 Unauthorized → Automatic logout, redirect to auth
- 403 Forbidden → Display permission denied message
- 409 Conflict → Show conflict details (overlapping reservation)
- Network errors → Retry toast with offline indicator

### Backend
- Invalid PIN → 401 Unauthorized
- Missing auth token → 401 Unauthorized with detail
- Insufficient permissions → 403 Forbidden
- Reservation conflict → 400 Bad Request with conflict details

## Performance Optimizations

- JWT stored in memory (secure vs XSS)
- Refresh token in httpOnly cookie (vs CSRF)
- API calls debounced in forms
- KDS uses `useRef` to prevent re-renders from polling
- Tailwind CSS (no build step overhead)
- Vite for fast dev server and optimized build

## Future Enhancements

- [ ] Image uploads for menu items
- [ ] Real-time WebSocket updates instead of polling
- [ ] Staff management with shift scheduling
- [ ] Payment integration for bill settlement
- [ ] Multi-location support
- [ ] Analytics dashboard
- [ ] Printer integration for orders

