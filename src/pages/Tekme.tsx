import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { Calendar, MapPin, Trophy, ChevronDown, ChevronUp } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { playedMatches, upcomingMatches, pendingMatches, leagueSources, leagueSeasons, activeSeason, type PlayedMatch, type UpcomingMatch } from "@/data/matches";
import StandingsTable from "@/components/StandingsTable";
import SeasonSelect from "@/components/SeasonSelect";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { groupMatchesByCompetition, isClubMatch, matchesScope, normalizeClub } from "@/lib/football-results";
import MatchTeamDetails from "@/components/MatchTeamDetails";

const MatchCard = ({ match, awaitingResult = false }: { match: PlayedMatch | UpcomingMatch; awaitingResult?: boolean }) => {
  const isPlayed = "homeScore" in match;
  const [expanded, setExpanded] = useState(false);

  const isLisjakiHome = match.home === "Lisjaki Naklo";
  const lisjakiWon = isPlayed && (
    (isLisjakiHome && match.homeScore > match.awayScore) ||
    (!isLisjakiHome && match.awayScore > match.homeScore)
  );
  const isDraw = isPlayed && match.homeScore === match.awayScore;

  const canExpand = isPlayed && Boolean(match.details);
  const MatchRow = canExpand ? "button" : "div";

  return (
    <Card id={`tekma-${match.id}`} className="scroll-mt-20 rounded-none border-0 bg-transparent shadow-none">
      <CardContent className="p-0">
        <MatchRow
          {...(canExpand ? {
            type: "button" as const,
            onClick: () => setExpanded(value => !value),
            "aria-expanded": expanded,
            "aria-controls": `tekma-${match.id}-details`,
          } : {})}
          className={`block w-full p-3 text-left sm:px-4 ${canExpand ? "cursor-pointer transition-colors hover:bg-secondary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary" : ""}`}
        >
          <span className="grid h-32 grid-cols-[minmax(0,1fr)_auto] grid-rows-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 sm:h-28 md:h-16 md:grid-cols-[10rem_minmax(0,1fr)_10rem] md:grid-rows-2 md:gap-x-5">
            <span className="col-start-1 row-start-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-muted-foreground text-xs">
              <Calendar size={14} className="shrink-0" />
              <span>{match.date}</span>
              {"time" in match && match.time && <span>• {match.time}</span>}
            </span>
            {isPlayed && (
              <span className={`col-start-2 row-start-1 justify-self-end rounded-full px-2.5 py-0.5 text-xs font-medium md:col-start-3 ${
                lisjakiWon ? "bg-green-100 text-green-700" : isDraw ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-700"
              }`}>
                {lisjakiWon ? "Zmaga" : isDraw ? "Neodločeno" : "Poraz"}
              </span>
            )}
            {awaitingResult && (
              <span className="col-start-2 row-start-1 justify-self-end rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-muted-foreground md:col-start-3">
                Čakamo na rezultat
              </span>
            )}
            <span className="col-span-2 row-start-2 grid min-w-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 py-1 md:col-span-1 md:col-start-2 md:row-span-2 md:row-start-1 md:gap-4">
              <span className={`min-w-0 break-words text-right font-bold text-sm sm:text-base ${match.home === "Lisjaki Naklo" ? "text-primary" : "text-foreground"}`}>
                {match.home}
              </span>

              <span className="min-w-[4.5rem] rounded-md bg-secondary px-2 py-1 text-center">
                {isPlayed ? (
                  <span className="flex items-center justify-center gap-1.5 font-numeric text-xl font-semibold leading-7 tabular-nums">
                    <span className={match.home === "Lisjaki Naklo" ? "text-primary" : "text-foreground"}>
                      {match.homeScore}
                    </span>
                    <span className="text-muted-foreground">:</span>
                    <span className={match.away === "Lisjaki Naklo" ? "text-primary" : "text-foreground"}>
                      {match.awayScore}
                    </span>
                  </span>
                ) : (
                  <span className="text-muted-foreground font-medium leading-7">vs</span>
                )}
              </span>

              <span className={`min-w-0 break-words text-left font-bold text-sm sm:text-base ${match.away === "Lisjaki Naklo" ? "text-primary" : "text-foreground"}`}>
                {match.away}
              </span>
            </span>

            <span className="col-start-1 row-start-3 flex min-w-0 items-center gap-1.5 text-muted-foreground text-xs md:row-start-2">
              <MapPin size={13} className="shrink-0" />
              <span>{match.location}</span>
            </span>

            {canExpand && (
              <span className="col-start-2 row-start-3 flex items-center justify-end text-muted-foreground md:col-start-3 md:row-start-2">
                {expanded ? <ChevronUp size={18} aria-hidden="true" /> : <ChevronDown size={18} aria-hidden="true" />}
              </span>
            )}
          </span>
        </MatchRow>

        {isPlayed && match.details && (
          <div id={`tekma-${match.id}-details`} hidden={!expanded} className="border-t border-border px-3 pb-3 pt-4 sm:px-4">
            <div className="flex gap-4 sm:gap-6">
              <MatchTeamDetails name={match.home} details={match.details.home} />
              <div className="w-px bg-border shrink-0" />
              <MatchTeamDetails name={match.away} details={match.details.away} />
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

const CompetitionMatches = ({ fixtures, pending, results }: {
  fixtures: UpcomingMatch[];
  pending: UpcomingMatch[];
  results: PlayedMatch[];
}) => {
  const pendingIds = new Set(pending.map(match => match.id));
  const groups = groupMatchesByCompetition([...fixtures, ...pending, ...results]);

  return (
    <div className="container mx-auto space-y-4 px-4 pb-8 pt-4 md:space-y-6">
      {groups.map(({ competition, matches }) => {
        const groupId = `competition-${competition}-${matches[0].id}`;
        const isOther = competition === "other";
        const league = leagueSeasons.find(({ season }) => season === competition);
        return (
          <section key={groupId} aria-labelledby={groupId} className="overflow-hidden rounded-xl border border-border bg-card">
            <header className="flex items-center gap-3 border-b border-border bg-secondary/60 px-3 py-2.5 sm:px-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-background text-primary">
                <Trophy aria-hidden="true" size={18} />
              </span>
              <div>
                <h2 id={groupId} className="text-sm font-bold sm:text-base">
                  {isOther ? "Ostalo" : "Liga malega nogometa"}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {isOther ? "Veliki nogomet" : league ? `${competition} · Liga ${league.group}` : competition}
                </p>
              </div>
            </header>
            <div className="divide-y divide-border/50">
              {matches.map(match => <MatchCard key={match.id} match={match} awaitingResult={pendingIds.has(match.id)} />)}
            </div>
          </section>
        );
      })}
    </div>
  );
};

const Tekme = () => {
  const [params, setParams] = useSearchParams();
  const { hash } = useLocation();
  const requestedSeason = params.get("season");
  const selectedSeason = requestedSeason && Object.prototype.hasOwnProperty.call(leagueSources, requestedSeason) ? requestedSeason : undefined;
  const season = selectedSeason ?? activeSeason;
  const view = params.get("view");
  const tab = view === "standings" ? "standings" : "matches";
  const scope = view === "all" || view === "other" ? view : selectedSeason ?? (tab === "standings" ? activeSeason : "all");
  const isLeagueSeason = scope === season;
  const selectCompetition = (value: string) => setParams(previous => {
    const next = new URLSearchParams(previous);
    if (value === "other" || value === "all") {
      next.set("view", value);
      next.delete("club");
    } else {
      next.set("season", value);
      if (!isLeagueSeason) next.set("view", "matches");
    }
    return next;
  });
  const selectTab = (value: string) => setParams(previous => {
    const next = new URLSearchParams(previous);
    next.set("view", value);
    return next;
  });
  const requestedClub = params.get("club");
  const inCategory = (match: PlayedMatch | UpcomingMatch) => matchesScope(match, scope);
  const categoryMatches = [...playedMatches, ...upcomingMatches, ...pendingMatches].filter(inCategory);
  const clubs = [...new Set(categoryMatches.flatMap(match => [match.home, match.away]))];
  const club = requestedClub ? clubs.find(name => normalizeClub(name) === normalizeClub(requestedClub)) ?? requestedClub : undefined;
  const matchesFilter = (match: PlayedMatch | UpcomingMatch) => inCategory(match) && (!club || isClubMatch(match, club));
  const results = playedMatches.filter(matchesFilter);
  const fixtures = upcomingMatches.filter(matchesFilter);
  const pending = pendingMatches.filter(matchesFilter);
  const emptyResultsMessage = club ? "Ni zabeleženih tekem proti temu klubu." : "Ni odigranih tekem.";
  useEffect(() => {
    if (tab === "standings") return;
    const target = /^#tekma-\d+$/.test(hash) ? hash.slice(1) : undefined;
    if (!target) {
      window.scrollTo(0, 0);
      return;
    }
    const frame = requestAnimationFrame(() => document.getElementById(target)?.scrollIntoView({ block: "start" }));
    return () => cancelAnimationFrame(frame);
  }, [hash, tab, scope, club]);
  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="pt-14 md:pt-16">
        <section className="editorial-banner pt-6 md:pt-8">
          <div className="container mx-auto px-4">
            <h1 className="text-3xl md:text-4xl font-bold text-secondary-foreground mb-2">
              Tekme in lestvica
            </h1>
            <p className="text-muted-foreground">
              {scope === "other" ? "Veliki nogomet" : scope === "all" ? "Vse tekme" : "Liga malega nogometa"}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <SeasonSelect value={scope} onChange={selectCompetition} includeAll includeOther />
              {isLeagueSeason && <a href={leagueSources[season]} target="_blank" rel="noopener noreferrer" className="text-sm text-primary underline">Vir: Športna zveza Radovljica</a>}
            </div>
          </div>
        </section>

        <Tabs value={tab} onValueChange={selectTab} className="bg-background">
          <div className="container mx-auto px-4">
            <TabsList aria-label="Tekme in lestvica" className="h-11 gap-6 rounded-none bg-transparent p-0">
              <TabsTrigger value="matches" className="h-11 rounded-none border-b-2 border-transparent px-1 py-2 data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:shadow-none">Tekme</TabsTrigger>
              <TabsTrigger value="standings" className="h-11 rounded-none border-b-2 border-transparent px-1 py-2 data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:shadow-none">Lestvica</TabsTrigger>
            </TabsList>
          </div>
          <TabsContent value="standings" className="[&>section]:pt-4"><StandingsTable season={season} showSeasonLink={false} /></TabsContent>
          <TabsContent value="matches" className="[&>section]:pt-4">
            {club && <div id="club-matches" className="container mx-auto px-4 pt-6 scroll-mt-24">
              <div className="flex flex-wrap items-center gap-3 rounded-md border border-border bg-secondary px-4 py-3">
                <p className="font-medium">Tekme Lisjakov proti {club}</p>
                <Link to={`?${new URLSearchParams({ season, view: isLeagueSeason ? "matches" : scope })}`} className="text-sm text-primary underline">Vse tekme</Link>
              </div>
            </div>}
            {scope === "all" ? (
              fixtures.length + pending.length + results.length > 0
                ? <CompetitionMatches fixtures={fixtures} pending={pending} results={results} />
                : <p className="container mx-auto px-4 py-6 text-muted-foreground">{emptyResultsMessage}</p>
            ) : <>
              {(!isLeagueSeason || season === activeSeason) && fixtures.length > 0 && (
                <section className="py-6 md:py-8">
                  <div className="container mx-auto px-4">
                    <div className="flex items-center gap-3 mb-4">
                      <Calendar className="text-primary" size={28} />
                      <h2 className="text-2xl md:text-3xl font-bold text-foreground">
                        Prihajajoče Tekme
                      </h2>
                    </div>
                    <div className="divide-y divide-border/50 overflow-hidden rounded-xl bg-card">
                      {fixtures.map((match) => (
                        <MatchCard key={match.id} match={match} />
                      ))}
                    </div>
                  </div>
                </section>
              )}

              {pending.length > 0 && (
                <section className="py-6 md:py-8">
                  <div className="container mx-auto px-4">
                    <h2 className="mb-3 text-2xl font-bold">Čakamo na rezultat</h2>
                    {isLeagueSeason && <p className="mb-6 text-muted-foreground">Rezultat še ni objavljen pri organizatorju lige.</p>}
                    <div className="divide-y divide-border/50 overflow-hidden rounded-xl bg-card">{pending.map((match) => <MatchCard key={match.id} match={match} />)}</div>
                  </div>
                </section>
              )}

              <section className="py-6 md:py-8 bg-secondary">
                <div className="container mx-auto px-4">
                  <div className="flex items-center gap-3 mb-4">
                    <Trophy className="text-primary" size={28} />
                    <h2 className="text-2xl md:text-3xl font-bold text-foreground">
                      Odigrane Tekme
                    </h2>
                  </div>
                  {results.length === 0 && <p className="text-muted-foreground">{emptyResultsMessage}</p>}
                  <div className="divide-y divide-border/50 overflow-hidden rounded-xl bg-card">
                    {results.map((match) => (
                      <MatchCard key={match.id} match={match} />
                    ))}
                  </div>
                </div>
              </section>
            </>}
          </TabsContent>
        </Tabs>
      </main>

      <Footer />
    </div>
  );
};

export default Tekme;
