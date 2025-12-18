import React, { useMemo, useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  LineChart,
  Line,
  CartesianGrid,
} from "recharts";
import { Lock, Search, RefreshCw, Download, Settings, Users } from "lucide-react";

function isoDay(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}

function pct(n, digits = 0) {
  return `${(n * 100).toFixed(digits)}%`;
}

function clamp(n, a, b) {
  return Math.max(a, Math.min(b, n));
}

function makeId(prefix, n) {
  return `${prefix}_${String(n).padStart(4, "0")}`;
}

function seededRand(seed) {
  let t = seed >>> 0;
  return function () {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function generateMockCandidates(count = 120, daysBack = 21, seed = 42) {
  const rand = seededRand(seed);
  const now = new Date();

  const statuses = ["STARTED", "COMPLETED", "PASSED", "NOT_PASSED", "LMS_GRANTED"];
  const statusWeights = {
    STARTED: 0.18,
    COMPLETED: 0.22,
    PASSED: 0.24,
    NOT_PASSED: 0.26,
    LMS_GRANTED: 0.10,
  };

  const pickStatus = () => {
    const r = rand();
    let acc = 0;
    for (const s of statuses) {
      acc += statusWeights[s];
      if (r <= acc) return s;
    }
    return "NOT_PASSED";
  };

  const out = [];

  for (let i = 1; i <= count; i++) {
    const dayOffset = Math.floor(rand() * daysBack);
    const created = new Date(now);
    created.setDate(now.getDate() - dayOffset);
    created.setHours(Math.floor(rand() * 24), Math.floor(rand() * 60), 0, 0);

    const ability = clamp(0.25 + rand() * 0.75, 0, 1);

    const knowledge = Math.round(clamp(55 + ability * 40 + (rand() - 0.5) * 18, 0, 100));
    const voice = Math.round(clamp(50 + ability * 45 + (rand() - 0.5) * 22, 0, 100));
    const disc = Math.round(clamp(45 + ability * 50 + (rand() - 0.5) * 26, 0, 100));

    const confidence = clamp(0.45 + ability * 0.5 + (rand() - 0.5) * 0.25, 0.05, 0.98);
    const tone = clamp(4.8 + ability * 4.5 + (rand() - 0.5) * 2.2, 0.5, 9.8);
    const wpm = Math.round(clamp(105 + ability * 70 + (rand() - 0.5) * 40, 70, 210));

    const d = Math.round(clamp(20 + ability * 60 + (rand() - 0.5) * 22, 0, 100));
    const iPct = Math.round(clamp(20 + ability * 55 + (rand() - 0.5) * 22, 0, 100));
    const di = clamp(Math.round((d + iPct) / 2), 0, 100);

    const finalScore = Math.round(
      clamp(
        0.45 * knowledge + 0.35 * voice + 0.2 * disc + (rand() - 0.5) * 6,
        0,
        100
      )
    );

    let status = pickStatus();

    if (finalScore >= 70 && (status === "NOT_PASSED" || status === "STARTED")) status = "PASSED";
    if (finalScore < 58 && (status === "PASSED" || status === "LMS_GRANTED")) status = "NOT_PASSED";
    if (status === "LMS_GRANTED" && finalScore < 66) status = "PASSED";

    const decisionAt = (status === "PASSED" || status === "NOT_PASSED" || status === "LMS_GRANTED")
      ? new Date(created.getTime() + (6 + Math.floor(rand() * 30)) * 60 * 60 * 1000).toISOString()
      : undefined;

    const lmsLink = status === "LMS_GRANTED" ? `https://lms.timetrust.example/onboarding/${makeId("tok", i)}` : undefined;

    out.push({
      id: makeId("cand", i),
      createdAt: created.toISOString(),
      status,
      finalScore,
      knowledge,
      voice,
      disc,
      voiceMeta: { confidence, tone, wpm },
      discMeta: { d, i: iPct, di },
      decisionAt,
      lmsLink,
    });
  }

  out.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  return out;
}

function statusBadge(status) {
  const map = {
    STARTED: { label: "Started", variant: "secondary" },
    COMPLETED: { label: "Completed", variant: "outline" },
    PASSED: { label: "Passed", variant: "default" },
    NOT_PASSED: { label: "Not passed", variant: "destructive" },
    LMS_GRANTED: { label: "LMS granted", variant: "default" },
  };
  const v = map[status] || { label: status, variant: "default" };
  return <Badge variant={v.variant}>{v.label}</Badge>;
}

function formatDateTime(iso) {
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function bucketize(scores, bucketSize = 5) {
  const buckets = new Map();
  for (let b = 0; b <= 100; b += bucketSize) {
    const key = `${b}-${b + bucketSize - 1}`;
    buckets.set(key, 0);
  }
  for (const s of scores) {
    const start = Math.floor(s / bucketSize) * bucketSize;
    const key = `${start}-${start + bucketSize - 1}`;
    buckets.set(key, (buckets.get(key) ?? 0) + 1);
  }
  return Array.from(buckets.entries()).map(([bucket, count]) => ({ bucket, count }));
}

function groupByDay(cands) {
  const map = new Map();
  for (const c of cands) {
    const day = isoDay(new Date(c.createdAt));
    const arr = map.get(day) ?? [];
    arr.push(c);
    map.set(day, arr);
  }
  return Array.from(map.entries())
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([day, arr]) => {
      const avg = arr.reduce((s, x) => s + x.finalScore, 0) / Math.max(1, arr.length);
      const pass = arr.filter((x) => x.status === "PASSED" || x.status === "LMS_GRANTED").length;
      const passRate = pass / Math.max(1, arr.length);
      return {
        day,
        count: arr.length,
        avgScore: Math.round(avg * 10) / 10,
        passRate: Math.round(passRate * 1000) / 10,
      };
    });
}

function exportCSV(rows, filename = "candidates.csv") {
  const headers = Object.keys(rows[0] ?? {});
  const csv = [headers.join(",")]
    .concat(
      rows.map((r) =>
        headers
          .map((h) => {
            const v = r[h];
            const s = v === null || v === undefined ? "" : String(v);
            const escaped = s.includes(",") || s.includes("\n") || s.includes('"')
              ? `"${s.replaceAll('"', '""')}"`
              : s;
            return escaped;
          })
          .join(",")
      )
    )
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function AdminDashboardDemo() {
  const [authed, setAuthed] = useState(false);
  const [pwd, setPwd] = useState("");
  const [remember, setRemember] = useState(true);

  const [seed, setSeed] = useState(42);
  const [candidates, setCandidates] = useState(() => generateMockCandidates(120, 21, 42));

  const [q, setQ] = useState("");
  const [status, setStatus] = useState("ALL");
  const [minScore, setMinScore] = useState(0);
  const [maxScore, setMaxScore] = useState(100);

  const [selected, setSelected] = useState(null);

  const [knowledgeW, setKnowledgeW] = useState(45);
  const [voiceW, setVoiceW] = useState(35);
  const [discW, setDiscW] = useState(20);
  const [threshold, setThreshold] = useState(68);

  const totals = useMemo(() => {
    const total = candidates.length;
    const passed = candidates.filter((c) => c.status === "PASSED" || c.status === "LMS_GRANTED").length;
    const lms = candidates.filter((c) => c.status === "LMS_GRANTED").length;
    const started = candidates.filter((c) => c.status === "STARTED").length;
    const completed = candidates.filter((c) => c.status === "COMPLETED").length;
    const notPassed = candidates.filter((c) => c.status === "NOT_PASSED").length;
    const avg = Math.round((candidates.reduce((s, c) => s + c.finalScore, 0) / Math.max(1, total)) * 10) / 10;
    return { total, passed, lms, started, completed, notPassed, avg };
  }, [candidates]);

  const filtered = useMemo(() => {
    const qq = q.trim().toLowerCase();
    return candidates.filter((c) => {
      if (status !== "ALL" && c.status !== status) return false;
      if (c.finalScore < minScore || c.finalScore > maxScore) return false;
      if (!qq) return true;
      return (
        c.id.toLowerCase().includes(qq) ||
        c.status.toLowerCase().includes(qq)
      );
    });
  }, [candidates, q, status, minScore, maxScore]);

  const histogram = useMemo(() => bucketize(filtered.map((c) => c.finalScore), 5), [filtered]);
  const daily = useMemo(() => groupByDay(filtered), [filtered]);

  const demoRecompute = () => {
    const wSum = knowledgeW + voiceW + discW;
    const wK = knowledgeW / wSum;
    const wV = voiceW / wSum;
    const wD = discW / wSum;

    setCandidates((prev) =>
      prev.map((c) => {
        const finalScore = Math.round(clamp(wK * c.knowledge + wV * c.voice + wD * c.disc, 0, 100));
        const decision = finalScore >= threshold ? "PASSED" : "NOT_PASSED";
        const st = c.status === "LMS_GRANTED" ? "LMS_GRANTED" : decision;
        return { ...c, finalScore, status: st };
      })
    );
  };

  const regen = () => {
    setCandidates(generateMockCandidates(120, 21, seed));
  };

  const doLogin = () => {
    if (!pwd.trim()) return;
    setAuthed(true);
    if (remember) {
      try {
        localStorage.setItem("hf_demo_authed", "1");
      } catch {}
    }
  };

  React.useEffect(() => {
    try {
      if (localStorage.getItem("hf_demo_authed") === "1") setAuthed(true);
    } catch {}
  }, []);

  if (!authed) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <Card className="w-full max-w-md shadow-lg rounded-2xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Lock className="h-5 w-5" /> Admin Access</CardTitle>
            <CardDescription>Frontend-only demo (no backend). Any password works.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Password</Label>
              <Input type="password" value={pwd} onChange={(e) => setPwd(e.target.value)} placeholder="Enter demo password" />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Switch checked={remember} onCheckedChange={setRemember} />
                <span className="text-sm text-muted-foreground">Remember me</span>
              </div>
              <Button onClick={doLogin} disabled={!pwd.trim()}>Login</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="sticky top-0 z-20 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto max-w-6xl px-4 py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-xl bg-muted flex items-center justify-center">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <div className="text-lg font-semibold leading-tight">Hiring Funnel 2.0</div>
              <div className="text-sm text-muted-foreground">Admin Dashboard (demo)</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="h-4 w-4 text-muted-foreground absolute left-2 top-1/2 -translate-y-1/2" />
              <Input className="pl-8 w-64" placeholder="Search by id or status…" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>

            <Select value={status} onValueChange={(v) => setStatus(v)}>
              <SelectTrigger className="w-44"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All statuses</SelectItem>
                <SelectItem value="STARTED">Started</SelectItem>
                <SelectItem value="COMPLETED">Completed</SelectItem>
                <SelectItem value="PASSED">Passed</SelectItem>
                <SelectItem value="NOT_PASSED">Not passed</SelectItem>
                <SelectItem value="LMS_GRANTED">LMS granted</SelectItem>
              </SelectContent>
            </Select>

            <Button variant="outline" onClick={regen} className="gap-2"><RefreshCw className="h-4 w-4" />Regenerate</Button>
            <Button
              variant="outline"
              onClick={() => exportCSV(filtered.map(c => ({
                id: c.id,
                createdAt: c.createdAt,
                status: c.status,
                finalScore: c.finalScore,
                knowledge: c.knowledge,
                voice: c.voice,
                disc: c.disc,
              })), "hiring-funnel-candidates-demo.csv")}
              className="gap-2"
            >
              <Download className="h-4 w-4" />Export CSV
            </Button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <Card className="rounded-2xl">
            <CardHeader className="pb-2"><CardDescription>Total candidates</CardDescription></CardHeader>
            <CardContent><div className="text-2xl font-semibold">{totals.total}</div></CardContent>
          </Card>
          <Card className="rounded-2xl">
            <CardHeader className="pb-2"><CardDescription>Avg score</CardDescription></CardHeader>
            <CardContent><div className="text-2xl font-semibold">{totals.avg}</div></CardContent>
          </Card>
          <Card className="rounded-2xl">
            <CardHeader className="pb-2"><CardDescription>Passed</CardDescription></CardHeader>
            <CardContent><div className="text-2xl font-semibold">{totals.passed}</div></CardContent>
          </Card>
          <Card className="rounded-2xl">
            <CardHeader className="pb-2"><CardDescription>Not passed</CardDescription></CardHeader>
            <CardContent><div className="text-2xl font-semibold">{totals.notPassed}</div></CardContent>
          </Card>
          <Card className="rounded-2xl">
            <CardHeader className="pb-2"><CardDescription>LMS granted</CardDescription></CardHeader>
            <CardContent><div className="text-2xl font-semibold">{totals.lms}</div></CardContent>
          </Card>
        </div>

        <Tabs defaultValue="quality" className="w-full">
          <TabsList className="rounded-2xl">
            <TabsTrigger value="quality">Quality</TabsTrigger>
            <TabsTrigger value="candidates">Candidates</TabsTrigger>
            <TabsTrigger value="settings" className="gap-2"><Settings className="h-4 w-4" />Settings</TabsTrigger>
          </TabsList>

          <TabsContent value="quality" className="mt-4 space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card className="rounded-2xl">
                <CardHeader>
                  <CardTitle>Score distribution</CardTitle>
                  <CardDescription>Histogram for filtered cohort</CardDescription>
                </CardHeader>
                <CardContent className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={histogram}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="bucket" tick={{ fontSize: 11 }} interval={3} />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="count" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className="rounded-2xl">
                <CardHeader>
                  <CardTitle>Trend</CardTitle>
                  <CardDescription>Daily average score & pass rate</CardDescription>
                </CardHeader>
                <CardContent className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={daily}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                      <YAxis yAxisId="left" domain={[0, 100]} />
                      <YAxis yAxisId="right" orientation="right" domain={[0, 100]} />
                      <Tooltip />
                      <Line yAxisId="left" type="monotone" dataKey="avgScore" strokeWidth={2} dot={false} />
                      <Line yAxisId="right" type="monotone" dataKey="passRate" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            <Card className="rounded-2xl">
              <CardHeader>
                <CardTitle>Filter</CardTitle>
                <CardDescription>Score range</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                  <div className="space-y-1">
                    <Label>Min score</Label>
                    <Input type="number" value={minScore} onChange={(e) => setMinScore(clamp(Number(e.target.value || 0), 0, 100))} />
                  </div>
                  <div className="space-y-1">
                    <Label>Max score</Label>
                    <Input type="number" value={maxScore} onChange={(e) => setMaxScore(clamp(Number(e.target.value || 100), 0, 100))} />
                  </div>
                  <div className="space-y-1">
                    <Label>Demo seed</Label>
                    <Input type="number" value={seed} onChange={(e) => setSeed(Number(e.target.value || 42))} />
                    <div className="text-xs text-muted-foreground">Change seed → Regenerate to show a different cohort.</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="candidates" className="mt-4 space-y-4">
            <Card className="rounded-2xl">
              <CardHeader>
                <CardTitle>Candidates</CardTitle>
                <CardDescription>{filtered.length} shown (filtered)</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-muted-foreground border-b">
                        <th className="py-2 pr-4">Created</th>
                        <th className="py-2 pr-4">Candidate</th>
                        <th className="py-2 pr-4">Status</th>
                        <th className="py-2 pr-4">Final</th>
                        <th className="py-2 pr-4">Knowledge</th>
                        <th className="py-2 pr-4">Voice</th>
                        <th className="py-2 pr-4">DISC</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.slice(0, 50).map((c) => (
                        <tr
                          key={c.id}
                          className="border-b hover:bg-muted/50 cursor-pointer"
                          onClick={() => setSelected(c)}
                        >
                          <td className="py-2 pr-4 whitespace-nowrap">{formatDateTime(c.createdAt)}</td>
                          <td className="py-2 pr-4 font-medium">{c.id}</td>
                          <td className="py-2 pr-4">{statusBadge(c.status)}</td>
                          <td className="py-2 pr-4"><span className="font-semibold">{c.finalScore}</span></td>
                          <td className="py-2 pr-4">{c.knowledge}</td>
                          <td className="py-2 pr-4">{c.voice}</td>
                          <td className="py-2 pr-4">{c.disc}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="mt-3 text-xs text-muted-foreground">Showing first 50 rows (demo). Use search & filters to narrow.</div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings" className="mt-4 space-y-4">
            <Card className="rounded-2xl">
              <CardHeader>
                <CardTitle>Scoring settings (demo)</CardTitle>
                <CardDescription>
                  This panel demonstrates what Head of Sales changes: weights and pass threshold.
                  In this demo it recomputes scores locally.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label>Knowledge weight</Label>
                      <span className="text-sm text-muted-foreground">{knowledgeW}%</span>
                    </div>
                    <Slider value={[knowledgeW]} onValueChange={(v) => setKnowledgeW(v[0])} min={0} max={100} step={1} />
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label>Voice weight</Label>
                      <span className="text-sm text-muted-foreground">{voiceW}%</span>
                    </div>
                    <Slider value={[voiceW]} onValueChange={(v) => setVoiceW(v[0])} min={0} max={100} step={1} />
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label>DISC weight</Label>
                      <span className="text-sm text-muted-foreground">{discW}%</span>
                    </div>
                    <Slider value={[discW]} onValueChange={(v) => setDiscW(v[0])} min={0} max={100} step={1} />
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label>Pass threshold</Label>
                      <span className="text-sm text-muted-foreground">{threshold}</span>
                    </div>
                    <Slider value={[threshold]} onValueChange={(v) => setThreshold(v[0])} min={0} max={100} step={1} />
                  </div>
                </div>

                <Separator />

                <div className="flex flex-wrap gap-2">
                  <Button onClick={demoRecompute} className="gap-2">
                    Apply settings (demo)
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setKnowledgeW(45);
                      setVoiceW(35);
                      setDiscW(20);
                      setThreshold(68);
                    }}
                  >
                    Reset to baseline
                  </Button>
                </div>

                <div className="text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">Note:</span> In the real product, changes create a versioned config and impact future decisions.
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="max-w-2xl rounded-2xl">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle>Candidate {selected.id}</DialogTitle>
                <DialogDescription>
                  Created {formatDateTime(selected.createdAt)} · {statusBadge(selected.status)}
                </DialogDescription>
              </DialogHeader>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <Card className="rounded-2xl">
                  <CardHeader className="pb-2"><CardDescription>Final score</CardDescription></CardHeader>
                  <CardContent><div className="text-2xl font-semibold">{selected.finalScore}</div></CardContent>
                </Card>
                <Card className="rounded-2xl">
                  <CardHeader className="pb-2"><CardDescription>Knowledge</CardDescription></CardHeader>
                  <CardContent><div className="text-2xl font-semibold">{selected.knowledge}</div></CardContent>
                </Card>
                <Card className="rounded-2xl">
                  <CardHeader className="pb-2"><CardDescription>Voice</CardDescription></CardHeader>
                  <CardContent><div className="text-2xl font-semibold">{selected.voice}</div></CardContent>
                </Card>
              </div>

              <Card className="rounded-2xl">
                <CardHeader>
                  <CardTitle>Voice metrics</CardTitle>
                  <CardDescription>Numeric metrics only (no audio stored)</CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <div className="text-xs text-muted-foreground">Confidence</div>
                    <div className="text-lg font-semibold">{pct(selected.voiceMeta.confidence, 0)}</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">Tone</div>
                    <div className="text-lg font-semibold">{selected.voiceMeta.tone.toFixed(1)} / 10</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">Speech rate</div>
                    <div className="text-lg font-semibold">{selected.voiceMeta.wpm} wpm</div>
                  </div>
                </CardContent>
              </Card>

              <Card className="rounded-2xl">
                <CardHeader>
                  <CardTitle>DISC metrics</CardTitle>
                  <CardDescription>Simple view for demo</CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <div className="text-xs text-muted-foreground">D</div>
                    <div className="text-lg font-semibold">{selected.discMeta.d}%</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">I</div>
                    <div className="text-lg font-semibold">{selected.discMeta.i}%</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">D+I</div>
                    <div className="text-lg font-semibold">{selected.discMeta.di}</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">DISC score</div>
                    <div className="text-lg font-semibold">{selected.disc}</div>
                  </div>
                </CardContent>
              </Card>

              {selected.lmsLink && (
                <Card className="rounded-2xl">
                  <CardHeader>
                    <CardTitle>LMS Link</CardTitle>
                    <CardDescription>Shown only if status is LMS granted</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <a className="text-sm underline" href={selected.lmsLink} target="_blank" rel="noreferrer">
                      {selected.lmsLink}
                    </a>
                  </CardContent>
                </Card>
              )}

              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setSelected(null)}>Close</Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <footer className="mx-auto max-w-6xl px-4 py-10 text-xs text-muted-foreground">
        Demo-only UI to show stakeholders. No backend, no data persistence.
      </footer>
    </div>
  );
}
import { useState } from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from '/vite.svg'
import './App.css'

function App() {
  const [count, setCount] = useState(0)

  return (
    <>
      import {
        Card,
        CardContent,
        CardHeader,
        CardTitle,
        CardDescription,
      } from "@/components/ui/card";
      import { Button } from "@/components/ui/button";
      import { Input } from "@/components/ui/input";
      import { Badge } from "@/components/ui/badge";
      import {
        Select,
        SelectContent,
        SelectItem,
        SelectTrigger,
        SelectValue,
      } from "@/components/ui/select";
      import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
      import {
        Dialog,
        DialogContent,
        DialogHeader,
        DialogTitle,
        DialogDescription,
      } from "@/components/ui/dialog";
      import { Slider } from "@/components/ui/slider";
      import { Switch } from "@/components/ui/switch";
      import { Label } from "@/components/ui/label";
      import { Separator } from "@/components/ui/separator";
      import {
        ResponsiveContainer,
        BarChart,
        Bar,
        XAxis,
        YAxis,
        Tooltip,
        LineChart,
        Line,
        CartesianGrid,
      } from "recharts";
      import { Lock, Search, RefreshCw, Download, Settings, Users } from "lucide-react";

      function isoDay(d) {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, "0");
        const dd = String(d.getDate()).padStart(2, "0");
        return `${y}-${m}-${dd}`;
      }

      function pct(n, digits = 0) {
        return `${(n * 100).toFixed(digits)}%`;
      }

      function clamp(n, a, b) {
        return Math.max(a, Math.min(b, n));
      }

      function makeId(prefix, n) {
        return `${prefix}_${String(n).padStart(4, "0")}`;
      }

      function seededRand(seed) {
        let t = seed >>> 0;
        return function () {
          t += 0x6d2b79f5;
          let r = Math.imul(t ^ (t >>> 15), 1 | t);
          r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
          return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
        };
      }

      function generateMockCandidates(count = 120, daysBack = 21, seed = 42) {
        const rand = seededRand(seed);
        const now = new Date();

        const statuses = ["STARTED", "COMPLETED", "PASSED", "NOT_PASSED", "LMS_GRANTED"];
        const statusWeights = {
          STARTED: 0.18,
          COMPLETED: 0.22,
          PASSED: 0.24,
          NOT_PASSED: 0.26,
          LMS_GRANTED: 0.10,
        };

        const pickStatus = () => {
          const r = rand();
          let acc = 0;
          for (const s of statuses) {
            acc += statusWeights[s];
            if (r <= acc) return s;
          }
          return "NOT_PASSED";
        };

        const out = [];

        for (let i = 1; i <= count; i++) {
          const dayOffset = Math.floor(rand() * daysBack);
          const created = new Date(now);
          created.setDate(now.getDate() - dayOffset);
          created.setHours(Math.floor(rand() * 24), Math.floor(rand() * 60), 0, 0);

          const ability = clamp(0.25 + rand() * 0.75, 0, 1);

          const knowledge = Math.round(clamp(55 + ability * 40 + (rand() - 0.5) * 18, 0, 100));
          const voice = Math.round(clamp(50 + ability * 45 + (rand() - 0.5) * 22, 0, 100));
          const disc = Math.round(clamp(45 + ability * 50 + (rand() - 0.5) * 26, 0, 100));

          const confidence = clamp(0.45 + ability * 0.5 + (rand() - 0.5) * 0.25, 0.05, 0.98);
          const tone = clamp(4.8 + ability * 4.5 + (rand() - 0.5) * 2.2, 0.5, 9.8);
          const wpm = Math.round(clamp(105 + ability * 70 + (rand() - 0.5) * 40, 70, 210));

          const d = Math.round(clamp(20 + ability * 60 + (rand() - 0.5) * 22, 0, 100));
          const iPct = Math.round(clamp(20 + ability * 55 + (rand() - 0.5) * 22, 0, 100));
          const di = clamp(Math.round((d + iPct) / 2), 0, 100);

          const finalScore = Math.round(
            clamp(
              0.45 * knowledge + 0.35 * voice + 0.2 * disc + (rand() - 0.5) * 6,
              0,
              100
            )
          );

          let status = pickStatus();

          if (finalScore >= 70 && (status === "NOT_PASSED" || status === "STARTED")) status = "PASSED";
          if (finalScore < 58 && (status === "PASSED" || status === "LMS_GRANTED")) status = "NOT_PASSED";
          if (status === "LMS_GRANTED" && finalScore < 66) status = "PASSED";

          const decisionAt = (status === "PASSED" || status === "NOT_PASSED" || status === "LMS_GRANTED")
            ? new Date(created.getTime() + (6 + Math.floor(rand() * 30)) * 60 * 60 * 1000).toISOString()
            : undefined;

          const lmsLink = status === "LMS_GRANTED" ? `https://lms.timetrust.example/onboarding/${makeId("tok", i)}` : undefined;

          out.push({
            id: makeId("cand", i),
            createdAt: created.toISOString(),
            status,
            finalScore,
            knowledge,
            voice,
            disc,
            voiceMeta: { confidence, tone, wpm },
            discMeta: { d, i: iPct, di },
            decisionAt,
            lmsLink,
          });
        }

        out.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
        return out;
      }

      function statusBadge(status) {
        const map = {
          STARTED: { label: "Started", variant: "secondary" },
          COMPLETED: { label: "Completed", variant: "outline" },
          PASSED: { label: "Passed", variant: "default" },
          NOT_PASSED: { label: "Not passed", variant: "destructive" },
          LMS_GRANTED: { label: "LMS granted", variant: "default" },
        };
        const v = map[status] || { label: status, variant: "default" };
        return <Badge variant={v.variant}>{v.label}</Badge>;
      }

      function formatDateTime(iso) {
        const d = new Date(iso);
        return d.toLocaleString(undefined, {
          year: "numeric",
          month: "short",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
        });
      }

      function bucketize(scores, bucketSize = 5) {
        const buckets = new Map();
        for (let b = 0; b <= 100; b += bucketSize) {
          const key = `${b}-${b + bucketSize - 1}`;
          buckets.set(key, 0);
        }
        for (const s of scores) {
          const start = Math.floor(s / bucketSize) * bucketSize;
          const key = `${start}-${start + bucketSize - 1}`;
          buckets.set(key, (buckets.get(key) ?? 0) + 1);
        }
        return Array.from(buckets.entries()).map(([bucket, count]) => ({ bucket, count }));
      }

      function groupByDay(cands) {
        const map = new Map();
        for (const c of cands) {
          const day = isoDay(new Date(c.createdAt));
          const arr = map.get(day) ?? [];
          arr.push(c);
          map.set(day, arr);
        }
        return Array.from(map.entries())
          .sort(([a], [b]) => (a < b ? -1 : 1))
          .map(([day, arr]) => {
            const avg = arr.reduce((s, x) => s + x.finalScore, 0) / Math.max(1, arr.length);
            const pass = arr.filter((x) => x.status === "PASSED" || x.status === "LMS_GRANTED").length;
            const passRate = pass / Math.max(1, arr.length);
            return {
              day,
              count: arr.length,
              avgScore: Math.round(avg * 10) / 10,
              passRate: Math.round(passRate * 1000) / 10,
            };
          });
      }

      function exportCSV(rows, filename = "candidates.csv") {
        const headers = Object.keys(rows[0] ?? {});
        const csv = [headers.join(",")]
          .concat(
            rows.map((r) =>
              headers
                .map((h) => {
                  const v = r[h];
                  const s = v === null || v === undefined ? "" : String(v);
                  const escaped = s.includes(",") || s.includes("\n") || s.includes('"')
                    ? `"${s.replaceAll('"', '""')}"`
                    : s;
                  return escaped;
                })
                .join(",")
            )
          )
          .join("\n");

        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      }

      export default function AdminDashboardDemo() {
        const [authed, setAuthed] = useState(false);
        const [pwd, setPwd] = useState("");
        const [remember, setRemember] = useState(true);

        const [seed, setSeed] = useState(42);
        const [candidates, setCandidates] = useState(() => generateMockCandidates(120, 21, 42));

        const [q, setQ] = useState("");
        const [status, setStatus] = useState("ALL");
        const [minScore, setMinScore] = useState(0);
        const [maxScore, setMaxScore] = useState(100);

        const [selected, setSelected] = useState(null);

        const [knowledgeW, setKnowledgeW] = useState(45);
        const [voiceW, setVoiceW] = useState(35);
        const [discW, setDiscW] = useState(20);
        const [threshold, setThreshold] = useState(68);

        const totals = useMemo(() => {
          const total = candidates.length;
          const passed = candidates.filter((c) => c.status === "PASSED" || c.status === "LMS_GRANTED").length;
          const lms = candidates.filter((c) => c.status === "LMS_GRANTED").length;
          const started = candidates.filter((c) => c.status === "STARTED").length;
          const completed = candidates.filter((c) => c.status === "COMPLETED").length;
          const notPassed = candidates.filter((c) => c.status === "NOT_PASSED").length;
          const avg = Math.round((candidates.reduce((s, c) => s + c.finalScore, 0) / Math.max(1, total)) * 10) / 10;
          return { total, passed, lms, started, completed, notPassed, avg };
        }, [candidates]);

        const filtered = useMemo(() => {
          const qq = q.trim().toLowerCase();
          return candidates.filter((c) => {
            if (status !== "ALL" && c.status !== status) return false;
            if (c.finalScore < minScore || c.finalScore > maxScore) return false;
            if (!qq) return true;
            return (
              c.id.toLowerCase().includes(qq) ||
              c.status.toLowerCase().includes(qq)
            );
          });
        }, [candidates, q, status, minScore, maxScore]);

        const histogram = useMemo(() => bucketize(filtered.map((c) => c.finalScore), 5), [filtered]);
        const daily = useMemo(() => groupByDay(filtered), [filtered]);

        const demoRecompute = () => {
          const wSum = knowledgeW + voiceW + discW;
          const wK = knowledgeW / wSum;
          const wV = voiceW / wSum;
          const wD = discW / wSum;

          setCandidates((prev) =>
            prev.map((c) => {
              const finalScore = Math.round(clamp(wK * c.knowledge + wV * c.voice + wD * c.disc, 0, 100));
              const decision = finalScore >= threshold ? "PASSED" : "NOT_PASSED";
              const st = c.status === "LMS_GRANTED" ? "LMS_GRANTED" : decision;
              return { ...c, finalScore, status: st };
            })
          );
        };

        const regen = () => {
          setCandidates(generateMockCandidates(120, 21, seed));
        };

        const doLogin = () => {
          if (!pwd.trim()) return;
          setAuthed(true);
          if (remember) {
            try {
              localStorage.setItem("hf_demo_authed", "1");
            } catch {}
          }
        };

        React.useEffect(() => {
          try {
            if (localStorage.getItem("hf_demo_authed") === "1") setAuthed(true);
          } catch {}
        }, []);

        if (!authed) {
          return (
            <div className="min-h-screen bg-background flex items-center justify-center p-6">
              <Card className="w-full max-w-md shadow-lg rounded-2xl">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><Lock className="h-5 w-5" /> Admin Access</CardTitle>
                  <CardDescription>Frontend-only demo (no backend). Any password works.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Password</Label>
                    <Input type="password" value={pwd} onChange={(e) => setPwd(e.target.value)} placeholder="Enter demo password" />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Switch checked={remember} onCheckedChange={setRemember} />
                      <span className="text-sm text-muted-foreground">Remember me</span>
                    </div>
                    <Button onClick={doLogin} disabled={!pwd.trim()}>Login</Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          );
        }

        return (
          <div className="min-h-screen bg-background">
            <div className="sticky top-0 z-20 border-b bg-background/80 backdrop-blur">
              <div className="mx-auto max-w-6xl px-4 py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <div className="h-9 w-9 rounded-xl bg-muted flex items-center justify-center">
                    <Users className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-lg font-semibold leading-tight">Hiring Funnel 2.0</div>
                    <div className="text-sm text-muted-foreground">Admin Dashboard (demo)</div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="h-4 w-4 text-muted-foreground absolute left-2 top-1/2 -translate-y-1/2" />
                    <Input className="pl-8 w-64" placeholder="Search by id or status…" value={q} onChange={(e) => setQ(e.target.value)} />
                  </div>

                  <Select value={status} onValueChange={(v) => setStatus(v)}>
                    <SelectTrigger className="w-44"><SelectValue placeholder="Status" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All statuses</SelectItem>
                      <SelectItem value="STARTED">Started</SelectItem>
                      <SelectItem value="COMPLETED">Completed</SelectItem>
                      <SelectItem value="PASSED">Passed</SelectItem>
                      <SelectItem value="NOT_PASSED">Not passed</SelectItem>
                      <SelectItem value="LMS_GRANTED">LMS granted</SelectItem>
                    </SelectContent>
                  </Select>

                  <Button variant="outline" onClick={regen} className="gap-2"><RefreshCw className="h-4 w-4" />Regenerate</Button>
                  <Button
                    variant="outline"
                    onClick={() => exportCSV(filtered.map(c => ({
                      id: c.id,
                      createdAt: c.createdAt,
                      status: c.status,
                      finalScore: c.finalScore,
                      knowledge: c.knowledge,
                      voice: c.voice,
                      disc: c.disc,
                    })), "hiring-funnel-candidates-demo.csv")}
                    className="gap-2"
                  >
                    <Download className="h-4 w-4" />Export CSV
                  </Button>
                </div>
              </div>
            </div>

            <div className="mx-auto max-w-6xl px-4 py-6 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <Card className="rounded-2xl">
                  <CardHeader className="pb-2"><CardDescription>Total candidates</CardDescription></CardHeader>
                  <CardContent><div className="text-2xl font-semibold">{totals.total}</div></CardContent>
                </Card>
                <Card className="rounded-2xl">
                  <CardHeader className="pb-2"><CardDescription>Avg score</CardDescription></CardHeader>
                  <CardContent><div className="text-2xl font-semibold">{totals.avg}</div></CardContent>
                </Card>
                <Card className="rounded-2xl">
                  <CardHeader className="pb-2"><CardDescription>Passed</CardDescription></CardHeader>
                  <CardContent><div className="text-2xl font-semibold">{totals.passed}</div></CardContent>
                </Card>
                <Card className="rounded-2xl">
                  <CardHeader className="pb-2"><CardDescription>Not passed</CardDescription></CardHeader>
                  <CardContent><div className="text-2xl font-semibold">{totals.notPassed}</div></CardContent>
                </Card>
                <Card className="rounded-2xl">
                  <CardHeader className="pb-2"><CardDescription>LMS granted</CardDescription></CardHeader>
                  <CardContent><div className="text-2xl font-semibold">{totals.lms}</div></CardContent>
                </Card>
              </div>

              <Tabs defaultValue="quality" className="w-full">
                <TabsList className="rounded-2xl">
                  <TabsTrigger value="quality">Quality</TabsTrigger>
                  <TabsTrigger value="candidates">Candidates</TabsTrigger>
                  <TabsTrigger value="settings" className="gap-2"><Settings className="h-4 w-4" />Settings</TabsTrigger>
                </TabsList>

                <TabsContent value="quality" className="mt-4 space-y-4">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <Card className="rounded-2xl">
                      <CardHeader>
                        <CardTitle>Score distribution</CardTitle>
                        <CardDescription>Histogram for filtered cohort</CardDescription>
                      </CardHeader>
                      <CardContent className="h-72">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={histogram}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="bucket" tick={{ fontSize: 11 }} interval={3} />
                            <YAxis allowDecimals={false} />
                            <Tooltip />
                            <Bar dataKey="count" />
                          </BarChart>
                        </ResponsiveContainer>
                      </CardContent>
                    </Card>

                    <Card className="rounded-2xl">
                      <CardHeader>
                        <CardTitle>Trend</CardTitle>
                        <CardDescription>Daily average score & pass rate</CardDescription>
                      </CardHeader>
                      <CardContent className="h-72">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={daily}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                            <YAxis yAxisId="left" domain={[0, 100]} />
                            <YAxis yAxisId="right" orientation="right" domain={[0, 100]} />
                            <Tooltip />
                            <Line yAxisId="left" type="monotone" dataKey="avgScore" strokeWidth={2} dot={false} />
                            <Line yAxisId="right" type="monotone" dataKey="passRate" strokeWidth={2} dot={false} />
                          </LineChart>
                        </ResponsiveContainer>
                      </CardContent>
                    </Card>
                  </div>

                  <Card className="rounded-2xl">
                    <CardHeader>
                      <CardTitle>Filter</CardTitle>
                      <CardDescription>Score range</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                        <div className="space-y-1">
                          <Label>Min score</Label>
                          <Input type="number" value={minScore} onChange={(e) => setMinScore(clamp(Number(e.target.value || 0), 0, 100))} />
                        </div>
                        <div className="space-y-1">
                          <Label>Max score</Label>
                          <Input type="number" value={maxScore} onChange={(e) => setMaxScore(clamp(Number(e.target.value || 100), 0, 100))} />
                        </div>
                        <div className="space-y-1">
                          <Label>Demo seed</Label>
                          <Input type="number" value={seed} onChange={(e) => setSeed(Number(e.target.value || 42))} />
                          <div className="text-xs text-muted-foreground">Change seed → Regenerate to show a different cohort.</div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="candidates" className="mt-4 space-y-4">
                  <Card className="rounded-2xl">
                    <CardHeader>
                      <CardTitle>Candidates</CardTitle>
                      <CardDescription>{filtered.length} shown (filtered)</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="overflow-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="text-left text-muted-foreground border-b">
                              <th className="py-2 pr-4">Created</th>
                              <th className="py-2 pr-4">Candidate</th>
                              <th className="py-2 pr-4">Status</th>
                              <th className="py-2 pr-4">Final</th>
                              <th className="py-2 pr-4">Knowledge</th>
                              <th className="py-2 pr-4">Voice</th>
                              <th className="py-2 pr-4">DISC</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filtered.slice(0, 50).map((c) => (
                              <tr
                                key={c.id}
                                className="border-b hover:bg-muted/50 cursor-pointer"
                                onClick={() => setSelected(c)}
                              >
                                <td className="py-2 pr-4 whitespace-nowrap">{formatDateTime(c.createdAt)}</td>
                                <td className="py-2 pr-4 font-medium">{c.id}</td>
                                <td className="py-2 pr-4">{statusBadge(c.status)}</td>
                                <td className="py-2 pr-4"><span className="font-semibold">{c.finalScore}</span></td>
                                <td className="py-2 pr-4">{c.knowledge}</td>
                                <td className="py-2 pr-4">{c.voice}</td>
                                <td className="py-2 pr-4">{c.disc}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <div className="mt-3 text-xs text-muted-foreground">Showing first 50 rows (demo). Use search & filters to narrow.</div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="settings" className="mt-4 space-y-4">
                  <Card className="rounded-2xl">
                    <CardHeader>
                      <CardTitle>Scoring settings (demo)</CardTitle>
                      <CardDescription>
                        This panel demonstrates what Head of Sales changes: weights and pass threshold.
                        In this demo it recomputes scores locally.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <Label>Knowledge weight</Label>
                            <span className="text-sm text-muted-foreground">{knowledgeW}%</span>
                          </div>
                          <Slider value={[knowledgeW]} onValueChange={(v) => setKnowledgeW(v[0])} min={0} max={100} step={1} />
                        </div>

                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <Label>Voice weight</Label>
                            <span className="text-sm text-muted-foreground">{voiceW}%</span>
                          </div>
                          <Slider value={[voiceW]} onValueChange={(v) => setVoiceW(v[0])} min={0} max={100} step={1} />
                        </div>

                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <Label>DISC weight</Label>
                            <span className="text-sm text-muted-foreground">{discW}%</span>
                          </div>
                          <Slider value={[discW]} onValueChange={(v) => setDiscW(v[0])} min={0} max={100} step={1} />
                        </div>

                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <Label>Pass threshold</Label>
                            <span className="text-sm text-muted-foreground">{threshold}</span>
                          </div>
                          <Slider value={[threshold]} onValueChange={(v) => setThreshold(v[0])} min={0} max={100} step={1} />
                        </div>
                      </div>

                      <Separator />

                      <div className="flex flex-wrap gap-2">
                        <Button onClick={demoRecompute} className="gap-2">
                          Apply settings (demo)
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => {
                            setKnowledgeW(45);
                            setVoiceW(35);
                            setDiscW(20);
                            setThreshold(68);
                          }}
                        >
                          Reset to baseline
                        </Button>
                      </div>

                      <div className="text-sm text-muted-foreground">
                        <span className="font-medium text-foreground">Note:</span> In the real product, changes create a versioned config and impact future decisions.
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </div>

            <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
              <DialogContent className="max-w-2xl rounded-2xl">
                {selected && (
                  <>
                    <DialogHeader>
                      <DialogTitle>Candidate {selected.id}</DialogTitle>
                      <DialogDescription>
                        Created {formatDateTime(selected.createdAt)} · {statusBadge(selected.status)}
                      </DialogDescription>
                    </DialogHeader>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <Card className="rounded-2xl">
                        <CardHeader className="pb-2"><CardDescription>Final score</CardDescription></CardHeader>
                        <CardContent><div className="text-2xl font-semibold">{selected.finalScore}</div></CardContent>
                      </Card>
                      <Card className="rounded-2xl">
                        <CardHeader className="pb-2"><CardDescription>Knowledge</CardDescription></CardHeader>
                        <CardContent><div className="text-2xl font-semibold">{selected.knowledge}</div></CardContent>
                      </Card>
                      <Card className="rounded-2xl">
                        <CardHeader className="pb-2"><CardDescription>Voice</CardDescription></CardHeader>
                        <CardContent><div className="text-2xl font-semibold">{selected.voice}</div></CardContent>
                      </Card>
                    </div>

                    <Card className="rounded-2xl">
                      <CardHeader>
                        <CardTitle>Voice metrics</CardTitle>
                        <CardDescription>Numeric metrics only (no audio stored)</CardDescription>
                      </CardHeader>
                      <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <div className="text-xs text-muted-foreground">Confidence</div>
                          <div className="text-lg font-semibold">{pct(selected.voiceMeta.confidence, 0)}</div>
                        </div>
                        <div>
                          <div className="text-xs text-muted-foreground">Tone</div>
                          <div className="text-lg font-semibold">{selected.voiceMeta.tone.toFixed(1)} / 10</div>
                        </div>
                        <div>
                          <div className="text-xs text-muted-foreground">Speech rate</div>
                          <div className="text-lg font-semibold">{selected.voiceMeta.wpm} wpm</div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="rounded-2xl">
                      <CardHeader>
                        <CardTitle>DISC metrics</CardTitle>
                        <CardDescription>Simple view for demo</CardDescription>
                      </CardHeader>
                      <CardContent className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                        <div>
                          <div className="text-xs text-muted-foreground">D</div>
                          <div className="text-lg font-semibold">{selected.discMeta.d}%</div>
                        </div>
                        <div>
                          <div className="text-xs text-muted-foreground">I</div>
                          <div className="text-lg font-semibold">{selected.discMeta.i}%</div>
                        </div>
                        <div>
                          <div className="text-xs text-muted-foreground">D+I</div>
                          <div className="text-lg font-semibold">{selected.discMeta.di}</div>
                        </div>
                        <div>
                          <div className="text-xs text-muted-foreground">DISC score</div>
                          <div className="text-lg font-semibold">{selected.disc}</div>
                        </div>
                      </CardContent>
                    </Card>

                    {selected.lmsLink && (
                      <Card className="rounded-2xl">
                        <CardHeader>
                          <CardTitle>LMS Link</CardTitle>
                          <CardDescription>Shown only if status is LMS granted</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <a className="text-sm underline" href={selected.lmsLink} target="_blank" rel="noreferrer">
                            {selected.lmsLink}
                          </a>
                        </CardContent>
                      </Card>
                    )}

                    <div className="flex justify-end gap-2">
                      <Button variant="outline" onClick={() => setSelected(null)}>Close</Button>
                    </div>
                  </>
                )}
              </DialogContent>
            </Dialog>

            <footer className="mx-auto max-w-6xl px-4 py-10 text-xs text-muted-foreground">
              Demo-only UI to show stakeholders. No backend, no data persistence.
            </footer>
          </div>
        );
      }
