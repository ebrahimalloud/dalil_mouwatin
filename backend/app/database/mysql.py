# ─────────────────────────────────────────────────────────────
#  database/mysql.py
#  Manages the MySQL connection pool and database initialisation.
#  On first startup it creates all tables and seeds sample data.
#  On subsequent startups it only runs safe ALTER TABLE migrations
#  to add new columns without destroying existing data.
# ─────────────────────────────────────────────────────────────

import mysql.connector                    # official MySQL driver for Python
from mysql.connector import pooling       # connection-pool module (reuse connections)
from app.config import settings           # app settings read from .env file

# Module-level pool variable — shared across all requests
_pool = None


def get_pool():
    """
    Return (or create) the global MySQL connection pool.
    A pool keeps several open connections ready so each HTTP request
    does not have to open and close a new connection every time.
    """
    global _pool
    if _pool is None:                     # only create the pool once
        try:
            _pool = pooling.MySQLConnectionPool(
                pool_name="dalil_pool",   # internal name for the pool
                pool_size=5,              # keep 5 connections open at the same time
                host=settings.MYSQL_HOST,
                port=settings.MYSQL_PORT,
                user=settings.MYSQL_USER,
                password=settings.MYSQL_PASSWORD,
                database=settings.MYSQL_DB,
                autocommit=False,         # we control commits manually
            )
        except Exception as e:
            # Raise a clear error instead of a cryptic MySQL error message
            raise RuntimeError(
                f"Cannot connect to MySQL ({settings.MYSQL_HOST}:{settings.MYSQL_PORT} "
                f"db={settings.MYSQL_DB} user={settings.MYSQL_USER}). "
                f"Make sure MySQL is running and root has privileges. Error: {e}"
            ) from e
    return _pool


def get_db():
    """
    FastAPI dependency that yields one database connection per request.
    Usage in a route:  db = Depends(get_db)
    The connection is automatically returned to the pool when the request ends.
    """
    try:
        pool = get_pool()
        conn = pool.get_connection()      # borrow a connection from the pool
    except RuntimeError:
        raise                             # re-raise our friendly error message
    except Exception as e:
        raise RuntimeError(f"MySQL connection error: {e}") from e
    try:
        yield conn                        # give the connection to the route function
    finally:
        conn.close()                      # always return connection to pool when done


def init_db():
    """
    Run on application startup.
    1. Creates the database if it does not exist yet.
    2. Creates all tables (IF NOT EXISTS — safe to run multiple times).
    3. Runs ALTER TABLE migrations to add new language columns.
    4. Seeds default admin user, categories and sample services.
    """

    # ── Step 1: connect without selecting a database ──────────
    # We connect to MySQL itself first so we can CREATE the database
    conn = mysql.connector.connect(
        host=settings.MYSQL_HOST,
        port=settings.MYSQL_PORT,
        user=settings.MYSQL_USER,
        password=settings.MYSQL_PASSWORD,
    )
    cursor = conn.cursor()

    # Create the database with UTF-8 full support (emoji, Arabic, Tifinagh …)
    cursor.execute(
        f"CREATE DATABASE IF NOT EXISTS {settings.MYSQL_DB} "
        f"CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
    )
    cursor.execute(f"USE {settings.MYSQL_DB}")   # switch to our database

    # ── Step 2: create tables ─────────────────────────────────

    # categories table — stores service categories (Civil Status, Health, …)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS categories (
            id       INT AUTO_INCREMENT PRIMARY KEY,
            name_fr  VARCHAR(100) NOT NULL,          -- French name
            name_ar  VARCHAR(100),                   -- Arabic name
            name_ber VARCHAR(100),                   -- Tamazight name
            name_en  VARCHAR(100),                   -- English name
            icon     VARCHAR(50),                    -- emoji icon
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    """)

    # services table — the main content of the app
    # Each text field has four language variants: _fr _ar _en _ber
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS services (
            id          INT AUTO_INCREMENT PRIMARY KEY,
            category_id INT,                          -- FK → categories

            icon        VARCHAR(50),                  -- emoji icon shown on card

            -- French content
            title_fr        VARCHAR(200) NOT NULL,
            description_fr  TEXT,
            steps_fr        JSON,                     -- list of step strings
            required_documents_fr JSON,               -- list of document strings

            -- Arabic content
            title_ar        VARCHAR(200),
            description_ar  TEXT,
            steps_ar        JSON,
            required_documents_ar JSON,

            -- English content
            title_en        VARCHAR(200),
            description_en  TEXT,
            steps_en        JSON,
            required_documents_en JSON,

            -- Tamazight / Amazigh content
            title_ber       VARCHAR(200),
            description_ber TEXT,
            steps_ber       JSON,
            required_documents_ber JSON,

            -- Common metadata
            processing_time VARCHAR(100),             -- e.g. "3-7 jours"
            fee             VARCHAR(100),             -- e.g. "Gratuit" or "200 MAD"
            difficulty      ENUM('easy','medium','hard') DEFAULT 'medium',
            legal_reference VARCHAR(300),             -- law or decree reference
            tags            JSON,                     -- search keywords list
            active          BOOLEAN DEFAULT TRUE,     -- soft-delete flag

            created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

            FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    """)

    # users table — registered citizens and admins
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id                INT AUTO_INCREMENT PRIMARY KEY,
            name              VARCHAR(150) NOT NULL,
            email             VARCHAR(200) NOT NULL UNIQUE,
            password_hash     VARCHAR(300) NOT NULL,   -- bcrypt hash, never plain text
            role              ENUM('admin','user') DEFAULT 'user',
            pack              ENUM('free','medium','premium') DEFAULT 'free',
            active            BOOLEAN DEFAULT TRUE,
            search_count      INT DEFAULT 0,           -- total searches ever
            daily_search_count INT DEFAULT 0,          -- searches today
            last_search_date  DATE,                    -- date of last search (for daily reset)
            join_date         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    """)

    # subscriptions table — tracks paid subscription history
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS subscriptions (
            id         INT AUTO_INCREMENT PRIMARY KEY,
            user_id    INT NOT NULL,
            pack       ENUM('free','medium','premium') NOT NULL,
            start_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            end_date   TIMESTAMP NULL DEFAULT NULL,   -- NULL means ongoing
            amount     DECIMAL(10,2),                 -- amount paid in MAD
            status     ENUM('active','expired','cancelled') DEFAULT 'active',
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    """)

    conn.commit()   # save the table creation

    # ── Step 3: migrations — add new columns to existing tables ──
    # We check if each column exists before adding it.
    # This is safe to run every startup without breaking existing data.
    migrations = [
        # These columns were added after the initial release
        ("services", "steps_en",               "ALTER TABLE services ADD COLUMN steps_en JSON AFTER steps_ar"),
        ("services", "required_documents_en",  "ALTER TABLE services ADD COLUMN required_documents_en JSON AFTER required_documents_ar"),
        ("services", "title_ber",              "ALTER TABLE services ADD COLUMN title_ber VARCHAR(200) AFTER title_en"),
        ("services", "description_ber",        "ALTER TABLE services ADD COLUMN description_ber TEXT AFTER description_en"),
        ("services", "steps_ber",              "ALTER TABLE services ADD COLUMN steps_ber JSON AFTER steps_en"),
        ("services", "required_documents_ber", "ALTER TABLE services ADD COLUMN required_documents_ber JSON AFTER required_documents_en"),
    ]

    for table, column, alter_sql in migrations:
        # Check information_schema — does this column already exist?
        cursor.execute("""
            SELECT COUNT(*) FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = %s AND TABLE_NAME = %s AND COLUMN_NAME = %s
        """, (settings.MYSQL_DB, table, column))

        if cursor.fetchone()[0] == 0:        # 0 means column does not exist yet
            cursor.execute(alter_sql)        # add the column
            print(f"  Migration applied: {table}.{column}")
        # else: column already exists, skip silently

    conn.commit()

    # ── Step 4: seed default admin account ────────────────────
    cursor.execute("SELECT COUNT(*) FROM users WHERE role='admin'")
    if cursor.fetchone()[0] == 0:            # only seed if no admin exists yet
        from passlib.context import CryptContext
        pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")
        hashed = pwd_ctx.hash("admin123")    # hash the default password
        cursor.execute(
            "INSERT INTO users (name, email, password_hash, role, pack) VALUES (%s,%s,%s,%s,%s)",
            ("Administrateur", "admin@dalil.ma", hashed, "admin", "premium"),
        )

    # ── Step 5: seed categories ────────────────────────────────
    cursor.execute("SELECT COUNT(*) FROM categories")
    if cursor.fetchone()[0] == 0:
        # Each tuple: (name_fr, name_ar, name_ber, name_en, icon)
        cats = [
            ("État Civil",     "الحالة المدنية",  "Taɣda n Lḥal",     "Civil Status",   "👤"),
            ("Urbanisme",      "التعمير",          "Tasɣunt n Temdint", "Urban Planning", "🏗️"),
            ("Fiscalité",      "الجبايات",         "Taxsa",             "Taxation",       "💰"),
            ("Santé",          "الصحة",            "Taẓult",            "Health",         "🏥"),
            ("Transport",      "النقل",            "Abrid",             "Transport",      "🚗"),
            ("Éducation",      "التعليم",          "Tazrawt",           "Education",      "📚"),
            ("Social",         "الاجتماعي",        "Amagnu",            "Social",         "🤝"),
            ("Commerce",       "التجارة",          "Tamɣart",           "Commerce",       "🏪"),
        ]
        cursor.executemany(
            "INSERT INTO categories (name_fr, name_ar, name_ber, name_en, icon) VALUES (%s,%s,%s,%s,%s)",
            cats,
        )

    # ── Step 6: seed sample services ──────────────────────────
    cursor.execute("SELECT COUNT(*) FROM services")
    if cursor.fetchone()[0] == 0:
        import json

        def j(lst):
            """Shortcut: convert Python list → JSON string for MySQL JSON columns."""
            return json.dumps(lst, ensure_ascii=False)

        services = [
            # CIN Renewal
            dict(
                category_id=1, icon="🪪",
                title_fr="Renouvellement de la CIN",
                title_ar="تجديد بطاقة التعريف الوطنية",
                title_en="CIN Renewal",
                title_ber="Asnifel n Tawriqt CIN",
                description_fr="Renouvellement de la Carte d'Identité Nationale pour les citoyens marocains.",
                description_ar="تجديد بطاقة التعريف الوطنية للمواطنين المغاربة.",
                description_en="Renewal of the National Identity Card for Moroccan citizens.",
                description_ber="Asnifel n tawriqt n umsifal i yimsifalen imarrkaniyen.",
                steps_fr=j(["Se rendre à la commune","Remplir le formulaire","Déposer les documents","Payer les frais","Récupérer la CIN"]),
                steps_ar=j(["التوجه إلى الجماعة","ملء الاستمارة","إيداع الوثائق","أداء الرسوم","استلام البطاقة"]),
                steps_en=j(["Go to the municipality","Fill in the form","Submit documents","Pay the fee","Collect the card"]),
                steps_ber=j(["Ddu ɣer taddart","Amḍan uɣalen n wefrag","Suter isekkilen","Xdem taxsa","Kkes tawriqt"]),
                docs_fr=j(["Ancienne CIN ou acte de naissance","2 photos d'identité","Justificatif de domicile"]),
                docs_ar=j(["البطاقة القديمة أو عقد الازدياد","صورتان شخصيتان","وثيقة إثبات السكن"]),
                docs_en=j(["Old ID or birth certificate","2 passport photos","Proof of address"]),
                docs_ber=j(["Tawriqt qbil neɣ tawriqt n tiallit","Sin n tiwlafin","Tawriqt n taddart"]),
                processing_time="3 à 7 jours", fee="Gratuit", difficulty="easy",
                legal_reference="Dahir n°1-07-80 du 20 mars 2007",
                tags=j(["CIN","carte identité","renouvellement"]),
            ),
            # RAMED Card
            dict(
                category_id=4, icon="🏥",
                title_fr="Carte RAMED",
                title_ar="بطاقة راميد",
                title_en="RAMED Card",
                title_ber="Tawriqt RAMED",
                description_fr="Régime d'Assistance Médicale pour les économiquement démunis.",
                description_ar="نظام المساعدة الطبية للفئات المعوزة.",
                description_en="Medical Assistance Scheme for the economically destitute.",
                description_ber="Tawuri n tallalt n taẓult i wid ur nesɛin ara iqelliden.",
                steps_fr=j(["Retirer le dossier à la commune","Rassembler les documents","Déposer le dossier","Enquête sociale","Recevoir la carte"]),
                steps_ar=j(["سحب الملف من الجماعة","جمع الوثائق","إيداع الملف","بحث اجتماعي","استلام البطاقة"]),
                steps_en=j(["Pick up the file at the municipality","Gather documents","Submit the file","Social inquiry","Receive the card"]),
                steps_ber=j(["Kkes afaylu seg taddart","Mudd isekkilen","Suter afaylu","Anadi amagnu","Kkes tawriqt"]),
                docs_fr=j(["Formulaire RAMED","CIN","Livret de famille","Certificat de résidence","Justificatif de non-revenu"]),
                docs_ar=j(["استمارة راميد","البطاقة الوطنية","دفتر العائلة","شهادة السكن","وثيقة عدم الدخل"]),
                docs_en=j(["RAMED form","ID card","Family booklet","Residence certificate","Proof of no income"]),
                docs_ber=j(["Afrag RAMED","Tawriqt CIN","Adlis n tewwaɣt","Tawriqt n taddart","Tawriqt war axdam"]),
                processing_time="1 à 2 mois", fee="Gratuit", difficulty="medium",
                legal_reference="Loi n°65-00 portant code de la couverture médicale",
                tags=j(["RAMED","santé","assistance médicale"]),
            ),
        ]

        for s in services:
            cursor.execute("""
                INSERT INTO services (
                    category_id, icon,
                    title_fr, title_ar, title_en, title_ber,
                    description_fr, description_ar, description_en, description_ber,
                    steps_fr, steps_ar, steps_en, steps_ber,
                    required_documents_fr, required_documents_ar,
                    required_documents_en, required_documents_ber,
                    processing_time, fee, difficulty, legal_reference, tags
                ) VALUES (
                    %(category_id)s, %(icon)s,
                    %(title_fr)s, %(title_ar)s, %(title_en)s, %(title_ber)s,
                    %(description_fr)s, %(description_ar)s, %(description_en)s, %(description_ber)s,
                    %(steps_fr)s, %(steps_ar)s, %(steps_en)s, %(steps_ber)s,
                    %(docs_fr)s, %(docs_ar)s, %(docs_en)s, %(docs_ber)s,
                    %(processing_time)s, %(fee)s, %(difficulty)s, %(legal_reference)s, %(tags)s
                )
            """, s)

    conn.commit()       # save all seeded data
    cursor.close()
    conn.close()        # close the bootstrap connection (pool handles the rest)
