import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import LabelEncoder
import joblib
import os

def train_learning_style_model():
    # Load dataset
    df = pd.read_csv('student_data.csv')
    
    # Prepare features
    feature_columns = ['Quiz_Scores', 'Assignments', 'Login_Frequency', 
                      'Avg_Time_Spent', 'Participation']
    
    # Encode Engagement_Level
    le_engagement = LabelEncoder()
    df['Engagement_Encoded'] = le_engagement.fit_transform(df['Engagement_Level'])
    feature_columns.append('Engagement_Encoded')
    
    X = df[feature_columns]
    y = df['Learning_Style']
    
    # Split data
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    # Train Random Forest model
    model = RandomForestClassifier(n_estimators=100, random_state=42, max_depth=10)
    model.fit(X_train, y_train)
    
    # Calculate accuracy
    accuracy = model.score(X_test, y_test)
    print(f"Model Accuracy: {accuracy * 100:.2f}%")
    
    # Save model and encoder
    joblib.dump(model, 'learning_style_model.pkl')
    joblib.dump(le_engagement, 'engagement_encoder.pkl')
    
    print("Model and encoder saved successfully!")
    return accuracy

if __name__ == "__main__":
    train_learning_style_model()