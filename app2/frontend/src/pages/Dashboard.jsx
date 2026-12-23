import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { API } from "@/App";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Brain, BookOpen, History, LogOut, Sparkles, TrendingUp } from "lucide-react";

export default function Dashboard({ user }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    quiz_scores: "",
    assignments: "",
    login_frequency: "",
    avg_time_spent: "",
    participation: "",
    engagement_level: "Medium"
  });

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login");
    toast.success("Logged out successfully");
  };

  const handlePredict = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const payload = {
        quiz_scores: parseFloat(formData.quiz_scores),
        assignments: parseFloat(formData.assignments),
        login_frequency: parseInt(formData.login_frequency),
        avg_time_spent: parseFloat(formData.avg_time_spent),
        participation: parseInt(formData.participation),
        engagement_level: formData.engagement_level
      };

      const response = await axios.post(`${API}/predict-learning-style`, payload);
      toast.success(`Predicted Learning Style: ${response.data.predicted_style}`);
      navigate(`/quiz/${response.data.prediction_id}`);
    } catch (error) {
      toast.error(error.response?.data?.detail || "Prediction failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen p-4 md:p-8" data-testid="dashboard-page">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-400 rounded-xl flex items-center justify-center shadow-lg">
              <Brain className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-800">LearnAdapt AI</h1>
              <p className="text-sm text-gray-600">Welcome, {user?.name}!</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => navigate("/history")}
              className="gap-2"
              data-testid="history-button"
            >
              <History className="w-4 h-4" />
              History
            </Button>
            <Button
              variant="outline"
              onClick={handleLogout}
              className="gap-2"
              data-testid="logout-button"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </Button>
          </div>
        </div>

        {/* Info Cards */}
        <div className="grid md:grid-cols-3 gap-4 mb-8">
          <Card className="border-0 bg-gradient-to-br from-blue-50 to-cyan-50 shadow-md">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
                  <Brain className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">AI-Powered</p>
                  <p className="font-semibold text-gray-800">Prediction</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 bg-gradient-to-br from-cyan-50 to-teal-50 shadow-md">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-cyan-500 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Adaptive</p>
                  <p className="font-semibold text-gray-800">Quiz System</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 bg-gradient-to-br from-teal-50 to-emerald-50 shadow-md">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-teal-500 rounded-lg flex items-center justify-center">
                  <BookOpen className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">DWDM</p>
                  <p className="font-semibold text-gray-800">Focused</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Form */}
        <Card className="shadow-xl border-0 bg-white/90 backdrop-blur">
          <CardHeader>
            <CardTitle className="text-2xl flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-blue-500" />
              Discover Your Learning Style
            </CardTitle>
            <CardDescription>
              Enter your academic data to get an AI-powered prediction of your optimal learning method
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePredict} className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="quiz_scores">Quiz Scores (0-100)</Label>
                  <Input
                    id="quiz_scores"
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    placeholder="0"
                    value={formData.quiz_scores}
                    onChange={(e) => setFormData({ ...formData, quiz_scores: e.target.value })}
                    required
                    data-testid="quiz-scores-input"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="assignments">Assignment Scores (0-100)</Label>
                  <Input
                    id="assignments"
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    placeholder="0"
                    value={formData.assignments}
                    onChange={(e) => setFormData({ ...formData, assignments: e.target.value })}
                    required
                    data-testid="assignments-input"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="login_frequency">Login Frequency (per week)</Label>
                  <Input
                    id="login_frequency"
                    type="number"
                    min="0"
                    placeholder="0"
                    value={formData.login_frequency}
                    onChange={(e) => setFormData({ ...formData, login_frequency: e.target.value })}
                    required
                    data-testid="login-frequency-input"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="avg_time_spent">Avg Time Spent (hours)</Label>
                  <Input
                    id="avg_time_spent"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0"
                    value={formData.avg_time_spent}
                    onChange={(e) => setFormData({ ...formData, avg_time_spent: e.target.value })}
                    required
                    data-testid="avg-time-spent-input"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="participation">Participation Level (0-20)</Label>
                  <Input
                    id="participation"
                    type="number"
                    min="0"
                    max="20"
                    placeholder="0"
                    value={formData.participation}
                    onChange={(e) => setFormData({ ...formData, participation: e.target.value })}
                    required
                    data-testid="participation-input"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="engagement_level">Engagement Level</Label>
                  <Select
                    value={formData.engagement_level}
                    onValueChange={(value) => setFormData({ ...formData, engagement_level: value })}
                  >
                    <SelectTrigger data-testid="engagement-level-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Low">Low</SelectItem>
                      <SelectItem value="Medium">Medium</SelectItem>
                      <SelectItem value="High">High</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Button
                type="submit"
                className="w-full bg-gradient-to-r from-blue-500 to-cyan-400 hover:from-blue-600 hover:to-cyan-500 text-lg py-6"
                disabled={loading}
                data-testid="predict-button"
              >
                {loading ? "Analyzing..." : "Predict My Learning Style"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}