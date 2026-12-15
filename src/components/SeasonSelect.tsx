import { leagueSeasons } from "@/data/matches";

const SeasonSelect = ({ value, onChange, includeAll = false, includeOther = false }: {
  value: string;
  onChange: (season: string) => void;
  includeAll?: boolean;
  includeOther?: boolean;
}) => (
  <div className="flex flex-wrap items-center gap-3">
    <label htmlFor="season" className="font-medium">{includeOther ? "Tekmovanje" : "Sezona"}</label>
    <select id="season" value={value} onChange={event => onChange(event.target.value)} className="max-w-full rounded-md border border-border bg-background px-3 py-2 text-foreground">
      {includeAll && <option value="all">Vse</option>}
      {leagueSeasons.map(({ season, group }) => <option key={season} value={season}>{season} · Liga {group}</option>)}
      {includeOther && <option value="other">Ostalo</option>}
    </select>
  </div>
);

export default SeasonSelect;
