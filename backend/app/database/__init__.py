from app.database.connection import Base, engine, get_db

# Import all models
from app.models import *

def init_db():
    Base.metadata.create_all(bind=engine)

if __name__ == "__main__":
    init_db()
    print("Database initialized successfully!")