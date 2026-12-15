import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { Calendar, MapPin, Trophy, ChevronDown, ChevronUp } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { playedMatches, upcomingMatches, pendingMatches, leagueSources, activeSeason, type PlayedMatch, type UpcomingMatch } from "@/data/matches";
import StandingsTable from "@/components/StandingsTable";
import SeasonSelect from "@/components/SeasonSelect";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { isClubMatch, matchesScope, normalizeClub } from "@/lib/football-results";
import MatchTeamDetails from "@/components/MatchTeamDetails";

const MatchCard = ({ match }: { match: PlayedMatch | UpcomingMatch }) => {
  const isPlayed = "homeScore" in match;
  const [expanded, setExpanded] = useState(false);

  const isLisjakiHome = match.home === "Lisjaki Naklo";
  const lisjakiWon = isPlayed && (
    (isLisjakiHome && match.homeScore > match.awayScore) ||
    (!isLisjakiHome && match.awayScore > match.homeScore)
  );
  const isDraw = isPlayed && match.homeScore === match.awayScore;

  return (
    <Card id={`tekma-${match.id}`} className="scroll-mt-24 border-border hover:shadow-elevated transition-all duration-300">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <Calendar size={16} />
            {match.date}
            {"time" in match && match.time && <span>• {match.time}</span>}
          </div>
          {isPlayed && (
            <span className={`px-3 py-1 rounded-full text-xs font-medium ${
              lisjakiWon ? "bg-green-100 text-green-700" : isDraw ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-700"
            }`}>
              {lisjakiWon ? "Zmaga" : isDraw ? "Neodločeno" : "Poraz"}
            </span>
          )}
        </div>

        <div className="flex items-center justify-between">
          <div className="flex-1 text-center">
            <p className={`font-bold text-lg ${match.home === "Lisjaki Naklo" ? "text-primary" : "text-foreground"}`}>
              {match.home}
            </p>
          </div>

          <div className="px-6">
            {isPlayed ? (
              <div className="flex items-center gap-2 text-2xl font-bold">
                <span className={match.home === "Lisjaki Naklo" ? "text-primary" : "text-foreground"}>
                  {match.homeScore}
                </span>
                <span className="text-muted-foreground">:</span>
                <span className={match.away === "Lisjaki Naklo" ? "text-primary" : "text-foreground"}>
                  {match.awayScore}
                </span>
              </div>
            ) : (
              <span className="text-muted-foreground font-medium">vs</span>
            )}
          </div>

          <div className="flex-1 text-center">
            <p className={`font-bold text-lg ${match.away === "Lisjaki Naklo" ? "text-primary" : "text-foreground"}`}>
              {match.away}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-center gap-2 mt-4 text-muted-foreground text-sm">
          <MapPin size={14} />
          {match.location}
        </div>

        {isPlayed && match.details && (
          <>
            <div className={expanded ? "mt-4" : "hidden"}>
              <div className="border-t border-border pt-4">
                <div className="flex gap-6">
                  <MatchTeamDetails name={match.home} details={match.details.home} />
                  <div className="w-px bg-border shrink-0" />
                  <MatchTeamDetails name={match.away} details={match.details.away} />
                </div>
              </div>
            </div>

            <button
              onClick={() => setExpanded(!expanded)}
              className="mt-4 w-full flex items-center justify-center gap-1 text-xs font-medium text-muted-foreground hover:text-primary transition-colors"
            >
              {expanded ? (
                <><ChevronUp size={14} /> Skrij podrobnosti</>
              ) : (
                <><ChevronDown size={14} /> Pokaži podrobnosti</>
              )}
            </button>
          </>
        )}
      </CardContent>
    </Card>
  );
};

const Tekme = () => {
  const [params, setParams] = useSearchParams();
  const { hash } = useLocation();
  const requestedSeason = params.get("season");
  const season = requestedSeason && Object.prototype.hasOwnProperty.call(leagueSources, requestedSeason) ? requestedSeason : activeSeason;
  const view = params.get("view");
  const tab = view === "standings" ? "standings" : "matches";
  const scope = view === "other" || view === "all" ? view : season;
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

      <main className="pt-16 md:pt-20">
        <section className="bg-secondary py-12 md:py-16">
          <div className="container mx-auto px-4">
            <h1 className="text-3xl md:text-4xl font-bold text-secondary-foreground mb-4">
              Tekme in lestvica
            </h1>
            <p className="text-muted-foreground text-lg">
              {scope === "other" ? "Veliki nogomet" : scope === "all" ? "Vse tekme" : "Liga malega nogometa"}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <SeasonSelect value={scope} onChange={selectCompetition} includeAll includeOther />
              {isLeagueSeason && <a href={leagueSources[season]} target="_blank" rel="noopener noreferrer" className="text-sm text-primary underline">Vir: Športna zveza Radovljica</a>}
            </div>
          </div>
        </section>

        <Tabs value={tab} onValueChange={selectTab}>
          <div className="container mx-auto px-4 pt-6">
            <TabsList aria-label="Tekme in lestvica" className="h-12">
              <TabsTrigger value="matches" className="px-6 py-2">Tekme</TabsTrigger>
              <TabsTrigger value="standings" className="px-6 py-2">Lestvica</TabsTrigger>
            </TabsList>
          </div>
          <TabsContent value="standings"><StandingsTable season={season} showSeasonLink={false} /></TabsContent>
          <TabsContent value="matches">
            {club && <div id="club-matches" className="container mx-auto px-4 pt-6 scroll-mt-24">
              <div className="flex flex-wrap items-center gap-3 rounded-md border border-border bg-secondary px-4 py-3">
                <p className="font-medium">Tekme Lisjakov proti {club}</p>
                <Link to={`?${new URLSearchParams({ season, view: isLeagueSeason ? "matches" : scope })}`} className="text-sm text-primary underline">Vse tekme</Link>
              </div>
            </div>}
            {(!isLeagueSeason || season === activeSeason) && fixtures.length > 0 && (
              <section className="py-12 md:py-16">
                <div className="container mx-auto px-4">
                  <div className="flex items-center gap-3 mb-8">
                    <Calendar className="text-primary" size={28} />
                    <h2 className="text-2xl md:text-3xl font-bold text-foreground">
                      Prihajajoče Tekme
                    </h2>
                  </div>
                  <div className="grid gap-4">
                    {fixtures.map((match) => (
                      <MatchCard key={match.id} match={match} />
                    ))}
                  </div>
                </div>
              </section>
            )}

            {pending.length > 0 && (
              <section className="pb-12">
                <div className="container mx-auto px-4">
                  <h2 className="mb-3 text-2xl font-bold">Čakamo na rezultat</h2>
                  {isLeagueSeason && <p className="mb-6 text-muted-foreground">Rezultat še ni objavljen pri organizatorju lige.</p>}
                  <div className="grid gap-4">{pending.map((match) => <MatchCard key={match.id} match={match} />)}</div>
                </div>
              </section>
            )}

            <section className="py-12 md:py-16 bg-muted/30">
              <div className="container mx-auto px-4">
                <div className="flex items-center gap-3 mb-8">
                  <Trophy className="text-primary" size={28} />
                  <h2 className="text-2xl md:text-3xl font-bold text-foreground">
                    Odigrane Tekme
                  </h2>
                </div>
                {results.length === 0 && <p className="text-muted-foreground">{club ? "Ni zabeleženih tekem proti temu klubu." : "Ni odigranih tekem."}</p>}
                <div className="grid gap-4">
                  {results.map((match) => (
                    <MatchCard key={match.id} match={match} />
                  ))}
                </div>
              </div>
            </section>
          </TabsContent>
        </Tabs>
      </main>

      <Footer />
    </div>
  );
};

export default Tekme;
