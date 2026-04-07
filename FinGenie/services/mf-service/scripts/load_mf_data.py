import pandas as pd
import sys
import os
from sqlalchemy import create_engine, Column, String, Float, DateTime
from sqlalchemy.orm import sessionmaker, declarative_base
from sqlalchemy.sql import func
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(bind=engine)
Base = declarative_base()

class MFScheme(Base):
    __tablename__ = "mf_schemes"
    scheme_code = Column(String, primary_key=True)
    scheme_name = Column(String, nullable=False)
    fund_house = Column(String, nullable=True)
    nav = Column(Float, nullable=True)
    aum_cr = Column(Float, nullable=True)
    cagr_3y = Column(Float, nullable=True)
    cagr_5y = Column(Float, nullable=True)
    estimated_ter = Column(Float, nullable=True)
    asset_class = Column(String, nullable=True)
    risk_grade = Column(Float, nullable=True)
    min_sip = Column(Float, nullable=True)

DATA_PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data", "mf_full_dataset_final.csv")  

load_dotenv()

# Add parent to path so we can import models
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))



DATABASE_URL = os.getenv("DATABASE_URL")
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(bind=engine)

DATA_PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data", "mf_full_dataset_final.csv")

def load_mf_data():
    print("Reading CSV...")
    df = pd.read_csv(DATA_PATH)
    print(f"Loaded {len(df)} schemes from CSV")

    db = SessionLocal()

    try:
        # Clear existing data
        db.query(MFScheme).delete()
        db.commit()
        print("Cleared existing mf_schemes data")

        count = 0
        for _, row in df.iterrows():
            scheme = MFScheme(
                scheme_code=str(row.get("scheme_code", "")),
                scheme_name=str(row.get("scheme_name", "")),
                fund_house=str(row.get("fund_house", "")) if pd.notna(row.get("fund_house")) else None,
                nav=float(row.get("nav", 0)) if pd.notna(row.get("nav")) else None,
                aum_cr=float(row.get("aum_cr", 0)) if pd.notna(row.get("aum_cr")) else None,
                cagr_3y=float(row.get("cagr_3y", 0)) if pd.notna(row.get("cagr_3y")) else None,
                cagr_5y=float(row.get("cagr_5y", 0)) if pd.notna(row.get("cagr_5y")) else None,
                estimated_ter=float(row.get("estimated_ter", 0)) if pd.notna(row.get("estimated_ter")) else None,
                asset_class=str(row.get("asset_class", "")) if pd.notna(row.get("asset_class")) else None,
                risk_grade=float(row.get("risk_grade", 0)) if pd.notna(row.get("risk_grade")) else None,
                min_sip=float(row.get("min_sip", 500)) if pd.notna(row.get("min_sip")) else None,
            )
            db.add(scheme)
            count += 1

            if count % 500 == 0:
                db.commit()
                print(f"Inserted {count} schemes...")

        db.commit()
        print(f"✅ Successfully loaded {count} schemes into PostgreSQL")

    except Exception as e:
        db.rollback()
        print(f"❌ Error: {e}")
        raise
    finally:
        db.close()

if __name__ == "__main__":
    load_mf_data()