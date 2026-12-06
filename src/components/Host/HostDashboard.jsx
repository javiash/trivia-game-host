import { QuestionPanel } from "./QuestionPanel";
import { PlayersList } from "./PlayersList";
import { Ranking } from "./Ranking";

export function HostDashboard() {
  return (
    <div className="party-bg p-4">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 space-y-4">
            <QuestionPanel />
          </div>

          <div className="lg:col-span-1 space-y-4">
            <div className="party-card p-6">
              <PlayersList />
            </div>

            <div className="party-card p-6">
              <Ranking />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
