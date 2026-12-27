"""Read a PartnerCheck JSON file locally. Requires Python 3 and SQLite JSON functions."""
import sqlite3
import sys
from pathlib import Path

db = sqlite3.connect(':memory:')
db.execute('CREATE TABLE export(doc TEXT)')
db.execute('INSERT INTO export VALUES (?)', (Path(sys.argv[1]).read_text(encoding='utf8'),))
if db.execute("SELECT json_extract(doc,'$.simulation'), json_type(doc,'$.active'), json_type(doc,'$.events') FROM export").fetchone() != (1, 'array', 'array'):
    sys.exit('Expected a PartnerCheck export.')
db.executescript(Path(__file__).with_name('audit.sql').read_text(encoding='utf8'))
for view in ('partners','events','exceptions'):
    print(view, db.execute('SELECT COUNT(*) FROM ' + view).fetchone()[0])
issues = db.execute('SELECT * FROM exceptions').fetchall()
for item in issues:
    print(*item)
sys.exit(int(bool(issues)))
