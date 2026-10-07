"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader } from "lucide-react";

// ==================== TYPES ====================
// Matches CompetencyGapController::show()/narrative() exactly (hp_erp).
type CompetencyRow = {
  competency_id: number;
  competency_name: string;
  competency_code: string | null;
  required_proficiency: number;
  is_mandatory: boolean;
  measured_level: number | null;
  state: "met" | "gap" | "unmeasured";
  gap: number | null;
  coverage: number;
};

type MandatoryBelow = {
  competency_id: number;
  competency_name: string;
  kasba_item_id: number;
  kasba_type: string;
  item_label: string;
  rating: number;
  required: number;
};

type GapData = {
  user_id: number;
  jobrole_id: number;
  competencies: CompetencyRow[];
  mandatory_below_required: MandatoryBelow[];
  coverage: { competencies_required: number; competencies_unmeasured: number };
  narrative?: string | null;
};

const stateBadge = (state: string) =>
  state === "met" ? (
    <Badge>Met</Badge>
  ) : state === "gap" ? (
    <Badge variant="destructive">Gap</Badge>
  ) : (
    <Badge variant="secondary">Unmeasured</Badge>
  );

const CompetencyGapPage = () => {
  const [userId, setUserId] = useState("");
  const [jobroleId, setJobroleId] = useState("");
  const [data, setData] = useState<GapData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchGap = async (withNarrative: boolean) => {
    if (!userId) {
      setError("Enter an employee user id first.");
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const userData = localStorage.getItem("userData");
      if (!userData) throw new Error("Not logged in.");
      const { APP_URL, token, sub_institute_id } = JSON.parse(userData);

      const params = new URLSearchParams({ type: "API", token, sub_institute_id, user_id: userId });
      if (jobroleId) params.set("jobrole_id", jobroleId);

      const path = withNarrative ? "/competency/gap/narrative" : "/competency/gap";
      const res = await fetch(`${APP_URL}${path}?${params.toString()}`);
      const json = await res.json();

      if (res.status === 409) {
        throw new Error(json.message || "Capability coverage is below the readiness threshold for gap reporting.");
      }
      if (!res.ok || json.status !== 1) {
        throw new Error(json.message || "Failed to fetch the competency gap.");
      }
      setData(json.data);
    } catch (e: any) {
      setError(e.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Competency Gap</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-3">
          <div>
            <label className="text-sm text-gray-500 block mb-1">Employee user ID</label>
            <Input value={userId} onChange={(e) => setUserId(e.target.value)} placeholder="e.g. 5" className="w-40" />
          </div>
          <div>
            <label className="text-sm text-gray-500 block mb-1">Job role ID (optional)</label>
            <Input value={jobroleId} onChange={(e) => setJobroleId(e.target.value)} placeholder="uses employee's own role" className="w-56" />
          </div>
          <Button onClick={() => fetchGap(false)} disabled={loading}>
            {loading ? <Loader className="animate-spin w-4 h-4 mr-2" /> : null}
            Show gap
          </Button>
          <Button variant="outline" onClick={() => fetchGap(true)} disabled={loading}>
            Show gap + explain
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
          {data.narrative && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Summary for the manager</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-gray-700">{data.narrative}</CardContent>
            </Card>
          )}

          {data.mandatory_below_required.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base text-red-600">
                  Mandatory items below required ({data.mandatory_below_required.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {data.mandatory_below_required.map((m, i) => (
                  <div key={i} className="flex justify-between text-sm border-b pb-2">
                    <span>
                      {m.competency_name} — {m.item_label} ({m.kasba_type})
                    </span>
                    <span className="text-red-600 font-medium">
                      rated {m.rating} / required {m.required}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Competencies ({data.coverage.competencies_required} required, {data.coverage.competencies_unmeasured} unmeasured)
              </CardTitle>
            </CardHeader>
            <CardContent className="divide-y">
              {data.competencies.map((c) => (
                <div key={c.competency_id} className="flex items-center justify-between py-3">
                  <div>
                    <div className="font-medium">
                      {c.competency_name} {c.is_mandatory && <Badge variant="outline" className="ml-2">Mandatory</Badge>}
                    </div>
                    <div className="text-xs text-gray-500">
                      required {c.required_proficiency}
                      {c.measured_level !== null && <> · measured {c.measured_level.toFixed(1)}</>}
                      {c.gap !== null && <> · short by {c.gap}</>}
                    </div>
                  </div>
                  {stateBadge(c.state)}
                </div>
              ))}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};

export default CompetencyGapPage;
