// ESPN API endpoints (unofficial but widely used)
const ESPN_BASE = 'https://site.api.espn.com/apis/site/v2/sports';
const ESPN_SUMMARY = 'https://site.api.espn.com/apis/site/v2/sports';

export const LEAGUES = {
  NHL: { sport: 'hockey', league: 'nhl', name: 'NHL', color: '#ff4444' },
  NBA: { sport: 'basketball', league: 'nba', name: 'NBA', color: '#ff6600' },
  NFL: { sport: 'football', league: 'nfl', name: 'NFL', color: '#004488' },
  MLB: { sport: 'baseball', league: 'mlb', name: 'MLB', color: '#0066cc' },
  NCAAF: { sport: 'football', league: 'college-football', name: 'NCAAF', color: '#8b0000' },
  NCAAB: { sport: 'basketball', league: 'mens-college-basketball', name: 'NCAAB', color: '#ff8c00' },
};

export async function fetchScoreboard(leagueKey) {
  const league = LEAGUES[leagueKey];
  if (!league) return null;
  
  try {
    const url = `${ESPN_BASE}/${league.sport}/${league.league}/scoreboard`;
    const res = await fetch(url, { next: { revalidate: 30 } });
    
    if (!res.ok) throw new Error(`ESPN API error: ${res.status}`);
    
    const data = await res.json();
    return parseESPNScoreboard(data, leagueKey);
  } catch (err) {
    console.error(`Error fetching ${leagueKey}:`, err);
    return null;
  }
}

export async function fetchAllScoreboards() {
  const results = await Promise.all(
    Object.keys(LEAGUES).map(async (key) => {
      const data = await fetchScoreboard(key);
      return { league: key, data };
    })
  );
  
  return results.filter(r => r.data !== null);
}

function parseESPNScoreboard(data, leagueKey) {
  if (!data.events) return [];
  
  return data.events.map(event => {
    const competition = event.competitions?.[0];
    const competitors = competition?.competitors || [];
    
    const homeTeam = competitors.find(c => c.homeAway === 'home');
    const awayTeam = competitors.find(c => c.homeAway === 'away');
    
    const situation = competition?.situation;
    const status = event.status;
    
    return {
      id: event.id,
      league: leagueKey,
      name: event.name,
      shortName: event.shortName,
      date: event.date,
      status: {
        state: status?.type?.state, // pre, in, post
        detail: status?.type?.detail,
        shortDetail: status?.type?.shortDetail,
        description: status?.type?.description,
        period: status?.period,
        clock: status?.displayClock,
        completed: status?.type?.completed,
      },
      home: homeTeam ? {
        id: homeTeam.team?.id,
        name: homeTeam.team?.name,
        abbreviation: homeTeam.team?.abbreviation,
        logo: homeTeam.team?.logo,
        score: homeTeam.score,
        winner: homeTeam.winner,
        record: homeTeam.records?.[0]?.summary,
      } : null,
      away: awayTeam ? {
        id: awayTeam.team?.id,
        name: awayTeam.team?.name,
        abbreviation: awayTeam.team?.abbreviation,
        logo: awayTeam.team?.logo,
        score: awayTeam.score,
        winner: awayTeam.winner,
        record: awayTeam.records?.[0]?.summary,
      } : null,
      situation: situation ? {
        possession: situation.possession,
        down: situation.down,
        distance: situation.distance,
        yardLine: situation.yardLine,
        isRedZone: situation.isRedZone,
        balls: situation.balls,
        strikes: situation.strikes,
        outs: situation.outs,
        onFirst: situation.onFirst,
        onSecond: situation.onSecond,
        onThird: situation.onThird,
      } : null,
      venue: competition?.venue?.fullName,
      broadcast: competition?.broadcasts?.[0]?.names?.join(', '),
      odds: competition?.odds?.[0]?.details,
    };
  });
}

export function getGameStatus(game) {
  if (!game.status) return { type: 'unknown', label: 'UNKNOWN' };
  
  switch (game.status.state) {
    case 'in':
      return { 
        type: 'live', 
        label: game.status.shortDetail || 'LIVE',
        priority: 1
      };
    case 'post':
      return { 
        type: 'final', 
        label: game.status.shortDetail || 'FINAL',
        priority: 3
      };
    case 'pre':
      return { 
        type: 'scheduled', 
        label: game.status.shortDetail || 'SCHEDULED',
        priority: 2
      };
    default:
      return { type: 'unknown', label: 'UNKNOWN', priority: 4 };
  }
}

export function sortGamesByPriority(games) {
  return [...games].sort((a, b) => {
    const statusA = getGameStatus(a);
    const statusB = getGameStatus(b);
    return statusA.priority - statusB.priority;
  });
}

export async function fetchGameSummary(leagueKey, gameId) {
  const league = LEAGUES[leagueKey];
  if (!league) return null;
  
  try {
    const url = `${ESPN_BASE}/${league.sport}/${league.league}/summary?event=${gameId}`;
    const res = await fetch(url);
    
    if (!res.ok) throw new Error(`ESPN API error: ${res.status}`);
    
    const data = await res.json();
    return parseGameSummary(data, leagueKey);
  } catch (err) {
    console.error(`Error fetching game summary:`, err);
    return null;
  }
}

function parseGameSummary(data, leagueKey) {
  const plays = data.plays || [];
  const drives = data.drives?.previous || [];
  const boxscore = data.boxscore;
  const leaders = data.leaders || [];
  const lastFivePlays = data.lastFivePlays || [];
  
  // Parse plays based on sport
  const parsedPlays = plays.map(play => ({
    id: play.id,
    text: play.text,
    shortText: play.shortText,
    type: play.type?.text,
    clock: play.clock?.displayValue,
    period: play.period?.number,
    periodText: play.period?.displayValue,
    team: play.team?.abbreviation,
    teamLogo: play.team?.logo,
    scoringPlay: play.scoringPlay,
    scoreValue: play.scoreValue,
    homeScore: play.homeScore,
    awayScore: play.awayScore,
    wallClock: play.wallclock,
  })).reverse(); // Most recent first
  
  // Parse scoring plays
  const scoringPlays = data.scoringPlays?.map(play => ({
    id: play.id,
    text: play.text,
    clock: play.clock?.displayValue,
    period: play.period?.displayValue,
    team: play.team?.abbreviation,
    teamLogo: play.team?.logo,
    homeScore: play.homeScore,
    awayScore: play.awayScore,
  })) || [];
  
  // Parse leaders/top performers
  const topPerformers = leaders.flatMap(leader => 
    leader.leaders?.map(l => ({
      category: leader.displayName,
      name: l.athlete?.displayName,
      shortName: l.athlete?.shortName,
      team: l.team?.abbreviation,
      photo: l.athlete?.headshot?.href,
      stat: l.displayValue,
    })) || []
  );
  
  return {
    plays: parsedPlays,
    scoringPlays,
    topPerformers,
    lastFivePlays: lastFivePlays.map(p => ({
      id: p.id,
      text: p.text,
      shortText: p.shortText,
      type: p.type?.text,
      clock: p.clock?.displayValue,
      period: p.period?.displayValue,
    })),
    boxscore: boxscore ? parseBoxscore(boxscore, leagueKey) : null,
  };
}

function parseBoxscore(boxscore, leagueKey) {
  const teams = boxscore.teams || [];
  const players = boxscore.players || [];
  
  return {
    teams: teams.map(team => ({
      id: team.team?.id,
      name: team.team?.displayName,
      abbreviation: team.team?.abbreviation,
      logo: team.team?.logo,
      stats: team.statistics?.map(stat => ({
        name: stat.name,
        displayName: stat.displayName,
        value: stat.displayValue,
      })) || [],
    })),
    hasPlayerStats: players.length > 0,
  };
}
