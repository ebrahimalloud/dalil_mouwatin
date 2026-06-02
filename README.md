# دليل المواطن — Dalil Al Mouwatin

Guide des Services Administratifs du Maroc

## Stack technique

| Couche | Technologie |
|--------|------------|
| Frontend | React 18, React Router 6, i18next, Recharts |
| Backend | FastAPI (Python), Uvicorn |
| Base de données relationnelle | MySQL 8 (via XAMPP) |
| Base de données documents | MongoDB (optionnel pour chatbot/logs) |
| Auth | JWT (python-jose + bcrypt) |
| IA Chatbot | OpenAI GPT-3.5 (optionnel) + réponses règles |

## Installation rapide

### 1. Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate          # Windows
pip install -r requirements.txt

# Copier la config
copy .env.example .env
# Editer .env si nécessaire (mot de passe MySQL, etc.)

# Lancer
uvicorn main:app --reload --port 8000
```

L'API sera disponible sur http://localhost:8000  
Documentation Swagger : http://localhost:8000/docs

### 2. Frontend

```bash
cd frontend
npm install
copy .env.example .env
npm start
```

L'application sera disponible sur http://localhost:3000

### 3. Base de données

- Démarrer XAMPP (MySQL)
- L'application crée automatiquement la base `dalil_mouwatin` et les tables au démarrage
- Compte admin créé automatiquement : `admin@dalil.ma` / `admin123`

## Comptes de démonstration

| Rôle | Email | Mot de passe |
|------|-------|-------------|
| Admin | admin@dalil.ma | admin123 |

## Routes API

### Auth
- `POST /api/auth/register` — Inscription
- `POST /api/auth/login` — Connexion (retourne JWT)
- `GET /api/auth/me` — Profil utilisateur courant

### Services
- `GET /api/services` — Liste avec pagination, filtres (q, category_id, difficulty)
- `GET /api/services/{id}` — Détail d'un service
- `POST /api/services` — Créer (admin)
- `PUT /api/services/{id}` — Modifier (admin)
- `DELETE /api/services/{id}` — Supprimer (admin)
- `GET /api/services/categories/all` — Liste des catégories

### Utilisateurs (admin)
- `GET /api/users` — Liste des utilisateurs
- `PUT /api/users/{id}` — Modifier pack/statut/rôle
- `DELETE /api/users/{id}` — Supprimer

### Stats admin
- `GET /api/admin/stats` — Statistiques dashboard

### Chatbot
- `POST /api/chatbot/message` — Envoyer un message (medium/premium uniquement)

## Structure du projet

```
PAS-E-GUIDE/
├── backend/
│   ├── main.py                  # Point d'entrée FastAPI
│   ├── requirements.txt
│   └── app/
│       ├── config.py            # Variables d'environnement
│       ├── database/
│       │   ├── mysql.py         # Pool MySQL + init_db()
│       │   └── mongodb.py       # Client MongoDB async
│       ├── middleware/
│       │   └── auth.py          # JWT helpers
│       └── routes/
│           ├── auth.py
│           ├── services.py
│           ├── users.py
│           ├── admin.py
│           └── chatbot.py
└── frontend/
    ├── package.json
    └── src/
        ├── App.jsx              # Router principal
        ├── i18n/                # Traductions FR/AR/EN
        ├── styles/moroccan.css  # Design system marocain
        ├── context/AuthContext.js
        ├── services/api.js      # Axios client
        ├── components/
        │   ├── shared/Navbar.jsx
        │   ├── shared/Chatbot.jsx
        │   └── admin/AdminSidebar.jsx
        └── pages/
            ├── citizen/
            │   ├── HomePage.jsx
            │   ├── ServicesPage.jsx
            │   ├── ServiceDetailPage.jsx
            │   ├── LoginPage.jsx
            │   └── RegisterPage.jsx
            └── admin/
                ├── AdminLayout.jsx
                ├── AdminDashboard.jsx
                ├── AdminServices.jsx
                └── AdminUsers.jsx
```

## Règles métier

| Pack | Vues/jour | Chatbot |
|------|-----------|---------|
| Gratuit | 3 | Non |
| Médium (49 MAD/mois) | 20 | 10 messages/jour |
| Premium (99 MAD/mois) | Illimité | Illimité |

## Variables d'environnement (.env)

```env
SECRET_KEY=your-super-secret-key
MYSQL_HOST=localhost
MYSQL_USER=root
MYSQL_PASSWORD=
MYSQL_DB=dalil_mouwatin
MONGODB_URL=mongodb://localhost:27017
OPENAI_API_KEY=sk-...   # optionnel pour le chatbot IA
FRONTEND_URL=http://localhost:3000
```
