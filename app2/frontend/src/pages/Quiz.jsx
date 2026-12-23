import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { API } from "@/App";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { Brain, CheckCircle, XCircle, Loader2 } from "lucide-react";

export default function Quiz() {
  const { predictionId } = useParams();
  const navigate = useNavigate();
  const [quizData, setQuizData] = useState(null);
  const [selectedAnswer, setSelectedAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);

  useEffect(() => {
    startQuiz();
  }, []);

  const startQuiz = async () => {
    try {
      const response = await axios.post(`${API}/quiz/start?prediction_id=${predictionId}`);
      setQuizData(response.data);
    } catch (error) {
      toast.error("Failed to start quiz");
      navigate("/dashboard");
    }
  };

  const handleSubmitAnswer = async () => {
    if (!selectedAnswer) {
      toast.error("Please select an answer");
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post(`${API}/quiz/submit-answer`, {
        quiz_id: quizData.quiz_id,
        question_id: quizData.question.id,
        answer: selectedAnswer
      });

      setIsCorrect(response.data.is_correct);
      setShowFeedback(true);

      setTimeout(() => {
        if (response.data.completed) {
          toast.success("Quiz completed!");
          navigate(`/result/${quizData.quiz_id}`);
        } else {
          setQuizData({
            ...quizData,
            question: response.data.next_question,
            question_number: response.data.question_number,
            current_score: response.data.current_score
          });
          setSelectedAnswer("");
          setShowFeedback(false);
        }
        setLoading(false);
      }, 1500);
    } catch (error) {
      toast.error("Failed to submit answer");
      setLoading(false);
    }
  };

  if (!quizData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  const progress = (quizData.question_number / quizData.total_questions) * 100;

  return (
    <div className="min-h-screen p-4 md:p-8" data-testid="quiz-page">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-400 rounded-xl flex items-center justify-center shadow-lg">
            <Brain className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">DWDM Adaptive Quiz</h1>
            <p className="text-sm text-gray-600">
              Question {quizData.question_number} of {quizData.total_questions}
            </p>
          </div>
        </div>

        {/* Progress */}
        <div className="mb-6">
          <Progress value={progress} className="h-2" />
          <p className="text-sm text-gray-600 mt-2 text-center">{Math.round(progress)}% Complete</p>
        </div>

        {/* Question Card */}
        <Card className="shadow-xl border-0 bg-white/90 backdrop-blur">
          <CardHeader>
            <CardTitle className="text-xl">{quizData.question.question}</CardTitle>
            <CardDescription>Select the correct answer</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {quizData.question.options.map((option, index) => (
                <button
                  key={index}
                  onClick={() => !loading && !showFeedback && setSelectedAnswer(option)}
                  disabled={loading || showFeedback}
                  className={`w-full text-left p-4 rounded-lg border-2 transition-all ${
                    selectedAnswer === option
                      ? "border-blue-500 bg-blue-50"
                      : "border-gray-200 hover:border-blue-300 bg-white"
                  } ${loading || showFeedback ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
                  data-testid={`quiz-option-${index}`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                        selectedAnswer === option ? "border-blue-500 bg-blue-500" : "border-gray-300"
                      }`}
                    >
                      {selectedAnswer === option && <div className="w-2 h-2 bg-white rounded-full" />}
                    </div>
                    <span className="font-medium text-gray-800">{option}</span>
                  </div>
                </button>
              ))}
            </div>

            {showFeedback && (
              <div
                className={`mt-6 p-4 rounded-lg flex items-center gap-3 ${
                  isCorrect ? "bg-green-50 border-2 border-green-200" : "bg-red-50 border-2 border-red-200"
                }`}
                data-testid="quiz-feedback"
              >
                {isCorrect ? (
                  <CheckCircle className="w-6 h-6 text-green-600" />
                ) : (
                  <XCircle className="w-6 h-6 text-red-600" />
                )}
                <span className={`font-medium ${isCorrect ? "text-green-800" : "text-red-800"}`}>
                  {isCorrect ? "Correct! Great job!" : "Incorrect. Keep learning!"}
                </span>
              </div>
            )}

            <Button
              onClick={handleSubmitAnswer}
              disabled={loading || !selectedAnswer || showFeedback}
              className="w-full mt-6 bg-gradient-to-r from-blue-500 to-cyan-400 hover:from-blue-600 hover:to-cyan-500"
              data-testid="quiz-submit-button"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                "Submit Answer"
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}