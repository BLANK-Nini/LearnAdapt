import requests
import sys
import json
from datetime import datetime

class LearningStyleAPITester:
    def __init__(self, base_url="http://localhost:8001"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.prediction_id = None
        self.quiz_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=30)

            print(f"   Status: {response.status_code}")
            
            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    print(f"   Response: {json.dumps(response_data, indent=2)[:200]}...")
                    return True, response_data
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error: {error_data}")
                except:
                    print(f"   Error: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test root API endpoint"""
        return self.run_test("Root Endpoint", "GET", "", 200)

    def test_register(self):
        """Test user registration"""
        timestamp = datetime.now().strftime('%H%M%S')
        user_data = {
            "name": f"Test User {timestamp}",
            "email": f"test{timestamp}@example.com",
            "password": "TestPass123!"
        }
        
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data=user_data
        )
        
        if success and 'token' in response:
            self.token = response['token']
            self.user_id = response['user']['id']
            print(f"   Registered user: {response['user']['name']}")
            return True
        return False

    def test_login(self):
        """Test user login with existing credentials"""
        # First register a user
        timestamp = datetime.now().strftime('%H%M%S')
        register_data = {
            "name": f"Login Test User {timestamp}",
            "email": f"logintest{timestamp}@example.com",
            "password": "TestPass123!"
        }
        
        # Register first
        self.run_test("Register for Login Test", "POST", "auth/register", 200, data=register_data)
        
        # Now test login
        login_data = {
            "email": register_data["email"],
            "password": register_data["password"]
        }
        
        success, response = self.run_test(
            "User Login",
            "POST",
            "auth/login",
            200,
            data=login_data
        )
        
        if success and 'token' in response:
            self.token = response['token']
            self.user_id = response['user']['id']
            return True
        return False

    def test_get_me(self):
        """Test get current user endpoint"""
        if not self.token:
            print("❌ No token available for /auth/me test")
            return False
            
        success, response = self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200
        )
        return success

    def test_predict_learning_style(self):
        """Test learning style prediction"""
        if not self.token:
            print("❌ No token available for prediction test")
            return False
            
        prediction_data = {
            "quiz_scores": 85.5,
            "assignments": 90.0,
            "login_frequency": 5,
            "avg_time_spent": 50.5,
            "participation": 10,
            "engagement_level": "High"
        }
        
        success, response = self.run_test(
            "Learning Style Prediction",
            "POST",
            "predict-learning-style",
            200,
            data=prediction_data
        )
        
        if success and 'prediction_id' in response:
            self.prediction_id = response['prediction_id']
            print(f"   Predicted style: {response.get('predicted_style')}")
            print(f"   Confidence: {response.get('confidence')}")
            return True
        return False

    def test_start_quiz(self):
        """Test starting a quiz"""
        if not self.token or not self.prediction_id:
            print("❌ No token or prediction_id available for quiz start test")
            return False
            
        success, response = self.run_test(
            "Start Quiz",
            "POST",
            f"quiz/start?prediction_id={self.prediction_id}",
            200
        )
        
        if success and 'quiz_id' in response:
            self.quiz_id = response['quiz_id']
            print(f"   Quiz ID: {self.quiz_id}")
            print(f"   First question: {response.get('question', {}).get('question', 'N/A')}")
            return True
        return False

    def test_submit_answer(self):
        """Test submitting quiz answers"""
        if not self.token or not self.quiz_id:
            print("❌ No token or quiz_id available for answer submission test")
            return False
            
        # Submit a few answers to test the flow
        answers_submitted = 0
        max_answers = 3  # Test first 3 questions
        
        for i in range(max_answers):
            # Get current quiz state by submitting an answer
            answer_data = {
                "quiz_id": self.quiz_id,
                "question_id": 1 + i,  # Assuming sequential question IDs
                "answer": "Data Warehousing and Data Mining"  # First option from easy questions
            }
            
            success, response = self.run_test(
                f"Submit Answer {i+1}",
                "POST",
                "quiz/submit-answer",
                200,
                data=answer_data
            )
            
            if success:
                answers_submitted += 1
                if response.get('completed'):
                    print(f"   Quiz completed after {i+1} answers")
                    break
                elif 'next_question' in response:
                    print(f"   Next question: {response['next_question'].get('question', 'N/A')}")
            else:
                break
                
        return answers_submitted > 0

    def test_quiz_result(self):
        """Test getting quiz results"""
        if not self.token or not self.quiz_id:
            print("❌ No token or quiz_id available for result test")
            return False
            
        success, response = self.run_test(
            "Get Quiz Result",
            "GET",
            f"quiz/result/{self.quiz_id}",
            200
        )
        
        if success:
            print(f"   Final learning style: {response.get('final_learning_style')}")
            print(f"   Quiz score: {response.get('quiz_score')}%")
            return True
        return False

    def test_quiz_history(self):
        """Test getting quiz history"""
        if not self.token:
            print("❌ No token available for history test")
            return False
            
        success, response = self.run_test(
            "Get Quiz History",
            "GET",
            "quiz/history",
            200
        )
        
        if success:
            history_count = len(response) if isinstance(response, list) else 0
            print(f"   History entries: {history_count}")
            return True
        return False

def main():
    print("🚀 Starting Learning Style API Tests")
    print("=" * 50)
    
    tester = LearningStyleAPITester()
    
    # Test sequence
    tests = [
        ("Root Endpoint", tester.test_root_endpoint),
        ("User Registration", tester.test_register),
        ("User Login", tester.test_login),
        ("Get Current User", tester.test_get_me),
        ("Learning Style Prediction", tester.test_predict_learning_style),
        ("Start Quiz", tester.test_start_quiz),
        ("Submit Answers", tester.test_submit_answer),
        ("Get Quiz Result", tester.test_quiz_result),
        ("Get Quiz History", tester.test_quiz_history),
    ]
    
    failed_tests = []
    
    for test_name, test_func in tests:
        print(f"\n{'='*20} {test_name} {'='*20}")
        try:
            if not test_func():
                failed_tests.append(test_name)
        except Exception as e:
            print(f"❌ {test_name} failed with exception: {str(e)}")
            failed_tests.append(test_name)
    
    # Print final results
    print(f"\n{'='*50}")
    print(f"📊 FINAL RESULTS")
    print(f"{'='*50}")
    print(f"Tests passed: {tester.tests_passed}/{tester.tests_run}")
    print(f"Success rate: {(tester.tests_passed/tester.tests_run)*100:.1f}%" if tester.tests_run > 0 else "No tests run")
    
    if failed_tests:
        print(f"\n❌ Failed tests:")
        for test in failed_tests:
            print(f"   - {test}")
    else:
        print(f"\n✅ All tests passed!")
    
    return 0 if len(failed_tests) == 0 else 1

if __name__ == "__main__":
    sys.exit(main())