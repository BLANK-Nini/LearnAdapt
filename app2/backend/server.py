from fastapi import FastAPI, APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
import joblib
import numpy as np

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24

# Security
security = HTTPBearer()

# Load ML model
try:
    model = joblib.load(ROOT_DIR / 'learning_style_model.pkl')
    engagement_encoder = joblib.load(ROOT_DIR / 'engagement_encoder.pkl')
    MODEL_LOADED = True
except:
    MODEL_LOADED = False
    print("Model not found. Please train the model first.")

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# ============ Models ============

class UserRegister(BaseModel):
    name: str
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PredictionInput(BaseModel):
    quiz_scores: float
    assignments: float
    login_frequency: int
    avg_time_spent: float
    participation: int
    engagement_level: str  # Low, Medium, High

class PredictionResult(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    predicted_style: str
    confidence: float
    input_data: dict
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class QuizAnswer(BaseModel):
    question_id: int
    answer: str

class QuizSubmission(BaseModel):
    quiz_id: str
    question_id: int
    answer: str

class QuizResult(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    predicted_style: str
    quiz_score: float
    total_questions: int
    answers: List[dict]
    final_learning_style: str
    recommendations: List[str]
    timestamp: datetime

# ============ Auth Helper Functions ============

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, email: str) -> str:
    payload = {
        'user_id': user_id,
        'email': email,
        'exp': datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    payload = decode_token(credentials.credentials)
    user = await db.users.find_one({"id": payload['user_id']}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user

# ============ DWDM Quiz Questions Bank ============

DWDM_QUESTIONS = {
    "easy": [
        {"id": 1, "question": "What does DWDM stand for?", "options": ["Data Warehouse Data Mining", "Data Warehousing and Data Mining", "Data Web Database Management", "Digital Warehouse Design Model"], "correct": "Data Warehousing and Data Mining"},
        {"id": 2, "question": "Which of the following is a data mining technique?", "options": ["Classification", "Compilation", "Compression", "Collection"], "correct": "Classification"},
        {"id": 3, "question": "What is the primary purpose of a data warehouse?", "options": ["Transaction processing", "Decision support", "Data entry", "File storage"], "correct": "Decision support"},
        {"id": 4, "question": "Which type of data mining discovers interesting patterns?", "options": ["Descriptive", "Prescriptive", "Normative", "Subjective"], "correct": "Descriptive"},
    ],
    "medium": [
        {"id": 5, "question": "Which algorithm is commonly used for association rule mining?", "options": ["K-means", "Apriori", "Linear Regression", "Decision Tree"], "correct": "Apriori"},
        {"id": 6, "question": "What is a star schema in data warehousing?", "options": ["A type of query", "A data model with fact and dimension tables", "A mining algorithm", "A backup strategy"], "correct": "A data model with fact and dimension tables"},
        {"id": 7, "question": "Which process removes inconsistencies in data?", "options": ["Data integration", "Data cleaning", "Data transformation", "Data reduction"], "correct": "Data cleaning"},
        {"id": 8, "question": "What is OLAP used for?", "options": ["Online transaction processing", "Multidimensional analysis", "Database backup", "Network monitoring"], "correct": "Multidimensional analysis"},
    ],
    "hard": [
        {"id": 9, "question": "Which technique identifies groups of similar objects in data?", "options": ["Clustering", "Regression", "Summarization", "Indexing"], "correct": "Clustering"},
        {"id": 10, "question": "What is the curse of dimensionality in data mining?", "options": ["Too much storage space", "Performance degradation with high dimensions", "Network latency", "Data duplication"], "correct": "Performance degradation with high dimensions"},
        {"id": 11, "question": "Which measure evaluates the quality of association rules?", "options": ["Accuracy", "Confidence and Support", "Precision", "Recall"], "correct": "Confidence and Support"},
        {"id": 12, "question": "What is the role of ETL in data warehousing?", "options": ["Extract, Transform, Load data", "Encrypt, Transfer, Lock data", "Evaluate, Test, Launch data", "Export, Track, List data"], "correct": "Extract, Transform, Load data"},
    ]
}

def get_recommendations(learning_style: str) -> List[str]:
    recommendations = {
        "Visual": [
            "Use flowcharts and diagrams to understand DWDM architecture",
            "Watch video tutorials on data mining algorithms",
            "Create mind maps for different data warehousing concepts",
            "Use color-coding for different types of schemas (star, snowflake)"
        ],
        "Auditory": [
            "Listen to podcasts on data warehousing and data mining",
            "Participate in group discussions about DWDM concepts",
            "Explain algorithms out loud to reinforce understanding",
            "Record and replay lectures on complex topics"
        ],
        "Read/Write": [
            "Take detailed notes on DWDM processes and methodologies",
            "Write summaries of each data mining technique",
            "Create study guides and flashcards",
            "Read research papers on advanced data mining algorithms"
        ],
        "Kinesthetic": [
            "Practice building data warehouse models hands-on",
            "Implement data mining algorithms with real datasets",
            "Engage in lab exercises and practical projects",
            "Use interactive simulations for understanding OLAP operations"
        ]
    }
    return recommendations.get(learning_style, [])

# ============ API Routes ============

@api_router.get("/")
async def root():
    return {"message": "Learning Style Prediction API", "model_loaded": MODEL_LOADED}

@api_router.post("/auth/register")
async def register(user_data: UserRegister):
    # Check if user exists
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    user = User(name=user_data.name, email=user_data.email)
    user_doc = user.model_dump()
    user_doc['password'] = hash_password(user_data.password)
    user_doc['created_at'] = user_doc['created_at'].isoformat()
    
    await db.users.insert_one(user_doc)
    
    token = create_token(user.id, user.email)
    return {"token": token, "user": {"id": user.id, "name": user.name, "email": user.email}}

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email})
    if not user or not verify_password(credentials.password, user['password']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user['id'], user['email'])
    return {"token": token, "user": {"id": user['id'], "name": user['name'], "email": user['email']}}

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return {"id": current_user['id'], "name": current_user['name'], "email": current_user['email']}

@api_router.post("/predict-learning-style")
async def predict_learning_style(data: PredictionInput, current_user: dict = Depends(get_current_user)):
    if not MODEL_LOADED:
        raise HTTPException(status_code=503, detail="Model not loaded")
    
    # Encode engagement level
    engagement_encoded = engagement_encoder.transform([data.engagement_level])[0]
    
    # Prepare features
    features = np.array([[
        data.quiz_scores,
        data.assignments,
        data.login_frequency,
        data.avg_time_spent,
        data.participation,
        engagement_encoded
    ]])
    
    # Predict
    prediction = model.predict(features)[0]
    probabilities = model.predict_proba(features)[0]
    confidence = float(max(probabilities))
    
    # Save prediction
    result = PredictionResult(
        user_id=current_user['id'],
        predicted_style=prediction,
        confidence=confidence,
        input_data=data.model_dump()
    )
    
    result_doc = result.model_dump()
    result_doc['timestamp'] = result_doc['timestamp'].isoformat()
    await db.predictions.insert_one(result_doc)
    
    return {"predicted_style": prediction, "confidence": confidence, "prediction_id": result.id}

@api_router.post("/quiz/start")
async def start_quiz(prediction_id: str, current_user: dict = Depends(get_current_user)):
    # Get prediction
    prediction = await db.predictions.find_one({"id": prediction_id, "user_id": current_user['id']}, {"_id": 0})
    if not prediction:
        raise HTTPException(status_code=404, detail="Prediction not found")
    
    # Create quiz session
    quiz_id = str(uuid.uuid4())
    quiz_session = {
        "id": quiz_id,
        "user_id": current_user['id'],
        "prediction_id": prediction_id,
        "predicted_style": prediction['predicted_style'],
        "current_question": 0,
        "score": 0,
        "answers": [],
        "difficulty": "easy",
        "started_at": datetime.now(timezone.utc).isoformat(),
        "completed": False
    }
    
    await db.quiz_sessions.insert_one(quiz_session)
    
    # Return first question
    first_question = DWDM_QUESTIONS["easy"][0]
    return {
        "quiz_id": quiz_id,
        "question": {"id": first_question["id"], "question": first_question["question"], "options": first_question["options"]},
        "question_number": 1,
        "total_questions": 10
    }

@api_router.post("/quiz/submit-answer")
async def submit_answer(submission: QuizSubmission, current_user: dict = Depends(get_current_user)):
    # Get quiz session
    quiz = await db.quiz_sessions.find_one({"id": submission.quiz_id, "user_id": current_user['id']})
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz session not found")
    
    if quiz['completed']:
        raise HTTPException(status_code=400, detail="Quiz already completed")
    
    # Find the question
    all_questions = DWDM_QUESTIONS["easy"] + DWDM_QUESTIONS["medium"] + DWDM_QUESTIONS["hard"]
    question = next((q for q in all_questions if q["id"] == submission.question_id), None)
    
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
    
    # Check answer
    is_correct = submission.answer == question["correct"]
    
    # Update quiz session
    new_score = quiz['score'] + (1 if is_correct else 0)
    answers = quiz['answers']
    answers.append({
        "question_id": submission.question_id,
        "answer": submission.answer,
        "correct": is_correct
    })
    
    current_q_num = len(answers)
    
    await db.quiz_sessions.update_one(
        {"id": submission.quiz_id},
        {"$set": {"score": new_score, "answers": answers, "current_question": current_q_num}}
    )
    
    # Check if quiz is complete
    if current_q_num >= 10:
        # Complete quiz
        await db.quiz_sessions.update_one(
            {"id": submission.quiz_id},
            {"$set": {"completed": True, "completed_at": datetime.now(timezone.utc).isoformat()}}
        )
        
        # Calculate final score percentage
        score_percentage = (new_score / 10) * 100
        
        # Save to history
        history = {
            "id": str(uuid.uuid4()),
            "user_id": current_user['id'],
            "quiz_id": submission.quiz_id,
            "predicted_style": quiz['predicted_style'],
            "quiz_score": score_percentage,
            "total_questions": 10,
            "correct_answers": new_score,
            "final_learning_style": quiz['predicted_style'],
            "recommendations": get_recommendations(quiz['predicted_style']),
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
        
        await db.quiz_history.insert_one(history)
        
        return {
            "completed": True,
            "score": new_score,
            "total_questions": 10,
            "percentage": score_percentage,
            "is_correct": is_correct
        }
    
    # Determine next question difficulty based on performance
    current_percentage = (new_score / current_q_num) * 100
    if current_percentage >= 70:
        difficulty = "hard"
    elif current_percentage >= 40:
        difficulty = "medium"
    else:
        difficulty = "easy"
    
    # Get next question from appropriate difficulty
    available_questions = [q for q in DWDM_QUESTIONS[difficulty] if q["id"] not in [a["question_id"] for a in answers]]
    
    # Fallback to other difficulties if no questions available
    if not available_questions:
        for diff in ["medium", "easy", "hard"]:
            available_questions = [q for q in DWDM_QUESTIONS[diff] if q["id"] not in [a["question_id"] for a in answers]]
            if available_questions:
                break
    
    next_question = available_questions[0] if available_questions else None
    
    if not next_question:
        # Complete quiz if no more questions
        await db.quiz_sessions.update_one(
            {"id": submission.quiz_id},
            {"$set": {"completed": True, "completed_at": datetime.now(timezone.utc).isoformat()}}
        )
        return {
            "completed": True,
            "score": new_score,
            "total_questions": current_q_num,
            "percentage": (new_score / current_q_num) * 100,
            "is_correct": is_correct
        }
    
    return {
        "completed": False,
        "is_correct": is_correct,
        "next_question": {
            "id": next_question["id"],
            "question": next_question["question"],
            "options": next_question["options"]
        },
        "question_number": current_q_num + 1,
        "total_questions": 10,
        "current_score": new_score
    }

@api_router.get("/quiz/result/{quiz_id}")
async def get_quiz_result(quiz_id: str, current_user: dict = Depends(get_current_user)):
    history = await db.quiz_history.find_one({"quiz_id": quiz_id, "user_id": current_user['id']}, {"_id": 0})
    if not history:
        raise HTTPException(status_code=404, detail="Quiz result not found")
    
    return history

@api_router.get("/quiz/history")
async def get_quiz_history(current_user: dict = Depends(get_current_user)):
    history = await db.quiz_history.find({"user_id": current_user['id']}, {"_id": 0}).sort("timestamp", -1).to_list(100)
    return history

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("startup")
async def startup_event():
    # Train model if not exists
    model_path = ROOT_DIR / 'learning_style_model.pkl'
    if not model_path.exists():
        logger.info("Training model...")
        import subprocess
        subprocess.run(["python", "train_model.py"], cwd=ROOT_DIR)
        logger.info("Model trained successfully")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()