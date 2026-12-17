import type { PlayedMatch, UpcomingMatch } from "../data/matches";

export const normalizeClub = (name: string) => name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("sl").replace(/[^a-z0-9]/g, "");
export const isClubMatch = (match: PlayedMatch | UpcomingMatch, club: string) =>
  [match.home, match.away].some(name => normalizeClub(name) === normalizeClub(club));

export function matchesScope(match: PlayedMatch | UpcomingMatch, scope: string) {
  if (scope === "all") return true;
  if (scope === "other") return match.category === "other";
  return match.category !== "other" && match.season === scope;
}

// Keep the full match list chronological; a competition may appear in multiple groups.
export function groupMatchesByCompetition(matches: readonly (PlayedMatch | UpcomingMatch)[]) {
  const sorted = [...matches].sort((a, b) => Date.parse(b.kickoff) - Date.parse(a.kickoff) || b.id - a.id);
  const groups: { competition: string; matches: (PlayedMatch | UpcomingMatch)[] }[] = [];
  for (const match of sorted) {
    const competition = match.category === "other" ? "other" : match.season;
    const previous = groups[groups.length - 1];
    if (previous?.competition === competition) previous.matches.push(match);
    else groups.push({ competition, matches: [match] });
  }
  return groups;
}

export function matchOutcome(match: PlayedMatch) {
  const home = normalizeClub(match.home) === normalizeClub("Lisjaki Naklo");
  const difference = home ? match.homeScore - match.awayScore : match.awayScore - match.homeScore;
  return difference > 0 ? "win" : difference < 0 ? "loss" : "draw";
}

export function recentForm(matches: PlayedMatch[], season: string) {
  return matches.filter(match => match.category !== "other" && match.season === season)
    .sort((a, b) => b.kickoff.localeCompare(a.kickoff) || b.id - a.id)
    .slice(0, 5).reverse();
}

export function matchesURL(season: string, club?: string, matchId?: number, category?: PlayedMatch["category"]) {
  const params = new URLSearchParams({ season, view: category === "other" ? "other" : "matches" });
  if (club && normalizeClub(club) !== normalizeClub("Lisjaki Naklo")) params.set("club", club);
  return `/tekme?${params}${matchId === undefined ? "" : `#tekma-${matchId}`}`;
}
