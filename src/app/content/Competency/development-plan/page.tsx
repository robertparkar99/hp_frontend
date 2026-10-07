"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader } from "lucide-react";

// ==================== TYPES ====================
// Matches DevelopmentPlanController::narrative() exactly (hp_erp) — plan comes
// from show()'s decorateRows() + its detail fields, actions from actions().
type NextMilestone = { id: number; title: string; status: string; due_date: string | null };

type PlanData = {
  id: number;
  title: string;
  employee_name: string | null;
  status: string;
  status_label: string;
  progress: number;
  due_date_label: string | null;
  objective: string | null;
  focus_areas: string[];
  next_milestone: NextMilestone | null;
  action_counts: { total: number; completed: number };
};

type PlanAction = {
  id: number;
  title: string;
  action_type: string | null;
  status: string;
  due_date_label: string | null;
  completed_at: string | null;
};

type NarrativeData = { plan: PlanData; actions: PlanAction[]; narrative: string | null };

const DevelopmentPlanNarrativePage = () => {
  const [planId, setPlanId] = useState("");
  const [data, setData] = useState<NarrativeData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchNarrative = async () => {
    if (!planId) {
      setError("Enter a development plan id first.");
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const userData = localStorage.getItem("userData");
      if (!userData) throw new Error("Not logged in.");
      const { APP_URL, token, sub_institute_id } = JSON.parse(userData);

      const params = new URLSearchParams({ type: "API", token, sub_institute_id });
      const res = await fetch(`${APP_URL}/competency/development-plans/${planId}/narrative?${params.toString()}`);
      const json = await res.json();

      if (!res.ok || json.status !== 1) {
        throw new Error(json.message || "Failed to fetch the development plan.");
      }
      setData(json.data);
    } catch (e: any) {
      setError(e.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Development Plan — progress summary</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-3">
          <div>
            <label className="text-sm text-gray-500 block mb-1">Plan ID</label>
            <Input value={planId} onChange={(e) => setPlanId(e.target.value)} placeholder="e.g. 7" className="w-40" />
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
                <span>{data.plan.title}</span>
                <Badge>{data.plan.status_label}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="text-gray-500">
                {data.plan.employee_name || "Unassigned"} · {data.plan.progress}% complete · due{" "}
                {data.plan.due_date_label || "no due date set"}
              </div>
              {data.plan.objective && <div>{data.plan.objective}</div>}
              {data.plan.focus_areas.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {data.plan.focus_areas.map((f, i) => (
                    <Badge key={i} variant="outline">{f}</Badge>
                  ))}
                </div>
              )}
              {data.plan.next_milestone && (
                <div className="text-gray-600">
                  Next: {data.plan.next_milestone.title} ({data.plan.next_milestone.status})
                  {data.plan.next_milestone.due_date ? ` — due ${data.plan.next_milestone.due_date}` : ""}
                </div>
              )}
              <div className="text-gray-500">
                {data.plan.action_counts.completed} of {data.plan.action_counts.total} actions completed
              </div>
            </CardContent>
          </Card>

          {data.narrative && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Summary for the manager</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-gray-700">{data.narrative}</CardContent>
            </Card>
          )}

          {data.actions.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Actions ({data.actions.length})</CardTitle>
              </CardHeader>
              <CardContent className="divide-y">
                {data.actions.map((a) => (
                  <div key={a.id} className="flex items-center justify-between py-3">
                    <div>
                      <div className="font-medium">{a.title}</div>
                      <div className="text-xs text-gray-500">
                        {a.action_type || "training"}
                        {a.due_date_label ? ` · due ${a.due_date_label}` : ""}
                      </div>
                    </div>
                    <Badge variant={a.status === "completed" ? "default" : "secondary"}>{a.status}</Badge>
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

export default DevelopmentPlanNarrativePage;
