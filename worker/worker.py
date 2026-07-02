"""
AI Task Processing Platform - Python Worker
Listens on Redis queue, processes tasks, writes results back to MongoDB.
"""
import os
import time
import signal
import sys
from datetime import datetime, timezone

import redis
from pymongo import MongoClient
from dotenv import load_dotenv

load_dotenv()

REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379")
MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017/ai_task_platform")
TASK_QUEUE_KEY = os.getenv("TASK_QUEUE_KEY", "ai_task_queue")
BLOCK_TIMEOUT_SECONDS = int(os.getenv("BLOCK_TIMEOUT_SECONDS", "5"))

running = True

def handle_shutdown(signum, frame):
    global running
    print("[worker] Shutdown signal received, exiting after current task...")
    running = False

signal.signal(signal.SIGTERM, handle_shutdown)
signal.signal(signal.SIGINT, handle_shutdown)

def connect_redis():
    while True:
        try:
            client = redis.from_url(REDIS_URL, decode_responses=True)
            client.ping()
            print("[worker] Connected to Redis")
            return client
        except redis.exceptions.ConnectionError as e:
            print(f"[worker] Redis connection failed: {e}. Retrying in 3s...")
            time.sleep(3)

def connect_mongo():
    while True:
        try:
            client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=5000)
            client.admin.command("ping")
            print("[worker] Connected to MongoDB")
            return client
        except Exception as e:
            print(f"[worker] MongoDB connection failed: {e}. Retrying in 3s...")
            time.sleep(3)

def process_operation(operation, text):
    if operation == "UPPERCASE":
        return text.upper()
    if operation == "LOWERCASE":
        return text.lower()
    if operation == "REVERSE":
        return text[::-1]
    if operation == "WORD_COUNT":
        return {"word_count": len(text.split())}
    raise ValueError(f"Unsupported operation: {operation}")

def add_log(tasks_collection, task_id, message):
    tasks_collection.update_one(
        {"_id": task_id},
        {"$push": {"logs": {"message": message, "timestamp": datetime.now(timezone.utc)}}},
    )

def handle_task(tasks_collection, task_id_str):
    from bson import ObjectId
    try:
        task_id = ObjectId(task_id_str)
    except Exception:
        print(f"[worker] Invalid task id received: {task_id_str}")
        return

    task = tasks_collection.find_one({"_id": task_id})
    if not task:
        print(f"[worker] Task {task_id_str} not found in DB")
        return

    print(f"[worker] Picked up task {task_id_str} (operation={task['operation']})")
    tasks_collection.update_one(
        {"_id": task_id},
        {"$set": {"status": "RUNNING", "startedAt": datetime.now(timezone.utc)}},
    )
    add_log(tasks_collection, task_id, "Worker started processing task")

    try:
        result = process_operation(task["operation"], task["inputText"])
        tasks_collection.update_one(
            {"_id": task_id},
            {"$set": {"status": "SUCCESS", "result": result, "finishedAt": datetime.now(timezone.utc)}},
        )
        add_log(tasks_collection, task_id, "Task completed successfully")
        print(f"[worker] Task {task_id_str} SUCCESS")
    except Exception as e:
        tasks_collection.update_one(
            {"_id": task_id},
            {"$set": {"status": "FAILED", "finishedAt": datetime.now(timezone.utc)}},
        )
        add_log(tasks_collection, task_id, f"Task failed: {str(e)}")
        print(f"[worker] Task {task_id_str} FAILED: {e}")

def main():
    print("[worker] Starting AI Task Worker...")
    r = connect_redis()
    mongo_client = connect_mongo()
    db = mongo_client.get_database()
    tasks_collection = db["tasks"]
    print(f"[worker] Listening on queue '{TASK_QUEUE_KEY}'...")

    while running:
        try:
            item = r.brpop(TASK_QUEUE_KEY, timeout=BLOCK_TIMEOUT_SECONDS)
            if item is None:
                continue
            _, task_id_str = item
            handle_task(tasks_collection, task_id_str)
        except redis.exceptions.ConnectionError:
            print("[worker] Lost Redis connection, reconnecting...")
            r = connect_redis()
        except Exception as e:
            print(f"[worker] Unexpected error in main loop: {e}")
            time.sleep(2)

    print("[worker] Stopped.")
    sys.exit(0)

if __name__ == "__main__":
    main()
