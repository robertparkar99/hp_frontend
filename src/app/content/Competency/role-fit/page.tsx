"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader } from "lucide-react";

// ==================== TYPES ====================
// Matches RoleFitController::rank() exactly (hp_erp).
type RequiredCompetency = {
  competency_id: number;
  name: string;
  required_proficiency: number;
};

type RankedCandidate = {
  user_id: number;
  name: string;
  fit_score: number | null;
  measured_count: number;
  required_count: number;
};

type RoleFitData = {
  jobrole_id: number;
  required: RequiredCompetency[];
  ranked: RankedCandidate[];
  narrative?: string;
};

type ApiResponse = {
  status: number;
  message?: string;
  data: RoleFitData;
};

const RoleFitPage = () => {
  const [jobroleId, setJobroleId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [data, setData] = useState<RoleFitData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forbidden, setForbidden] = useState(false);

  const runRanking = async (narrate: boolean) => {
    if (!jobroleId) {
      setError("Enter a job role id first.");
      return;
    }

    setLoading(true);
    setError(null);
    setForbidden(false);

    try {
      const userData = localStorage.getItem("userData");
      if (!userData) throw new Error("Not logged in.");
      const { APP_URL, token, sub_institute_id } = JSON.parse(userData);

      const params = new URLSearchParams({
        type: "API",
        token,
        sub_institute_id,
        jobrole_id: jobroleId,
        narrate: narrate ? "1" : "0",
      });
      if (departmentId) params.set("department_id", departmentId);

      const res = await fetch(`${APP_URL}/competency/role-fit?${params.toString()}`);

      if (res.status === 403) {
        setForbidden(true);
        setData(null);
        return;
      }

      const json: ApiResponse = await res.json();
      if (!res.ok || json.status !== 1) {
        throw new Error(json.message || "Failed to fetch role fit ranking.");
      }
      setData(json.data);
    } catch (e: any) {
      setError(e.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const fitLabel = (score: number | null) =>
    score === null ? "Unmeasured" : `${Math.round(score * 100)}%`;

  const fitVariant = (score: number | null): "default" | "secondary" | "destructive" =>
    score === null ? "secondary" : score >= 0.8 ? "default" : score >= 0.5 ? "secondary" : "destructive";

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Role Fit — which employees best fit this role?</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-3">
          <div>
            <label className="text-sm text-gray-500 block mb-1">Job role ID</label>
            <Input
              value={jobroleId}
              onChange={(e) => setJobroleId(e.target.value)}
              placeholder="e.g. 12"
              className="w-40"
            />
          </div>
          <div>
            <label className="text-sm text-gray-500 block mb-1">Department ID (optional)</label>
            <Input
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              placeholder="optional"
              className="w-40"
            />
          </div>
          <Button onClick={() => runRanking(false)} disabled={loading}>
            {loading ? <Loader className="animate-spin w-4 h-4 mr-2" /> : null}
            Rank candidates
          </Button>
          <Button variant="outline" onClick={() => runRanking(true)} disabled={loading}>
            Rank + explain top 3
          </Button>
        </CardContent>
      </Card>

      {forbidden && (
        <Card>
          <CardContent className="py-4 text-red-600">
            Ranking employees against a role requires an elevated role (administrator, HR, executive or auditor).
          </CardContent>
        </Card>
      )}

      {error && (
        <Card>
          <CardContent className="py-4 text-red-600">{error}</CardContent>
        </Card>
      )}

      {data && (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Required competencies</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {data.required.map((r) => (
                <Badge key={r.competency_id} variant="outline">
                  {r.name} — required {r.required_proficiency}
                </Badge>
              ))}
            </CardContent>
          </Card>

          {data.narrative && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Summary</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-gray-700">{data.narrative}</CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Ranked candidates ({data.ranked.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {data.ranked.length === 0 ? (
                <p className="text-sm text-gray-500">No candidates found for this scope.</p>
              ) : (
                <div className="divide-y">
                  {data.ranked.map((r, i) => (
                    <div key={r.user_id} className="flex items-center justify-between py-3">
                      <div className="flex items-center gap-3">
                        <span className="text-sm text-gray-400 w-6">{i + 1}</span>
                        <span className="font-medium">{r.name}</span>
                        <span className="text-xs text-gray-500">
                          {r.measured_count}/{r.required_count} competencies measured
                        </span>
                      </div>
                      <Badge variant={fitVariant(r.fit_score)}>{fitLabel(r.fit_score)}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};

export default RoleFitPage;
