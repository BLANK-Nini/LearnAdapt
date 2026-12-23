import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { API } from "@/App";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { toast } from "sonner";
import {
  Brain,
  CheckCircle,
  Lightbulb,
  Home,
  History,
  Loader2,
  ExternalLink,
} from "lucide-react";

export default function Result() {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const [result, setResult] = useState(null);

  useEffect(() => {
    fetchResult();
  }, []);

  const fetchResult = async () => {
    try {
      const response = await axios.get(`${API}/quiz/result/${quizId}`);
      setResult(response.data);
    } catch (error) {
      toast.error("Failed to load results");
      navigate("/dashboard");
    }
  };

  if (!result) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  // Score percentage and styling
  const scorePercentage = result.quiz_score;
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

  // Learning resources for each learning style
  const learningResources = {
    visual: [
      { title: "DWDM Full Course (NPTEL)", url: "https://nptel.ac.in/courses/106105174" },
      { title: "Data Mining Tutorial - Great Learning YouTube", url: "https://www.youtube.com/watch?v=bAyrObl7TYE" },
      { title: "Data Warehousing Concepts - Simplilearn", url: "https://www.youtube.com/watch?v=cnpJ5crXgqg" },
    ],
    auditory: [
      { title: "Data Mining Podcast - Towards Data Science", url: "https://towardsdatascience.com/tagged/podcast" },
      { title: "Data Engineering YouTube Playlist", url: "https://www.youtube.com/playlist?list=PLV8e0W5pOyCDA6zrU3lN0Y8I6h8IhcEsu" },
      { title: "AI & Data Talks - Data Skeptic Podcast", url: "https://dataskeptic.com/" },
    ],
    kinesthetic: [
      { title: "Kaggle DWDM Datasets & Competitions", url: "https://www.kaggle.com/datasets" },
      { title: "Build Data Warehouse Project on Google BigQuery", url: "https://codelabs.developers.google.com/codelabs/cloud-data-warehouse-intro" },
      { title: "Data Mining with Python - Hands-on Tutorial", url: "https://realpython.com/python-data-mining/" },
    ],
    reading_writing: [
      { title: "IBM Data Warehousing Documentation", url: "https://www.ibm.com/docs/en/informix-servers/14.10?topic=overview-data-warehousing" },
      { title: "GeeksforGeeks Data Mining Tutorial", url: "https://www.geeksforgeeks.org/data-mining/" },
      { title: "TutorialsPoint DWDM Notes", url: "https://www.tutorialspoint.com/data_warehousing/index.htm" },
    ],
  };

  const learningStyleKey = result.final_learning_style?.toLowerCase();
  const resources = learningResources[learningStyleKey] || [];

  return (
    <div className="min-h-screen p-4 md:p-8" data-testid="result-page">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-400 rounded-xl flex items-center justify-center shadow-lg">
            <Brain className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Your Results</h1>
            <p className="text-sm text-gray-600">Analysis Complete</p>
          </div>
        </div>

        {/* Score Card */}
        <Card className={`shadow-xl border-0 mb-6 ${getScoreBgColor(scorePercentage)}`}>
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-24 h-24 bg-white rounded-full shadow-lg mb-4">
                <span className={`text-4xl font-bold ${getScoreColor(scorePercentage)}`}>
                  {Math.round(scorePercentage)}%
                </span>
              </div>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">Quiz Score</h2>
              <p className="text-gray-600">
                You answered {result.correct_answers} out of {result.total_questions} questions correctly
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Learning Style Card */}
        <Card className="shadow-xl border-0 bg-gradient-to-br from-blue-50 to-cyan-50 mb-6">
          <CardHeader>
            <CardTitle className="text-2xl flex items-center gap-2">
              <CheckCircle className="w-6 h-6 text-blue-500" />
              Your Learning Style
            </CardTitle>
            <CardDescription>Based on AI analysis and quiz validation</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="bg-white rounded-lg p-6 shadow-md">
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-blue-500 to-cyan-400 rounded-full mb-4">
                  <Brain className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-3xl font-bold text-gray-800 mb-2" data-testid="learning-style-result">
                  {result.final_learning_style}
                </h3>
                <p className="text-gray-600">Optimal Learning Method</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Recommendations */}
        <Card className="shadow-xl border-0 bg-white/90 backdrop-blur mb-6">
          <CardHeader>
            <CardTitle className="text-xl flex items-center gap-2">
              <Lightbulb className="w-5 h-5 text-yellow-500" />
              Personalized DWDM Study Recommendations
            </CardTitle>
            <CardDescription>Tailored to your {result.final_learning_style} learning style</CardDescription>
          </CardHeader>
          <CardContent>
            {/* Existing recommendations */}
            <ul className="space-y-3 mb-4">
              {result.recommendations.map((rec, index) => (
                <li key={index} className="flex gap-3" data-testid={`recommendation-${index}`}>
                  <div className="flex-shrink-0 w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center mt-0.5">
                    <span className="text-blue-600 text-sm font-semibold">{index + 1}</span>
                  </div>
                  <p className="text-gray-700">{rec}</p>
                </li>
              ))}
            </ul>

            {/* New Learning Resources Section */}
            {resources.length > 0 && (
              <div className="mt-6 border-t pt-4">
                <h3 className="text-lg font-semibold text-gray-800 mb-2 flex items-center gap-2">
                  <ExternalLink className="w-4 h-4 text-blue-500" />
                  Helpful Resources for {result.final_learning_style} Learners
                </h3>
                <ul className="space-y-2">
                  {resources.map((r, i) => (
                    <li key={i}>
                      <a
                        href={r.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline flex items-center gap-1"
                      >
                        • {r.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex gap-4 justify-center">
          <Button
            onClick={() => navigate("/dashboard")}
            className="gap-2 bg-gradient-to-r from-blue-500 to-cyan-400 hover:from-blue-600 hover:to-cyan-500"
            data-testid="home-button"
          >
            <Home className="w-4 h-4" />
            Back to Dashboard
          </Button>
          <Button
            variant="outline"
            onClick={() => navigate("/history")}
            className="gap-2"
            data-testid="view-history-button"
          >
            <History className="w-4 h-4" />
            View History
          </Button>
        </div>
      </div>
    </div>
  );
}
