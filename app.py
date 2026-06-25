from flask import Flask, request, jsonify, render_template, make_response
import requests
import sqlite3
import json
import os
from datetime import datetime, timedelta

app = Flask(__name__)

DB_FILE = "search_history.db"
TIINGO_API_KEY = os.environ.get("TIINGO_API_KEY")


def get_db_connection():
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with get_db_connection() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS SearchHistory (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                ticker TEXT NOT NULL,
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        """)

        conn.execute("""
            CREATE TABLE IF NOT EXISTS CachedStockData (
                ticker TEXT PRIMARY KEY,
                company_json TEXT,
                stock_json TEXT,
                last_updated DATETIME
            )
        """)

        conn.commit()


def save_search(ticker):
    with get_db_connection() as conn:
        conn.execute(
            "INSERT INTO SearchHistory (ticker) VALUES (?)",
            (ticker.upper(),)
        )
        conn.commit()


def get_cached_data(ticker):
    with get_db_connection() as conn:
        row = conn.execute(
            "SELECT * FROM CachedStockData WHERE ticker = ?",
            (ticker.upper(),)
        ).fetchone()

    if not row:
        return None

    last_updated = datetime.fromisoformat(row["last_updated"])

    if datetime.utcnow() - last_updated < timedelta(minutes=15):
        return {
            "company": json.loads(row["company_json"]),
            "stock": json.loads(row["stock_json"])
        }

    return None


def save_cache(ticker, company_data, stock_data):
    with get_db_connection() as conn:
        conn.execute("""
            INSERT OR REPLACE INTO CachedStockData
            (ticker, company_json, stock_json, last_updated)
            VALUES (?, ?, ?, ?)
        """, (
            ticker.upper(),
            json.dumps(company_data),
            json.dumps(stock_data),
            datetime.utcnow().isoformat()
        ))
        conn.commit()


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/stock/<ticker>", methods=["GET"])
def get_stock_data(ticker):
    if not TIINGO_API_KEY:
        return jsonify({"error": "Tiingo API key is missing on server."}), 500

    ticker = ticker.upper().strip()

    if not ticker:
        return jsonify({"error": "Ticker is required."}), 400

    cached = get_cached_data(ticker)
    if cached:
        save_search(ticker)
        response = make_response(jsonify(cached))
        response.headers["X-Cache"] = "HIT"
        return response

    try:
        company_url = f"https://api.tiingo.com/tiingo/daily/{ticker}?token={TIINGO_API_KEY}"
        stock_url = f"https://api.tiingo.com/iex/{ticker}?token={TIINGO_API_KEY}"

        company_response = requests.get(company_url, timeout=10)
        stock_response = requests.get(stock_url, timeout=10)

        if company_response.status_code != 200 or stock_response.status_code != 200:
            return jsonify({
                "error": "No record has been found, please enter a valid symbol."
            }), 404

        company_data = company_response.json()
        stock_data = stock_response.json()

        if not company_data or not stock_data:
            return jsonify({
                "error": "No record has been found, please enter a valid symbol."
            }), 404

        if isinstance(stock_data, list):
            if len(stock_data) == 0:
                return jsonify({
                    "error": "No record has been found, please enter a valid symbol."
                }), 404
            stock_data = stock_data[0]

        save_cache(ticker, company_data, stock_data)
        save_search(ticker)

        response = make_response(jsonify({
            "company": company_data,
            "stock": stock_data
        }))
        response.headers["X-Cache"] = "MISS"
        return response

    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/history", methods=["GET"])
def history():
    try:
        with get_db_connection() as conn:
            rows = conn.execute("""
                SELECT ticker, timestamp
                FROM SearchHistory
                ORDER BY id DESC
                LIMIT 10
            """).fetchall()

        history_data = []
        for row in rows:
            history_data.append({
                "ticker": row["ticker"],
                "timestamp": row["timestamp"]
            })

        return jsonify(history_data), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500


init_db()

if __name__ == "__main__":
    app.run(debug=True)
