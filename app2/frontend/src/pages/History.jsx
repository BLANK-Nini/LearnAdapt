import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { API } from "@/App";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Brain, Home, Calendar, Award, TrendingUp, Loader2 } from "lucide-react";

export default function History() {
  const navigate = useNavigate();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const response = await axios.get(`${API}/quiz/history`);
      setHistory(response.data);
    } catch (error) {
      toast.error("Failed to load history");
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  const getScoreColor = (score) => {
    if (score >= 70) return "text-green-600";
    if (score >= 40) return "text-yellow-600";
    return "text-red-600";
  };

  const getScoreBgColor = (score) => {
    if (score >= 70) return "bg-green-50";
    if (score >= 40) return "bg-yellow-50";
    return "bg-red-50";
  };

  return (
    <div className="min-h-screen p-4 md:p-8" data-testid="history-page">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-400 rounded-xl flex items-center justify-center shadow-lg">
              <Brain className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-800">Quiz History</h1>
              <p className="text-sm text-gray-600">Track your learning journey</p>
            </div>
          </div>
          <Button
            onClick={() => navigate("/dashboard")}
            className="gap-2 bg-gradient-to-r from-blue-500 to-cyan-400 hover:from-blue-600 hover:to-cyan-500"
            data-testid="back-to-dashboard-button"
          >
            <Home className="w-4 h-4" />
            Dashboard
          </Button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
          </div>
        ) : history.length === 0 ? (
          <Card className="shadow-xl border-0 bg-white/90 backdrop-blur">
            <CardContent className="pt-20 pb-20 text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-100 rounded-full mb-4">
                <TrendingUp className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-800 mb-2">No Quiz History Yet</h3>
              <p className="text-gray-600 mb-6">Complete your first quiz to see your results here</p>
              <Button
                onClick={() => navigate("/dashboard")}
                className="bg-gradient-to-r from-blue-500 to-cyan-400 hover:from-blue-600 hover:to-cyan-500"
              >
                Start a Quiz
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {history.map((item, index) => (
              <Card
                key={item.id}
                className="shadow-lg border-0 bg-white/90 backdrop-blur hover:shadow-xl transition-shadow"
                data-testid={`history-item-${index}`}
              >
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg">{item.final_learning_style}</CardTitle>
                      <CardDescription className="flex items-center gap-1 mt-1">
                        <Calendar className="w-3 h-3" />
                        {formatDate(item.timestamp)}
                      </CardDescription>
                    </div>
                    <div
                      className={`px-3 py-1 rounded-full ${getScoreBgColor(item.quiz_score)}`}
                      data-testid={`history-score-${index}`}
                    >
                      <span className={`font-semibold ${getScoreColor(item.quiz_score)}`}>
                        {Math.round(item.quiz_score)}%
                      </span>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Award className="w-4 h-4" />
                      <span>
                        {item.correct_answers} / {item.total_questions} questions correct
                      </span>
                    </div>
                    <div className="pt-3 border-t">
                      <p className="text-xs font-semibold text-gray-500 mb-2">TOP RECOMMENDATION</p>
                      <p className="text-sm text-gray-700">{item.recommendations[0]}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}