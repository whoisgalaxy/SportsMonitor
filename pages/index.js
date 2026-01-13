import { useState, useEffect, useCallback } from 'react';
import Head from 'next/head';
import { LEAGUES, getGameStatus, sortGamesByPriority } from '../lib/sports';

const REFRESH_INTERVAL = 30000;

export default function Home() {
  const [games, setGames] = useState([]);
  const [selectedLeague, setSelectedLeague] = useState('ALL');
  const [lastUpdate, setLastUpdate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [selectedGame, setSelectedGame] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      const url = selectedLeague === 'ALL' 
        ? '/api/scores' 
        : `/api/scores?league=${selectedLeague}`;
      
      const res = await fetch(url);
      const json = await res.json();
      
      if (json.error) throw new Error(json.error);
      
      const allGames = json.data.flatMap(({ league, data }) => 
        data.map(game => ({ ...game, league }))
      );
      
      setGames(sortGamesByPriority(allGames));
      setLastUpdate(new Date(json.timestamp));
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [selectedLeague]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, [fetchData]);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const liveGames = games.filter(g => getGameStatus(g).type === 'live');
  const scheduledGames = games.filter(g => getGameStatus(g).type === 'scheduled');
  const completedGames = games.filter(g => getGameStatus(g).type === 'final');

  return (
    <>
      <Head>
        <title>SPORTS SITUATION MONITOR</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <div className="min-h-screen bg-[#08090a]">
        {/* Header */}
        <header className="sticky top-0 z-40 bg-[#0c0d0e] border-b border-[#1a1d1f]">
          <div className="flex items-center justify-between px-5 py-4">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  <div className="absolute inset-0 w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping opacity-75" />
                </div>
                <h1 className="text-base font-semibold tracking-wide text-white">
                  SITUATION MONITOR
                </h1>
              </div>
              <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-500 text-black rounded">
                SPORTS
              </span>
            </div>
            
            <div className="flex items-center gap-6 text-sm">
              <span className="text-gray-500 hidden sm:block">
                {currentTime.toLocaleDateString('en-US', { 
                  weekday: 'short', 
                  month: 'short', 
                  day: 'numeric' 
                })}
              </span>
              <span className="font-mono text-emerald-400 text-lg">
                {currentTime.toLocaleTimeString('en-US', { hour12: false })}
              </span>
            </div>
          </div>
          
          {/* League Filter */}
          <div className="flex items-center gap-2 px-5 pb-4 overflow-x-auto">
            <LeagueButton
              active={selectedLeague === 'ALL'}
              onClick={() => setSelectedLeague('ALL')}
              color="#666"
            >
              ALL
            </LeagueButton>
            {Object.entries(LEAGUES).map(([key, league]) => (
              <LeagueButton
                key={key}
                active={selectedLeague === key}
                onClick={() => setSelectedLeague(key)}
                color={league.color}
              >
                {league.name}
              </LeagueButton>
            ))}
            
            <div className="ml-auto text-xs text-gray-600 hidden md:flex items-center gap-4">
              {lastUpdate && (
                <span>Updated {lastUpdate.toLocaleTimeString('en-US', { hour12: false })}</span>
              )}
            </div>
          </div>
        </header>

        {/* Stats Bar */}
        <div className="bg-[#0a0b0c] border-b border-[#1a1d1f] px-5 py-3">
          <div className="flex items-center gap-8 text-sm">
            <Stat label="Live" value={liveGames.length} color="text-emerald-400" />
            <Stat label="Scheduled" value={scheduledGames.length} color="text-blue-400" />
            <Stat label="Final" value={completedGames.length} color="text-gray-500" />
          </div>
        </div>

        {/* Main Grid */}
        <main className="p-5">
          {loading && games.length === 0 ? (
            <LoadingState />
          ) : error ? (
            <ErrorState message={error} />
          ) : games.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
              {games.map(game => (
                <GameCard 
                  key={game.id} 
                  game={game} 
                  onClick={() => setSelectedGame(game)}
                />
              ))}
            </div>
          )}
        </main>

        {/* Game Detail Modal */}
        {selectedGame && (
          <GameDetailModal 
            game={selectedGame} 
            onClose={() => setSelectedGame(null)} 
          />
        )}
      </div>
    </>
  );
}

function LeagueButton({ children, active, onClick, color }) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 text-xs font-semibold rounded transition-all whitespace-nowrap ${
        active 
          ? 'text-white' 
          : 'bg-[#12141a] text-gray-500 hover:text-gray-300'
      }`}
      style={active ? { backgroundColor: color } : {}}
    >
      {children}
    </button>
  );
}

function Stat({ label, value, color }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-gray-500">{label}</span>
      <span className={`font-semibold ${color}`}>{value}</span>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="flex items-center justify-center h-64">
      <div className="text-emerald-500 animate-pulse font-mono">
        INITIALIZING FEEDS...
      </div>
    </div>
  );
}

function ErrorState({ message }) {
  return (
    <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-6 text-center">
      <div className="text-red-400 font-semibold">ERROR</div>
      <div className="text-red-300 text-sm mt-1">{message}</div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="bg-[#0c0d0e] border border-[#1a1d1f] rounded-lg p-12 text-center">
      <div className="text-gray-400 font-semibold">NO ACTIVE EVENTS</div>
      <div className="text-gray-600 text-sm mt-2">
        All feeds nominal. Standing by.
      </div>
    </div>
  );
}

function GameCard({ game, onClick }) {
  const status = getGameStatus(game);
  const league = LEAGUES[game.league];
  const isLive = status.type === 'live';
  const isFinal = status.type === 'final';
  
  return (
    <button
      onClick={onClick}
      className={`w-full text-left bg-[#0c0d0e] rounded-lg border transition-all hover:border-gray-600 ${
        isLive ? 'border-emerald-500/50 hover:border-emerald-500' : 'border-[#1a1d1f]'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#1a1d1f]">
        <div className="flex items-center gap-2">
          <span 
            className="px-2 py-0.5 text-[10px] font-bold rounded"
            style={{ backgroundColor: league?.color || '#444', color: '#fff' }}
          >
            {game.league}
          </span>
          {game.broadcast && (
            <span className="text-[10px] text-gray-600">{game.broadcast}</span>
          )}
        </div>
        <StatusBadge status={status} isLive={isLive} />
      </div>
      
      {/* Teams */}
      <div className="p-4 space-y-3">
        <TeamLine team={game.away} isLive={isLive} isFinal={isFinal} />
        <TeamLine team={game.home} isLive={isLive} isFinal={isFinal} isHome />
        
        {/* Situation */}
        {isLive && game.situation && (
          <GameSituation game={game} />
        )}
      </div>
      
      {/* Footer */}
      <div className="px-4 py-2 border-t border-[#1a1d1f] flex items-center justify-between text-[10px] text-gray-600">
        <span className="truncate">{game.venue || 'Venue TBD'}</span>
        <span className="text-gray-500">TAP FOR DETAILS →</span>
      </div>
    </button>
  );
}

function StatusBadge({ status, isLive }) {
  let bgColor = 'bg-gray-700';
  let textColor = 'text-gray-400';
  
  if (isLive) {
    bgColor = 'bg-emerald-500';
    textColor = 'text-black';
  } else if (status.type === 'scheduled') {
    bgColor = 'bg-blue-500/20';
    textColor = 'text-blue-400';
  }
  
  return (
    <div className="flex items-center gap-2">
      {isLive && (
        <div className="relative">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          <div className="absolute inset-0 w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
        </div>
      )}
      <span className={`px-2 py-0.5 text-[10px] font-bold rounded ${bgColor} ${textColor}`}>
        {status.label}
      </span>
    </div>
  );
}

function TeamLine({ team, isLive, isFinal, isHome }) {
  if (!team) return null;
  
  const isWinner = team.winner;
  const dimmed = isFinal && !isWinner;
  
  return (
    <div className={`flex items-center justify-between ${dimmed ? 'opacity-50' : ''}`}>
      <div className="flex items-center gap-3">
        <span className="w-5 text-[10px] text-gray-600">{isHome ? 'HOME' : 'AWAY'}</span>
        <span className={`font-semibold ${isWinner ? 'text-white' : 'text-gray-300'}`}>
          {team.abbreviation}
        </span>
        {team.record && (
          <span className="text-xs text-gray-600">({team.record})</span>
        )}
      </div>
      <span className={`text-2xl font-bold tabular-nums ${
        isLive && isWinner ? 'text-emerald-400' : isWinner ? 'text-white' : 'text-gray-400'
      }`}>
        {team.score ?? '–'}
      </span>
    </div>
  );
}

function GameSituation({ game }) {
  const { situation, league } = game;
  
  if ((league === 'NFL' || league === 'NCAAF') && situation?.down) {
    return (
      <div className="mt-2 pt-3 border-t border-[#1a1d1f]">
        <div className="flex items-center gap-3 text-xs">
          <span className={`font-semibold ${situation.isRedZone ? 'text-red-400' : 'text-gray-300'}`}>
            {situation.down}{getOrdinal(situation.down)} & {situation.distance}
          </span>
          {situation.yardLine && (
            <span className="text-gray-500">at {situation.yardLine}</span>
          )}
          {situation.isRedZone && (
            <span className="px-2 py-0.5 text-[9px] font-bold bg-red-500 text-white rounded">
              RED ZONE
            </span>
          )}
        </div>
      </div>
    );
  }
  
  if (league === 'MLB' && situation?.outs !== undefined) {
    return (
      <div className="mt-2 pt-3 border-t border-[#1a1d1f]">
        <div className="flex items-center gap-4 text-xs">
          <span className="text-gray-400">
            {situation.balls}-{situation.strikes}, {situation.outs} out
          </span>
          <div className="flex items-center gap-1">
            <Diamond active={situation.onSecond} className="-mb-1" />
            <div className="flex gap-1">
              <Diamond active={situation.onThird} />
              <Diamond active={situation.onFirst} />
            </div>
          </div>
        </div>
      </div>
    );
  }
  
  return null;
}

function Diamond({ active, className = '' }) {
  return (
    <div 
      className={`w-3 h-3 rotate-45 border ${className} ${
        active 
          ? 'bg-amber-400 border-amber-400' 
          : 'bg-transparent border-gray-600'
      }`}
    />
  );
}

function GameDetailModal({ game, onClose }) {
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('plays');
  
  const status = getGameStatus(game);
  const isLive = status.type === 'live';
  const league = LEAGUES[game.league];

  useEffect(() => {
    async function fetchDetails() {
      try {
        const res = await fetch(`/api/game/${game.id}?league=${game.league}`);
        const json = await res.json();
        if (json.data) {
          setDetails(json.data);
        }
      } catch (err) {
        console.error('Failed to fetch game details:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchDetails();
    
    // Refresh every 15 seconds if live
    if (isLive) {
      const interval = setInterval(fetchDetails, 15000);
      return () => clearInterval(interval);
    }
  }, [game.id, game.league, isLive]);

  // Close on escape
  useEffect(() => {
    const handleEsc = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative w-full max-w-2xl max-h-[85vh] bg-[#0c0d0e] rounded-xl border border-[#1a1d1f] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#1a1d1f] bg-[#0a0b0c]">
          <div className="flex items-center gap-3">
            <span 
              className="px-2.5 py-1 text-xs font-bold rounded"
              style={{ backgroundColor: league?.color || '#444', color: '#fff' }}
            >
              {game.league}
            </span>
            <span className="text-white font-semibold">{game.shortName || game.name}</span>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-[#1a1d1f] hover:bg-[#2a2d2f] transition-colors text-gray-400 hover:text-white"
          >
            ✕
          </button>
        </div>
        
        {/* Score */}
        <div className="px-5 py-6 border-b border-[#1a1d1f]">
          <div className="flex items-center justify-between">
            <TeamScore team={game.away} isWinner={game.away?.winner} />
            <div className="text-center">
              <StatusBadge status={status} isLive={isLive} />
              {game.venue && (
                <div className="text-[10px] text-gray-600 mt-2">{game.venue}</div>
              )}
            </div>
            <TeamScore team={game.home} isWinner={game.home?.winner} align="right" />
          </div>
        </div>
        
        {/* Tabs */}
        <div className="flex border-b border-[#1a1d1f]">
          <TabButton active={activeTab === 'plays'} onClick={() => setActiveTab('plays')}>
            Play-by-Play
          </TabButton>
          <TabButton active={activeTab === 'scoring'} onClick={() => setActiveTab('scoring')}>
            Scoring
          </TabButton>
          <TabButton active={activeTab === 'stats'} onClick={() => setActiveTab('stats')}>
            Stats
          </TabButton>
        </div>
        
        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center h-48">
              <div className="text-emerald-500 animate-pulse font-mono text-sm">
                LOADING...
              </div>
            </div>
          ) : !details ? (
            <div className="flex items-center justify-center h-48">
              <div className="text-gray-500 text-sm">No details available</div>
            </div>
          ) : (
            <>
              {activeTab === 'plays' && <PlaysTab plays={details.plays} />}
              {activeTab === 'scoring' && <ScoringTab plays={details.scoringPlays} />}
              {activeTab === 'stats' && <StatsTab boxscore={details.boxscore} performers={details.topPerformers} />}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function TeamScore({ team, isWinner, align = 'left' }) {
  if (!team) return <div className="w-24" />;
  
  return (
    <div className={`flex items-center gap-4 ${align === 'right' ? 'flex-row-reverse' : ''}`}>
      <div className={`text-${align}`}>
        <div className={`text-lg font-semibold ${isWinner ? 'text-white' : 'text-gray-400'}`}>
          {team.abbreviation}
        </div>
        {team.record && (
          <div className="text-xs text-gray-600">{team.record}</div>
        )}
      </div>
      <div className={`text-4xl font-bold tabular-nums ${isWinner ? 'text-emerald-400' : 'text-gray-400'}`}>
        {team.score ?? '–'}
      </div>
    </div>
  );
}

function TabButton({ children, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`px-5 py-3 text-sm font-medium transition-colors ${
        active 
          ? 'text-white border-b-2 border-emerald-500' 
          : 'text-gray-500 hover:text-gray-300'
      }`}
    >
      {children}
    </button>
  );
}

function PlaysTab({ plays }) {
  if (!plays || plays.length === 0) {
    return (
      <div className="p-6 text-center text-gray-500 text-sm">
        No play-by-play data available
      </div>
    );
  }
  
  return (
    <div className="divide-y divide-[#1a1d1f]">
      {plays.slice(0, 50).map((play, i) => (
        <div 
          key={play.id || i} 
          className={`px-5 py-3 ${play.scoringPlay ? 'bg-emerald-500/10' : ''}`}
        >
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0 w-16 text-right">
              <div className="text-xs text-gray-500">{play.periodText || `Q${play.period}`}</div>
              <div className="text-xs text-gray-600">{play.clock}</div>
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                {play.team && (
                  <span className="text-xs font-semibold text-gray-400">{play.team}</span>
                )}
                {play.scoringPlay && (
                  <span className="px-1.5 py-0.5 text-[9px] font-bold bg-emerald-500 text-black rounded">
                    SCORE
                  </span>
                )}
              </div>
              <div className="text-sm text-gray-300">
                {play.text || play.shortText}
              </div>
              {play.scoringPlay && play.awayScore !== undefined && (
                <div className="text-xs text-gray-500 mt-1">
                  Score: {play.awayScore} - {play.homeScore}
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function ScoringTab({ plays }) {
  if (!plays || plays.length === 0) {
    return (
      <div className="p-6 text-center text-gray-500 text-sm">
        No scoring plays yet
      </div>
    );
  }
  
  return (
    <div className="divide-y divide-[#1a1d1f]">
      {plays.map((play, i) => (
        <div key={play.id || i} className="px-5 py-4 bg-emerald-500/5">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0 w-16 text-right">
              <div className="text-xs text-gray-500">{play.period}</div>
              <div className="text-xs text-gray-600">{play.clock}</div>
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-sm font-semibold text-emerald-400">{play.team}</span>
                <span className="text-sm text-gray-400">
                  {play.awayScore} - {play.homeScore}
                </span>
              </div>
              <div className="text-sm text-gray-300">{play.text}</div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function StatsTab({ boxscore, performers }) {
  return (
    <div className="p-5 space-y-6">
      {/* Top Performers */}
      {performers && performers.length > 0 && (
        <div>
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
            Top Performers
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {performers.slice(0, 6).map((p, i) => (
              <div key={i} className="bg-[#0a0b0c] rounded-lg p-3 flex items-center gap-3">
                <div className="flex-1">
                  <div className="text-sm font-medium text-white">{p.shortName || p.name}</div>
                  <div className="text-xs text-gray-500">{p.team} · {p.category}</div>
                </div>
                <div className="text-lg font-bold text-emerald-400">{p.stat}</div>
              </div>
            ))}
          </div>
        </div>
      )}
      
      {/* Team Stats */}
      {boxscore?.teams && boxscore.teams.length > 0 && (
        <div>
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
            Team Stats
          </h3>
          <div className="space-y-2">
            {boxscore.teams[0]?.stats?.slice(0, 8).map((stat, i) => {
              const team1Stat = boxscore.teams[0]?.stats?.[i];
              const team2Stat = boxscore.teams[1]?.stats?.[i];
              
              return (
                <div key={i} className="flex items-center justify-between text-sm py-2 border-b border-[#1a1d1f]">
                  <span className="font-medium text-gray-300 w-20 text-right">
                    {team1Stat?.value}
                  </span>
                  <span className="text-xs text-gray-500 flex-1 text-center">
                    {stat.displayName || stat.name}
                  </span>
                  <span className="font-medium text-gray-300 w-20">
                    {team2Stat?.value}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
      
      {(!performers || performers.length === 0) && (!boxscore?.teams || boxscore.teams.length === 0) && (
        <div className="text-center text-gray-500 text-sm py-8">
          Stats not yet available
        </div>
      )}
    </div>
  );
}

function getOrdinal(n) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return s[(v - 20) % 10] || s[v] || s[0];
}
