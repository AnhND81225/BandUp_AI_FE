import { useState } from "react";
import { AppShell } from "../../components/layout/AppShell";
import { useAppStore } from "../../store/useAppStore";
import { AppRoute } from "../../types/bandup";

interface SkillNode {
  id: string;
  tierLabel: string;
  title: string;
  statusText: string;
  status: "mastered" | "active" | "locked";
  icon: string;
  evidence: string;
  actionLabel?: string;
  actionRoute?: AppRoute;
}

const SKILL_NODES: SkillNode[] = [
  {
    id: "tier-1",
    tierLabel: "Tier 1 · Mastered",
    title: "Clear Essay Structure",
    statusText: "100% complete",
    status: "mastered",
    icon: "check_circle",
    evidence:
      "Evidence: 4/4 Task 2 essays included a clear position statement and topic sentences.",
    actionLabel: "Review in Writing Studio",
    actionRoute: "writing-studio",
  },
  {
    id: "tier-2",
    tierLabel: "Tier 2 · Active",
    title: "Natural Concession Clauses",
    statusText: "72% complete · +0.5 Est. Band",
    status: "active",
    icon: "bolt",
    evidence:
      "Evidence: Reduced mechanical linkers from 5 per essay to 2; 1 more drill to unlock Tier 3.",
    actionLabel: "Start 15-min Drill",
    actionRoute: "learning-session",
  },
  {
    id: "tier-3",
    tierLabel: "Tier 3 · Band 7.5+",
    title: "Nuanced Counter-Arguments",
    statusText: "Unlocks next",
    status: "locked",
    icon: "lock",
    evidence: "Unlocks after Natural Concession Clauses reaches 90% accuracy.",
  },
];

export function SkillTreeView() {
  const { profile, updateProfile, navigate, coachOpen, setCoachOpen } = useAppStore();
  const [selectedNodeId, setSelectedNodeId] = useState<string>("tier-2");
  const [editingOfficial, setEditingOfficial] = useState(false);
  const [officialInput, setOfficialInput] = useState(
    profile.officialScore === "None recorded" ? "" : profile.officialScore
  );

  const selectedNode =
    SKILL_NODES.find((n) => n.id === selectedNodeId) ?? SKILL_NODES[1];

  const targetNum = parseFloat(profile.targetBand.replace(/[^0-9.]/g, "")) || 7.5;
  const bandCards = [
    {
      label: "Listening (Est.)",
      score: 7.0,
      tone: "text-on-success-container",
      scoreCls: "text-on-surface",
      route: "listening-studio" as AppRoute,
    },
    {
      label: "Reading (Est.)",
      score: 7.0,
      tone: "text-on-success-container",
      scoreCls: "text-on-surface",
      route: "reading-studio" as AppRoute,
    },
    {
      label: "Writing (Est.)",
      score: 6.0,
      tone: "text-on-warning-container",
      scoreCls: "text-on-warning-container",
      route: "writing-studio" as AppRoute,
    },
    {
      label: "Speaking (Est.)",
      score: 6.5,
      tone: "text-primary",
      scoreCls: "text-on-surface",
      route: "speaking-studio" as AppRoute,
    },
  ];

  const handleSaveOfficial = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = officialInput.trim();
    // Account changes are saved by the versioned Settings form.
    updateProfile({ officialScore: trimmed || "None recorded" });
    navigate("settings");
  };

  return (
    <AppShell
      coachContext="Skill Tree"
      coachInsightTitle={`Closing your ${profile.targetBand} gap`}
      coachInsightBody="Listening and Reading are already within 0.5 of your goal. Completing Tier 2 Natural Concession Clauses will lift your overall estimated band from 6.5 to 7.0."
      coachPlaceholder="e.g., How is Est. Band calculated?"
      coachInputLabel="Ask about your progress"
      coachQuickActions={[
        {
          label: "Inspect recurring errors in Mistake DNA",
          icon: "biotech",
          onClick: () => navigate("mistake-dna"),
        },
        {
          label: "Continue Tier 2 Concession Clauses drill",
          icon: "bolt",
          onClick: () => navigate("learning-session"),
        },
      ]}
    >
      {/* Page Header + Official vs Estimated Distinction */}
      <section className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-md">
        <div className="flex flex-col gap-xs">
          <div className="flex flex-wrap items-center gap-sm">
            <span className="inline-flex items-center px-md py-xs rounded-full bg-primary-container text-on-primary-container font-label text-label-sm tabular-nums">
              Estimated Practice Band: {profile.estimatedBand}
            </span>
            <button
              type="button"
              onClick={() => setEditingOfficial((prev) => !prev)}
              className="inline-flex items-center gap-xs px-md py-xs rounded-full bg-surface border border-border font-label text-label-sm text-on-surface-secondary hover:border-primary hover:text-on-surface transition-colors duration-150"
            >
              <span>Official IELTS Result: {profile.officialScore}</span>
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                edit
              </span>
            </button>
            <button
              type="button"
              onClick={() => navigate("mistake-dna")}
              className="font-label text-label-sm text-primary hover:underline whitespace-nowrap"
            >
              View Mistake DNA →
            </button>
          </div>

          {editingOfficial ? (
            <form
              onSubmit={handleSaveOfficial}
              className="mt-xs flex flex-wrap items-center gap-sm p-sm rounded-md bg-surface border border-border w-fit"
            >
              <label htmlFor="official-score-input" className="font-label text-label-sm text-on-surface-secondary">
                Official Band:
              </label>
              <input
                id="official-score-input"
                type="text"
                value={officialInput}
                onChange={(e) => setOfficialInput(e.target.value)}
                placeholder="e.g., Band 6.5 (Oct 2026)"
                className="rounded border border-border bg-background px-sm py-xs font-body text-body-sm text-on-surface focus:border-primary focus:outline-none"
              />
              <button
                type="submit"
                className="px-md py-xs rounded bg-primary text-on-primary font-label text-label-sm whitespace-nowrap"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setEditingOfficial(false)}
                className="px-sm py-xs rounded border border-border text-on-surface-secondary font-label text-label-sm"
              >
                Cancel
              </button>
            </form>
          ) : null}

          <h1 className="font-headline text-headline-lg text-on-surface text-balance">
            Skill Tree &amp; Progress
          </h1>
          <p className="font-body text-body-md text-on-surface-secondary text-pretty max-w-prose">
            Track how individual sub-skills unlock your {profile.targetBand} target. Estimates reflect recent practice performance, not official test scores.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCoachOpen(!coachOpen)}
          aria-expanded={coachOpen}
          className="hidden lg:inline-flex items-center gap-sm px-lg py-sm rounded bg-ai-container text-on-ai-container font-label text-label-lg hover:opacity-90 shrink-0 whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            auto_awesome
          </span>
          <span>AI Coach</span>
        </button>
      </section>

      {/* IELTS Band Gap Estimates */}
      <section className="grid grid-cols-2 xl:grid-cols-4 gap-md">
        {bandCards.map((card) => {
          const gap = (card.score - targetNum).toFixed(1);
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => navigate(card.route)}
              className="text-left bg-surface border border-border rounded-lg p-lg shadow-sm flex flex-col gap-xs hover:border-primary transition-colors duration-150"
            >
              <span className="font-label text-label-sm text-on-surface-secondary">
                {card.label}
              </span>
              <div className="flex items-baseline justify-between gap-sm">
                <span className={`font-headline text-headline-md tabular-nums ${card.scoreCls}`}>
                  {card.score.toFixed(1)}
                </span>
                <span className={`font-label text-label-sm tabular-nums ${card.tone}`}>
                  {Number(gap) >= 0 ? `+${gap} vs goal` : `${gap} gap`}
                </span>
              </div>
            </button>
          );
        })}
      </section>

      {/* Visual Connected Skill Tree */}
      <section className="bg-surface border border-border rounded-lg p-xl shadow-sm flex flex-col gap-xl">
        <div className="flex flex-wrap items-center justify-between gap-md">
          <div className="flex flex-col gap-xs">
            <h2 className="font-title text-title-lg text-on-surface">
              Writing &amp; Coherence Mastery Path
            </h2>
            <p className="font-body text-body-sm text-on-surface-secondary">
              Click any node to inspect evidence of improvement
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-md">
            <span className="inline-flex items-center gap-xs font-label text-label-sm text-on-success-container">
              <span className="w-2.5 h-2.5 rounded-full bg-success" /> Mastered
            </span>
            <span className="inline-flex items-center gap-xs font-label text-label-sm text-primary">
              <span className="w-2.5 h-2.5 rounded-full bg-primary" /> In Progress
            </span>
            <span className="inline-flex items-center gap-xs font-label text-label-sm text-on-surface-secondary">
              <span className="w-2.5 h-2.5 rounded-full bg-border-strong" /> Next Up
            </span>
          </div>
        </div>

        {/* Connected Node Graph */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-lg items-stretch">
          {SKILL_NODES.map((node) => {
            const isSelected = node.id === selectedNode.id;
            const styleCls =
              node.status === "mastered"
                ? `border-2 border-success bg-success-container ${
                    isSelected ? "ring-2 ring-success/30" : ""
                  }`
                : node.status === "active"
                ? `border-2 border-primary bg-primary-container ${
                    isSelected ? "ring-2 ring-primary/30" : ""
                  }`
                : `border bg-background ${
                    isSelected ? "border-2 border-primary" : "border-border hover:border-border-strong"
                  }`;

            const labelCls =
              node.status === "mastered"
                ? "text-on-success-container"
                : node.status === "active"
                ? "text-on-primary-container"
                : "text-on-surface-secondary";

            const iconCls =
              node.status === "mastered"
                ? "text-on-success-container"
                : node.status === "active"
                ? "text-primary"
                : "text-on-surface-secondary";

            return (
              <button
                key={node.id}
                type="button"
                onClick={() => setSelectedNodeId(node.id)}
                aria-pressed={isSelected}
                className={`text-left p-lg rounded-lg flex flex-col gap-xs transition-all duration-150 ${styleCls}`}
              >
                <div className="flex items-center justify-between gap-sm">
                  <span className={`font-label text-label-sm ${labelCls}`}>
                    {node.tierLabel}
                  </span>
                  <span
                    className={`material-symbols-outlined text-[18px] ${iconCls}`}
                    aria-hidden="true"
                  >
                    {node.icon}
                  </span>
                </div>
                <span className="font-title text-title-md text-on-surface">
                  {node.title}
                </span>
                <span
                  className={`font-body text-body-sm ${
                    node.status === "active"
                      ? "text-on-primary-container"
                      : "text-on-surface-secondary"
                  }`}
                >
                  {node.statusText}
                </span>
              </button>
            );
          })}
        </div>

        {/* Evidence Inspector */}
        <div className="p-md rounded-md bg-background border border-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-md">
          <div className="flex items-center gap-md">
            <span
              className="material-symbols-outlined text-[20px] text-primary shrink-0"
              aria-hidden="true"
            >
              verified
            </span>
            <p className="font-body text-body-sm text-on-surface">
              {selectedNode.evidence}
            </p>
          </div>
          {selectedNode.actionLabel && selectedNode.actionRoute ? (
            <button
              type="button"
              onClick={() => navigate(selectedNode.actionRoute!)}
              className="px-md py-xs rounded bg-primary text-on-primary font-label text-label-md hover:opacity-95 whitespace-nowrap shrink-0"
            >
              {selectedNode.actionLabel}
            </button>
          ) : null}
        </div>
      </section>

      {/* Unlocked Achievements & Milestones */}
      <section className="flex flex-col gap-md">
        <h2 className="font-title text-title-lg text-on-surface">
          Recent Evidence &amp; Milestones
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-lg">
          <button
            type="button"
            onClick={() => navigate("mistake-dna")}
            className="text-left bg-surface border border-border rounded-lg p-lg shadow-sm flex items-start gap-md hover:border-primary transition-colors duration-150"
          >
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-success-container text-on-success-container shrink-0">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                trending_up
              </span>
            </span>
            <div className="flex flex-col gap-xs">
              <span className="font-title text-title-md text-on-surface">
                34% Fewer Recurring Errors
              </span>
              <span className="font-body text-body-sm text-on-surface-secondary">
                Weekly error rate dropped from 18 to 9 slips per 100 words over 3 weeks.
              </span>
            </div>
          </button>
          <button
            type="button"
            onClick={() => navigate("speaking-studio")}
            className="text-left bg-surface border border-border rounded-lg p-lg shadow-sm flex items-start gap-md hover:border-primary transition-colors duration-150"
          >
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-primary-container text-on-primary-container shrink-0">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                mic
              </span>
            </span>
            <div className="flex flex-col gap-xs">
              <span className="font-title text-title-md text-on-surface">
                Full 2-Minute Part 2 Fluency
              </span>
              <span className="font-body text-body-sm text-on-surface-secondary">
                Completed 3 consecutive cue cards at a steady 130+ wpm pace.
              </span>
            </div>
          </button>
        </div>
      </section>
    </AppShell>
  );
}
