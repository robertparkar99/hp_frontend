"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader } from "lucide-react";

// ==================== TYPES ====================
// Matches PerformanceReviewController::narrative() exactly (hp_erp) — review
// comes from presentRow() (via show()), goals are the review's own s_performance_goals rows.
type ReviewData = {
  id: number;
  employee: { name: string };
  cycle: string | null;
  stage_label: string;
  self_rating: number | null;
  manager_rating: number | null;
  calibrated_rating: number | null;
  overall_rating: number | null;
  overall_rating_label: string | null;
  self_comments: string | null;
  manager_comments: string | null;
};

type Goal = {
  title: string;
  category: string | null;
  progress: number;
  status: string;
  target_value: number | null;
  achieved_value: number | null;
  unit: string | null;
};

type NarrativeData = { review: ReviewData; goals: Goal[]; narrative: string | null };

const PerformanceReviewNarrativePage = () => {
  const [reviewId, setReviewId] = useState("");
  const [data, setData] = useState<NarrativeData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchNarrative = async () => {
    if (!reviewId) {
      setError("Enter a performance review id first.");
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const userData = localStorage.getItem("userData");
      if (!userData) throw new Error("Not logged in.");
      const { APP_URL, token, sub_institute_id } = JSON.parse(userData);

      const params = new URLSearchParams({ type: "API", token, sub_institute_id });
      const res = await fetch(`${APP_URL}/performance/reviews/${reviewId}/narrative?${params.toString()}`);
      const json = await res.json();

      if (!res.ok || json.status === false || json.success === false) {
        throw new Error(json.message || "Failed to fetch the performance review.");
      }
      setData(json.data);
    } catch (e: any) {
      setError(e.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const rating = (v: number | null) => (v === null ? "not given" : v.toFixed(1));

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Performance Review — summary</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-3">
          <div>
            <label className="text-sm text-gray-500 block mb-1">Review ID</label>
            <Input value={reviewId} onChange={(e) => setReviewId(e.target.value)} placeholder="e.g. 42" className="w-40" />
          </div>
          <Button onClick={fetchNarrative} disabled={loading}>
            {loading ? <Loader className="animate-spin w-4 h-4 mr-2" /> : null}
            Show summary
          </Button>
        </CardContent>
      </Card>

      {error && (
        <Card>
          <CardContent className="py-4 text-red-600">{error}</CardContent>
        </Card>
      )}

      {data && (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center justify-between">
                <span>{data.review.employee.name}</span>
                <Badge>{data.review.stage_label}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-sm">
              <div className="text-gray-500">{data.review.cycle || "unknown cycle"}</div>
              <div>
                Self {rating(data.review.self_rating)} · Manager {rating(data.review.manager_rating)} ·
                Calibrated {rating(data.review.calibrated_rating)} · Overall{" "}
                {data.review.overall_rating_label || rating(data.review.overall_rating)}
              </div>
              {data.review.self_comments && <div className="text-gray-700">Self: {data.review.self_comments}</div>}
              {data.review.manager_comments && (
                <div className="text-gray-700">Manager: {data.review.manager_comments}</div>
              )}
            </CardContent>
          </Card>

          {data.narrative && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Summary for the discussion</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-gray-700">{data.narrative}</CardContent>
            </Card>
          )}

          {data.goals.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Goals ({data.goals.length})</CardTitle>
              </CardHeader>
              <CardContent className="divide-y">
                {data.goals.map((g, i) => (
                  <div key={i} className="flex items-center justify-between py-3">
                    <div>
                      <div className="font-medium">{g.title}</div>
                      <div className="text-xs text-gray-500">
                        {g.category || "uncategorised"}
                        {g.target_value ? ` · ${g.achieved_value ?? 0} of ${g.target_value} ${g.unit || ""}` : ""}
                      </div>
                    </div>
                    <Badge variant={g.status === "completed" ? "default" : "secondary"}>
                      {g.progress}% · {g.status}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
};

export default PerformanceReviewNarrativePage;
