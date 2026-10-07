"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader } from "lucide-react";

// ==================== TYPES ====================
// Matches CompetencyProfileController::show() exactly (hp_erp).
type ProfileCompetency = {
  competency_id: number;
  name: string;
  code: string | null;
  level: number | null;
  coverage: number;
};

type ProfileData = {
  user_id: number;
  name: string | null;
  employee_no: string | null;
  competencies: ProfileCompetency[];
  narrative?: string;
};

const CompetencyProfilePage = () => {
  const [userId, setUserId] = useState("");
  const [data, setData] = useState<ProfileData | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchProfile = async () => {
    if (!userId) {
      setError("Enter an employee user id first.");
      return;
    }
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      const userData = localStorage.getItem("userData");
      if (!userData) throw new Error("Not logged in.");
      const { APP_URL, token, sub_institute_id } = JSON.parse(userData);

      const params = new URLSearchParams({ type: "API", token, sub_institute_id, narrate: "1" });
      const res = await fetch(`${APP_URL}/competency/profile/${userId}?${params.toString()}`);
      const json = await res.json();

      if (!res.ok || json.status !== 1) {
        throw new Error(json.message || "Failed to fetch the competency profile.");
      }

      if ((json.data?.competencies ?? []).length === 0 && json.message) {
        setMessage(json.message);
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
          <CardTitle>Competency Profile — what do we know about this person?</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-3">
          <div>
            <label className="text-sm text-gray-500 block mb-1">Employee user ID</label>
            <Input value={userId} onChange={(e) => setUserId(e.target.value)} placeholder="e.g. 5" className="w-40" />
          </div>
          <Button onClick={fetchProfile} disabled={loading}>
            {loading ? <Loader className="animate-spin w-4 h-4 mr-2" /> : null}
            Show profile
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
              <CardTitle className="text-base">
                {data.name || `Employee #${data.user_id}`}
                {data.employee_no && <span className="text-sm text-gray-500 ml-2">({data.employee_no})</span>}
              </CardTitle>
            </CardHeader>
            {data.narrative && <CardContent className="text-sm text-gray-700">{data.narrative}</CardContent>}
          </Card>

          {message && (
            <Card>
              <CardContent className="py-4 text-gray-500 text-sm">{message}</CardContent>
            </Card>
          )}

          {data.competencies.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Rated competencies ({data.competencies.length})</CardTitle>
              </CardHeader>
              <CardContent className="divide-y">
                {data.competencies.map((c) => (
                  <div key={c.competency_id} className="flex items-center justify-between py-3">
                    <div>
                      <div className="font-medium">{c.name}</div>
                      <div className="text-xs text-gray-500">
                        {c.code || "no code"} · coverage {Math.round(c.coverage * 100)}%
                      </div>
                    </div>
                    <Badge variant={c.level === null ? "secondary" : "default"}>
                      {c.level === null ? "Unmeasured" : c.level.toFixed(1)}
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

export default CompetencyProfilePage;
