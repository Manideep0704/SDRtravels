import base64
import json
import mimetypes
import os
import re
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path

DATABASE_PATH = os.getenv("DATABASE_PATH", "roamly.db")
RAW_DATABASE_URL = os.getenv("DATABASE_URL", "").strip()
if RAW_DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = "postgresql://" + RAW_DATABASE_URL[len("postgres://"):]
else:
    DATABASE_URL = RAW_DATABASE_URL
USING_POSTGRES = DATABASE_URL.startswith("postgresql://")

UPLOAD_DIR = Path(
    os.getenv("UPLOAD_DIR", str(Path(__file__).resolve().parent.parent / "uploads"))
)
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

SEED_PACKAGES = [
    {
        "id": "spiti-slow",
        "slug": "spiti-slow-trail",
        "title": "The Slow Trail Through Spiti",
        "place": "Spiti Valley, Himachal Pradesh",
        "region": "Himalayas",
        "category": "Domestic",
        "duration": "8 days · 7 nights",
        "days": 8,
        "price": 28900,
        "rating": "4.98",
        "reviews": 124,
        "group": "8–12",
        "image": "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1100&q=85",
        "accent": "valley",
        "featured": True,
        "tag": "Bestseller",
        "dates": ["2027-05-09", "2027-06-06", "2027-09-12"],
        "description": "Some places ask you to slow down. Spiti is one of them. Follow ancient paths between whitewashed villages, share tea with local families, and watch the Milky Way spill across an impossibly clear sky.",
        "highlights": [
            "Sleep beneath the Milky Way in Langza",
            "Share a home-cooked meal in a traditional homestay",
            "Cross the dramatic Kunzum Pass",
            "Visit the 1,000-year-old Key Monastery",
        ],
        "itinerary": [
            ["Day 1–2", "Into the mountains", "Meet in Shimla and wind your way toward the high desert."],
            ["Day 3", "The village above the clouds", "Explore Kaza and meet the makers who call it home."],
            ["Day 4–5", "Ancient trails", "Visit Key Monastery, Kibber and the fossil village of Langza."],
            ["Day 6–7", "Over the pass", "Cross Kunzum Pass and wake up by the turquoise Chandratal lake."],
            ["Day 8", "The long way home", "A final mountain breakfast before the journey back."],
        ],
    },
    {
        "id": "kerala-backwaters",
        "slug": "kerala-backwater-days",
        "title": "Kerala, at Water Level",
        "place": "Alappuzha, Kerala",
        "region": "South India",
        "category": "Domestic",
        "duration": "5 days · 4 nights",
        "days": 5,
        "price": 18900,
        "rating": "4.96",
        "reviews": 98,
        "group": "6–10",
        "image": "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1100&q=85",
        "accent": "water",
        "featured": True,
        "tag": "Slow travel",
        "dates": ["2027-01-16", "2027-02-20", "2027-03-20"],
        "description": "Drift through a quieter Kerala: canoe at dawn, cook with a family by the water, and let the backwaters set the pace. Five unhurried days, with space to do absolutely nothing.",
        "highlights": [
            "Sunrise canoe ride through narrow canals",
            "A hands-on lunch with a local cook",
            "One night aboard a private houseboat",
            "Walk the spice garden at golden hour",
        ],
        "itinerary": [
            ["Day 1", "Welcome to the water", "Settle into a riverside stay and meet your local host."],
            ["Day 2", "Canals at sunrise", "Paddle through palm-lined waterways before breakfast."],
            ["Day 3", "The houseboat day", "Board a small private boat and drift through the lake."],
            ["Day 4", "A taste of Kerala", "Cook a family lunch and wander the village lanes."],
            ["Day 5", "One more slow morning", "A final breakfast by the water before departures."],
        ],
    },
    {
        "id": "meghalaya",
        "slug": "meghalaya-living-roots",
        "title": "Where the Roots Become Roads",
        "place": "Meghalaya, Northeast India",
        "region": "Northeast",
        "category": "Domestic",
        "duration": "7 days · 6 nights",
        "days": 7,
        "price": 24900,
        "rating": "4.94",
        "reviews": 76,
        "group": "8–10",
        "image": "https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=1100&q=85",
        "accent": "forest",
        "featured": True,
        "tag": "Small group",
        "dates": ["2027-02-14", "2027-04-11", "2027-10-10"],
        "description": "Walk living bridges shaped by hand over generations, listen to rain on a tin roof, and follow forest paths to water that looks too blue to be real.",
        "highlights": [
            "Walk the double-decker living root bridge",
            "Swim beneath the turquoise pools of Dawki",
            "Meet the Khasi communities who shape the forest",
            "Stay in a family-run mountain guesthouse",
        ],
        "itinerary": [
            ["Day 1", "Cloud country", "Arrive in Shillong and settle into a leafy hillside stay."],
            ["Day 2–3", "Living architecture", "Walk to Nongriat and cross its incredible root bridges."],
            ["Day 4–5", "Between river and forest", "Find waterfalls, caves and clear water in the south."],
            ["Day 6", "Khasi table", "Cook, eat and hear stories over a long local lunch."],
            ["Day 7", "A gentle goodbye", "Breakfast above the clouds, then onward journeys."],
        ],
    },
    {
        "id": "rajasthan",
        "slug": "rajasthan-desert-after-dark",
        "title": "Rajasthan After the Crowds",
        "place": "Jaisalmer & the Thar Desert",
        "region": "West India",
        "category": "Domestic",
        "duration": "6 days · 5 nights",
        "days": 6,
        "price": 21900,
        "rating": "4.91",
        "reviews": 83,
        "group": "6–10",
        "image": "https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1100&q=85",
        "accent": "desert",
        "featured": False,
        "tag": "Local favourite",
        "dates": ["2027-01-10", "2027-02-14", "2027-11-07"],
        "description": "A softer side of the desert, timed for the light and the quiet. Wander old lanes with a storyteller, eat in a family courtyard, and sleep beneath a sky full of stars.",
        "highlights": [
            "Walk the old city with a local storyteller",
            "Private sunset picnic in the Thar",
            "Sleep in a hand-built desert camp",
            "Learn the rhythm of a village kitchen",
        ],
        "itinerary": [
            ["Day 1–2", "The golden city", "Meet the makers, storytellers and cooks of Jaisalmer."],
            ["Day 3", "Into the Thar", "Drive out to a quiet village and watch the desert glow."],
            ["Day 4", "Under a million stars", "A short camel trek and a night in a low-impact camp."],
            ["Day 5–6", "Courtyard mornings", "A village breakfast and an easy return to the city."],
        ],
    },
    {
        "id": "nepal",
        "slug": "nepal-trails-and-teahouses",
        "title": "Little Trails, Big Himalaya",
        "place": "Annapurna, Nepal",
        "region": "International",
        "category": "International",
        "duration": "9 days · 8 nights",
        "days": 9,
        "price": 52900,
        "rating": "4.97",
        "reviews": 106,
        "group": "8–12",
        "image": "https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1100&q=85",
        "accent": "mountain",
        "featured": False,
        "tag": "New route",
        "dates": ["2027-03-14", "2027-04-18", "2027-10-17"],
        "description": "A first Himalayan trek made for curious walkers. Follow stone paths between Gurung villages, wake up to Annapurna at your window, and take the long way whenever it feels right.",
        "highlights": [
            "A gentle pace with a local mountain guide",
            "Traditional teahouses chosen by our team",
            "Sunrise over the Annapurna range",
            "A restorative soak in natural hot springs",
        ],
        "itinerary": [
            ["Day 1–2", "Pokhara & first steps", "Meet the team and walk into the foothills."],
            ["Day 3–5", "Village to village", "Take a gentle trail through terraced farms and forests."],
            ["Day 6–7", "The high morning", "Sunrise at Poon Hill and a relaxed descent."],
            ["Day 8–9", "Back by the lake", "Hot springs, a final shared meal and easy onward travel."],
        ],
    },
]

SEED_DESTINATIONS = [
    {
        "name": "The Himalayas",
        "count": "12 journeys",
        "image": "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=900&q=85",
        "filter": "Himalayas",
    },
    {
        "name": "South India",
        "count": "8 journeys",
        "image": "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=900&q=85",
        "filter": "South India",
    },
    {
        "name": "Northeast India",
        "count": "6 journeys",
        "image": "https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=900&q=85",
        "filter": "Northeast",
    },
    {
        "name": "Rajasthan",
        "count": "9 journeys",
        "image": "https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=900&q=85",
        "filter": "West India",
    },
]


def _seed_bookings() -> list[dict]:
    now = datetime.now(timezone.utc)
    return [
        {
            "ref": "RB-261210-K4T7NP",
            "name": "Aarav Mehta",
            "mobile": "9876543210",
            "email": "aarav@example.com",
            "notes": "",
            "packageId": "spiti-slow",
            "packageTitle": "The Slow Trail Through Spiti",
            "date": "2027-05-09",
            "adults": 2,
            "children": 0,
            "status": "PENDING",
            "createdAt": (now - timedelta(minutes=35)).isoformat(),
        },
        {
            "ref": "RB-261209-M8Q2HW",
            "name": "Mira Shah",
            "mobile": "9811122233",
            "email": "mira@example.com",
            "notes": "",
            "packageId": "kerala-backwaters",
            "packageTitle": "Kerala, at Water Level",
            "date": "2027-01-16",
            "adults": 1,
            "children": 1,
            "status": "PENDING",
            "createdAt": (now - timedelta(hours=3)).isoformat(),
        },
        {
            "ref": "RB-261208-Z5C9LK",
            "name": "Rohan Das",
            "mobile": "9988776655",
            "email": "rohan@example.com",
            "notes": "",
            "packageId": "meghalaya",
            "packageTitle": "Where the Roots Become Roads",
            "date": "2027-02-14",
            "adults": 2,
            "children": 0,
            "status": "CONFIRMED",
            "createdAt": (now - timedelta(hours=20)).isoformat(),
        },
        {
            "ref": "RB-261205-P1B6VS",
            "name": "Sana Ali",
            "mobile": "9765432100",
            "email": "sana@example.com",
            "notes": "",
            "packageId": "rajasthan",
            "packageTitle": "Rajasthan After the Crowds",
            "date": "2027-01-10",
            "adults": 2,
            "children": 0,
            "status": "PENDING",
            "createdAt": (now - timedelta(hours=27)).isoformat(),
        },
    ]


class _PgRow:
    def __init__(self, data: dict):
        self._data = data
        self._values = list(data.values())

    def __getitem__(self, key):
        if isinstance(key, int):
            return self._values[key]
        return self._data[key]

    def keys(self):
        return list(self._data.keys())


class _PgCursor:
    def __init__(self, raw_cursor, lastrowid=None):
        self._cur = raw_cursor
        self.lastrowid = lastrowid
        self.rowcount = raw_cursor.rowcount

    def fetchone(self):
        row = self._cur.fetchone()
        return _PgRow(row) if row is not None else None

    def fetchall(self):
        rows = self._cur.fetchall()
        return [_PgRow(r) for r in rows]


def _adapt_sqlite_sql(sql: str) -> str:
    s = sql.strip()
    if s.upper().startswith("PRAGMA TABLE_INFO("):
        m = re.match(r"PRAGMA\s+table_info\(\s*(\w+)\s*\)", s, re.IGNORECASE)
        if m:
            tbl = m.group(1).lower()
            return (
                "SELECT ordinal_position AS cid, column_name AS name "
                f"FROM information_schema.columns WHERE table_name = '{tbl}' "
                "ORDER BY ordinal_position"
            )
    s = re.sub(r"\bINTEGER\s+PRIMARY\s+KEY\s+AUTOINCREMENT\b", "SERIAL PRIMARY KEY", s, flags=re.IGNORECASE)
    if re.search(r"\bINSERT\s+OR\s+IGNORE\s+INTO\b", s, flags=re.IGNORECASE):
        s = re.sub(r"\bINSERT\s+OR\s+IGNORE\s+INTO\b", "INSERT INTO", s, flags=re.IGNORECASE)
        if "ON CONFLICT" not in s.upper():
            s = s.rstrip(";") + " ON CONFLICT DO NOTHING"
    s = s.replace("?", "%s")
    return s


class _PgConnection:
    def __init__(self, raw_conn):
        self._conn = raw_conn

    def execute(self, sql: str, params=()):
        adapted = _adapt_sqlite_sql(sql)
        cur = self._conn.cursor()
        is_insert_serial = (
            re.match(r"^\s*INSERT\s+INTO\s+(agents|offers|destinations|contact_messages|newsletter_subscribers)\b", adapted, re.IGNORECASE)
            and "RETURNING" not in adapted.upper()
            and "ON CONFLICT" not in adapted.upper()
        )
        if is_insert_serial:
            adapted = adapted.rstrip(";") + " RETURNING id"
            cur.execute(adapted, params)
            row = cur.fetchone()
            last_id = row["id"] if row else None
            return _PgCursor(cur, lastrowid=last_id)
        cur.execute(adapted, params)
        return _PgCursor(cur)

    def executescript(self, script: str):
        for stmt in script.split(";"):
            cleaned = stmt.strip()
            if cleaned:
                self.execute(cleaned)

    def commit(self):
        self._conn.commit()

    def close(self):
        self._conn.close()


@contextmanager
def get_connection():
    if USING_POSTGRES:
        import psycopg
        from psycopg.rows import dict_row

        raw = psycopg.connect(DATABASE_URL, row_factory=dict_row)
        conn = _PgConnection(raw)
        try:
            yield conn
            conn.commit()
        finally:
            conn.close()
        return

    db_parent = Path(DATABASE_PATH).parent
    if str(db_parent) not in ("", "."):
        db_parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DATABASE_PATH)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def save_uploaded_file(filename: str, content: bytes, content_type: str | None = None) -> None:
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    (UPLOAD_DIR / filename).write_bytes(content)
    ctype = content_type or mimetypes.guess_type(filename)[0] or "application/octet-stream"
    encoded = base64.b64encode(content).decode("ascii")
    created_at = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        if USING_POSTGRES:
            conn.execute(
                """
                INSERT INTO uploaded_files (filename, content_type, data_b64, created_at)
                VALUES (?, ?, ?, ?)
                ON CONFLICT (filename) DO UPDATE
                SET content_type = EXCLUDED.content_type, data_b64 = EXCLUDED.data_b64
                """,
                (filename, ctype, encoded, created_at),
            )
        else:
            conn.execute(
                """
                INSERT OR REPLACE INTO uploaded_files (filename, content_type, data_b64, created_at)
                VALUES (?, ?, ?, ?)
                """,
                (filename, ctype, encoded, created_at),
            )


def get_uploaded_file(filename: str) -> tuple[bytes, str] | None:
    disk_path = UPLOAD_DIR / filename
    if disk_path.is_file():
        ctype = mimetypes.guess_type(filename)[0] or "application/octet-stream"
        return disk_path.read_bytes(), ctype
    with get_connection() as conn:
        row = conn.execute(
            "SELECT content_type, data_b64 FROM uploaded_files WHERE filename = ?",
            (filename,),
        ).fetchone()
    if not row:
        return None
    return base64.b64decode(row["data_b64"]), row["content_type"]


def init_db() -> None:
    """Create tables and seed initial catalog and sample bookings if empty."""
    with get_connection() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS packages (
                id TEXT PRIMARY KEY,
                slug TEXT UNIQUE NOT NULL,
                title TEXT NOT NULL,
                place TEXT NOT NULL,
                region TEXT NOT NULL,
                category TEXT NOT NULL,
                duration TEXT NOT NULL,
                days INTEGER NOT NULL,
                price INTEGER NOT NULL,
                rating TEXT NOT NULL,
                reviews INTEGER NOT NULL,
                group_size TEXT NOT NULL,
                image TEXT NOT NULL,
                gallery_image TEXT,
                accent TEXT NOT NULL,
                featured INTEGER NOT NULL DEFAULT 0,
                tag TEXT,
                dates_json TEXT NOT NULL,
                description TEXT NOT NULL,
                highlights_json TEXT NOT NULL,
                itinerary_json TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS destinations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT UNIQUE NOT NULL,
                count TEXT NOT NULL,
                image TEXT NOT NULL,
                filter TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS bookings (
                ref TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                mobile TEXT NOT NULL,
                email TEXT NOT NULL,
                notes TEXT NOT NULL DEFAULT '',
                package_id TEXT NOT NULL,
                package_title TEXT NOT NULL,
                departure_date TEXT NOT NULL,
                adults INTEGER NOT NULL,
                children INTEGER NOT NULL,
                status TEXT NOT NULL DEFAULT 'PENDING',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS contact_messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL,
                message TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS newsletter_subscribers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                email TEXT UNIQUE NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS transfers (
                ref TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                mobile TEXT NOT NULL,
                email TEXT NOT NULL,
                from_place TEXT NOT NULL,
                to_place TEXT NOT NULL,
                trip_type TEXT NOT NULL DEFAULT 'One Way',
                travel_date TEXT NOT NULL,
                return_date TEXT,
                passengers INTEGER NOT NULL,
                vehicle_type TEXT NOT NULL DEFAULT 'SUV / Innova',
                notes TEXT NOT NULL DEFAULT '',
                status TEXT NOT NULL DEFAULT 'NEW',
                assigned_agent_id INTEGER,
                assigned_agent_name TEXT,
                assigned_vehicle_name TEXT,
                assigned_vehicle_number TEXT,
                pickup_otp TEXT,
                rating INTEGER,
                feedback TEXT,
                rated_at TEXT,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS offers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                badge TEXT NOT NULL,
                code TEXT NOT NULL DEFAULT '',
                description TEXT NOT NULL DEFAULT '',
                target_path TEXT NOT NULL DEFAULT '/packages',
                active INTEGER NOT NULL DEFAULT 1,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS agents (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                salt TEXT NOT NULL,
                active INTEGER NOT NULL DEFAULT 1,
                vehicle_name TEXT,
                vehicle_number TEXT,
                rc_doc_url TEXT,
                dl_doc_url TEXT,
                fitness_doc_url TEXT,
                permit_doc_url TEXT,
                permit_details TEXT,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS uploaded_files (
                filename TEXT PRIMARY KEY,
                content_type TEXT NOT NULL,
                data_b64 TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
            """
        )

        a_cols = {r[1] for r in conn.execute("PRAGMA table_info(agents)").fetchall()}
        for col_name in (
            "vehicle_name",
            "vehicle_number",
            "rc_doc_url",
            "dl_doc_url",
            "fitness_doc_url",
            "permit_doc_url",
            "permit_details",
        ):
            if col_name not in a_cols:
                conn.execute(f"ALTER TABLE agents ADD COLUMN {col_name} TEXT")

        cols = {r[1] for r in conn.execute("PRAGMA table_info(packages)").fetchall()}
        if "gallery_image" not in cols:
            conn.execute("ALTER TABLE packages ADD COLUMN gallery_image TEXT")

        t_cols = {r[1] for r in conn.execute("PRAGMA table_info(transfers)").fetchall()}
        if "trip_type" not in t_cols:
            conn.execute("ALTER TABLE transfers ADD COLUMN trip_type TEXT NOT NULL DEFAULT 'One Way'")
        if "return_date" not in t_cols:
            conn.execute("ALTER TABLE transfers ADD COLUMN return_date TEXT")
        for col_name, col_type in (
            ("assigned_agent_id", "INTEGER"),
            ("assigned_agent_name", "TEXT"),
            ("assigned_vehicle_name", "TEXT"),
            ("assigned_vehicle_number", "TEXT"),
            ("pickup_otp", "TEXT"),
            ("rating", "INTEGER"),
            ("feedback", "TEXT"),
            ("rated_at", "TEXT"),
        ):
            if col_name not in t_cols:
                conn.execute(f"ALTER TABLE transfers ADD COLUMN {col_name} {col_type}")

        pkg_count = conn.execute("SELECT COUNT(*) FROM packages").fetchone()[0]
        if pkg_count == 0:
            for pkg in SEED_PACKAGES:
                conn.execute(
                    """
                    INSERT INTO packages (
                        id, slug, title, place, region, category, duration, days, price,
                        rating, reviews, group_size, image, accent, featured, tag,
                        dates_json, description, highlights_json, itinerary_json
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        pkg["id"],
                        pkg["slug"],
                        pkg["title"],
                        pkg["place"],
                        pkg["region"],
                        pkg["category"],
                        pkg["duration"],
                        pkg["days"],
                        pkg["price"],
                        pkg["rating"],
                        pkg["reviews"],
                        pkg["group"],
                        pkg["image"],
                        pkg["accent"],
                        1 if pkg["featured"] else 0,
                        pkg["tag"],
                        json.dumps(pkg["dates"]),
                        pkg["description"],
                        json.dumps(pkg["highlights"]),
                        json.dumps(pkg["itinerary"]),
                    ),
                )

        dest_count = conn.execute("SELECT COUNT(*) FROM destinations").fetchone()[0]
        if dest_count == 0:
            for dest in SEED_DESTINATIONS:
                conn.execute(
                    "INSERT INTO destinations (name, count, image, filter) VALUES (?, ?, ?, ?)",
                    (dest["name"], dest["count"], dest["image"], dest["filter"]),
                )

        booking_count = conn.execute("SELECT COUNT(*) FROM bookings").fetchone()[0]
        if booking_count == 0:
            for b in _seed_bookings():
                conn.execute(
                    """
                    INSERT INTO bookings (
                        ref, name, mobile, email, notes, package_id, package_title,
                        departure_date, adults, children, status, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        b["ref"],
                        b["name"],
                        b["mobile"],
                        b["email"],
                        b["notes"],
                        b["packageId"],
                        b["packageTitle"],
                        b["date"],
                        b["adults"],
                        b["children"],
                        b["status"],
                        b["createdAt"],
                    ),
                )

        transfer_count = conn.execute("SELECT COUNT(*) FROM transfers").fetchone()[0]
        if transfer_count == 0:
            now = datetime.now(timezone.utc)
            sample_transfers = [
                (
                    "TR-261218-D8K2LM",
                    "Vikram Nair",
                    "9820112233",
                    "vikram@example.com",
                    "Delhi Airport (DEL)",
                    "Manali, Himachal Pradesh",
                    "2027-01-22",
                    4,
                    "SUV / Innova",
                    "Morning pickup around 8:00 AM",
                    "NEW",
                    (now - timedelta(minutes=20)).isoformat(),
                ),
                (
                    "TR-261217-P4R9QW",
                    "Priya Verma",
                    "9845098765",
                    "priya@example.com",
                    "Kochi Airport (COK)",
                    "Munnar, Kerala",
                    "2027-02-05",
                    2,
                    "Sedan",
                    "Need child seat if available",
                    "CONTACTED",
                    (now - timedelta(hours=5)).isoformat(),
                ),
            ]
            for t in sample_transfers:
                conn.execute(
                    """
                    INSERT INTO transfers (
                        ref, name, mobile, email, from_place, to_place,
                        travel_date, passengers, vehicle_type, notes, status, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    t,
                )

        offer_count = conn.execute("SELECT COUNT(*) FROM offers").fetchone()[0]
        if offer_count == 0:
            now_iso = datetime.now(timezone.utc).isoformat()
            sample_offers = [
                (
                    "Early Bird Tour Offer",
                    "FLAT ₹1,500 OFF",
                    "SDR1500",
                    "Valid on all small-group tour departures booked this month.",
                    "/packages",
                    1,
                    now_iso,
                ),
                (
                    "Round-Trip Outstation Cab",
                    "10% OFF",
                    "CAB10",
                    "Save 10% on two-way intercity and airport cab bookings.",
                    "/transfer",
                    1,
                    now_iso,
                ),
            ]
            for o in sample_offers:
                conn.execute(
                    """
                    INSERT INTO offers (title, badge, code, description, target_path, active, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    """,
                    o,
                )
