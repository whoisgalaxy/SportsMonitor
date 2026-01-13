import { useState, useEffect, useCallback } from 'react';
import Head from 'next/head';
import { LEAGUES, getGameStatus, sortGamesByPriority } from '../lib/sports';

const REFRESH_INTERVAL = 30000; // 30 seconds

export default function Home() {
  const [games, setGames] = useState([]);
  const [selectedLeague, setSelectedLeague] = useState('ALL');
  const [lastUpdate, setLastUpdate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentTime, setCurrentTime] = useState(new Date());

  const fetchData = useCallback(async () => {
    try {
      const url = selectedLeague === 'ALL' 
        ? '/api/scores' 
        : `/api/scores?league=${selectedLeague}`;
      
      const res = await fetch(url);
      const json = await res.json();
      
      if (json.error) throw new Error(json.error);
      
      // Flatten all games from all leagues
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

      <div className="min-h-screen bg-gov-bg">
        {/* Top Bar */}
        <header className="border-b-2 border-gov-green/30 bg-gradient-to-b from-[#0f120f] to-gov-bg">
          <div className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-gov-green animate-pulse" 
                     style={{ boxShadow: '0 0 12px #00ff41' }} />
                <h1 className="text-lg font-bold tracking-[0.3em] text-gray-300">
                  SITUATION MONITOR
                </h1>
              </div>
              <span className="tag tag-live">SPORTS</span>
            </div>
            
            <div className="flex items-center gap-6 text-xs">
              <div className="text-gray-600">
                SYS STATUS: <span className="text-gov-green">OPERATIONAL</span>
              </div>
              <div className="text-gray-500">
                {currentTime.toLocaleDateString('en-US', { 
                  weekday: 'short', 
                  year: 'numeric',
                  month: 'short', 
                  day: 'numeric' 
                }).toUpperCase()}
              </div>
              <div className="font-bold text-gov-green text-base tracking-wider"
                   style={{ textShadow: '0 0 8px rgba(0,255,65,0.5)' }}>
                {currentTime.toLocaleTimeString('en-US', { hour12: false })}
              </div>
            </div>
          </div>
          
          {/* League Selector */}
          <div className="flex items-center gap-1 px-4 pb-3">
            <button
              onClick={() => setSelectedLeague('ALL')}
              className={`px-4 py-1.5 text-[10px] font-bold tracking-widest transition-all ${
                selectedLeague === 'ALL'
                  ? 'bg-gray-300 text-black'
                  : 'bg-gov-panel text-gray-500 hover:bg-gov-border'
              }`}
            >
              ALL FEEDS
            </button>
            {Object.entries(LEAGUES).map(([key, league]) => (
              <button
                key={key}
                onClick={() => setSelectedLeague(key)}
                className={`px-4 py-1.5 text-[10px] font-bold tracking-widest transition-all ${
                  selectedLeague === key
                    ? 'text-white'
                    : 'bg-gov-panel text-gray-500 hover:bg-gov-border'
                }`}
                style={selectedLeague === key ? { backgroundColor: league.color } : {}}
              >
                {league.name}
              </button>
            ))}
            
            <div className="ml-auto flex items-center gap-4 text-[10px] text-gray-600">
              <span>REFRESH: {REFRESH_INTERVAL / 1000}s</span>
              {lastUpdate && (
                <span>
                  LAST UPDATE: {lastUpdate.toLocaleTimeString('en-US', { hour12: false })}
                </span>
              )}
            </div>
          </div>
        </header>

        {/* Status Summary Bar */}
        <div className="border-b border-gov-border bg-gov-panel px-4 py-2 flex items-center gap-8">
          <StatusCount label="LIVE EVENTS" count={liveGames.length} type="live" />
          <StatusCount label="SCHEDULED" count={scheduledGames.length} type="scheduled" />
          <StatusCount label="COMPLETED" count={completedGames.length} type="final" />
          <StatusCount label="TOTAL MONITORED" count={games.length} type="total" />
        </div>

        {/* Main Content */}
        <main className="p-4">
          {loading && games.length === 0 ? (
            <div className="flex items-center justify-center h-64">
              <div className="text-gov-green animate-pulse">INITIALIZING FEEDS...</div>
            </div>
          ) : error ? (
            <div className="panel p-4">
              <div className="text-gov-red">ERROR: {error}</div>
            </div>
          ) : games.length === 0 ? (
            <div className="panel p-8 text-center">
              <div className="text-gray-500">NO ACTIVE EVENTS</div>
              <div className="text-[10px] text-gray-600 mt-2">
                All feeds nominal. Standing by for activity.
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3">
              {games.map(game => (
                <GameCard key={game.id} game={game} />
              ))}
            </div>
          )}
        </main>

        {/* Footer */}
        <footer className="fixed bottom-0 left-0 right-0 border-t border-gov-border bg-gov-bg px-4 py-2">
          <div className="flex items-center gap-6 text-[9px] text-gray-600 tracking-wider overflow-hidden">
            <span className="tag bg-gov-amber text-black flex-shrink-0">TICKER</span>
            <div className="whitespace-nowrap animate-marquee">
              DATA SOURCE: ESPN API • REFRESH RATE: 30 SEC • COVERAGE: NHL / NBA / NFL / MLB / NCAAF / NCAAB • 
              SYSTEM: NOMINAL • LATENCY: &lt;500ms • UPTIME: 99.9%
            </div>
          </div>
        </footer>
      </div>

      <style jsx>{`
        @keyframes marquee {
          0% { transform: translateX(100%); }
          100% { transform: translateX(-100%); }
        }
        .animate-marquee {
          animation: marquee 40s linear infinite;
        }
      `}</style>
    </>
  );
}

function StatusCount({ label, count, type }) {
  const colors = {
    live: 'text-gov-green',
    scheduled: 'text-gov-blue',
    final: 'text-gray-500',
    total: 'text-gray-400'
  };
  
  return (
    <div className="flex items-center gap-2">
      <span className="data-label">{label}</span>
      <span className={`text-lg font-bold ${colors[type]}`}>{count}</span>
    </div>
  );
}

function GameCard({ game }) {
  const status = getGameStatus(game);
  const league = LEAGUES[game.league];
  const isLive = status.type === 'live';
  
  return (
    <div className={`panel relative overflow-hidden ${isLive ? 'border-gov-green/50' : ''}`}>
      {/* Priority indicator */}
      <div 
        className="absolute top-0 left-0 w-1 h-full"
        style={{ 
          backgroundColor: isLive ? '#00ff41' : status.type === 'scheduled' ? '#0080ff' : '#333',
          boxShadow: isLive ? '0 0 8px #00ff41' : 'none'
        }}
      />
      
      <div className="panel-header">
        <div className="flex items-center gap-2">
          <span 
            className="tag"
            style={{ backgroundColor: league?.color || '#444', color: '#fff' }}
          >
            {game.league}
          </span>
          {game.broadcast && (
            <span className="text-[9px] text-gray-600">{game.broadcast}</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {isLive && (
            <div className="w-2 h-2 rounded-full bg-gov-green animate-pulse"
                 style={{ boxShadow: '0 0 6px #00ff41' }} />
          )}
          <span className={`tag ${
            status.type === 'live' ? 'tag-live' : 
            status.type === 'final' ? 'tag-final' : 'tag-scheduled'
          }`}>
            {status.label}
          </span>
        </div>
      </div>
      
      <div className="p-3 pl-4">
        {/* Teams */}
        <div className="space-y-2">
          <TeamRow team={game.away} isWinner={game.away?.winner} isLive={isLive} />
          <TeamRow team={game.home} isWinner={game.home?.winner} isLive={isLive} isHome />
        </div>
        
        {/* Situation (for football/baseball) */}
        {isLive && game.situation && (
          <SituationDisplay game={game} />
        )}
        
        {/* Meta info */}
        <div className="mt-3 pt-2 border-t border-gov-border flex items-center justify-between text-[9px] text-gray-600">
          {game.venue && <span>{game.venue}</span>}
          {game.odds && <span>LINE: {game.odds}</span>}
        </div>
      </div>
    </div>
  );
}

function TeamRow({ team, isWinner, isLive, isHome }) {
  if (!team) return null;
  
  return (
    <div className={`flex items-center justify-between ${isWinner ? 'text-white' : 'text-gray-400'}`}>
      <div className="flex items-center gap-2">
        <span className="text-[9px] text-gray-600 w-4">{isHome ? 'H' : 'A'}</span>
        <span className="font-semibold text-sm tracking-wide">{team.abbreviation}</span>
        {team.record && (
          <span className="text-[9px] text-gray-600">({team.record})</span>
        )}
      </div>
      <div className={`text-lg font-bold tabular-nums ${
        isLive && isWinner ? 'text-gov-green' : ''
      }`}>
        {team.score ?? '-'}
      </div>
    </div>
  );
}

function SituationDisplay({ game }) {
  const { situation, league } = game;
  
  // Football situation
  if ((league === 'NFL' || league === 'NCAAF') && situation?.down) {
    return (
      <div className="mt-2 pt-2 border-t border-gov-border">
        <div className="flex items-center gap-3 text-[10px]">
          <span className={situation.isRedZone ? 'text-gov-red font-bold' : 'text-gray-400'}>
            {situation.down && `${situation.down}${getOrdinal(situation.down)} & ${situation.distance}`}
          </span>
          {situation.yardLine && (
            <span className="text-gray-500">
              BALL ON {situation.yardLine}
            </span>
          )}
          {situation.isRedZone && (
            <span className="tag bg-gov-red text-white">RED ZONE</span>
          )}
        </div>
      </div>
    );
  }
  
  // Baseball situation
  if (league === 'MLB' && (situation?.balls !== undefined || situation?.outs !== undefined)) {
    return (
      <div className="mt-2 pt-2 border-t border-gov-border">
        <div className="flex items-center gap-4 text-[10px]">
          <span className="text-gray-400">
            {situation.balls}-{situation.strikes} | {situation.outs} OUT
          </span>
          <div className="flex items-center gap-1">
            <Base active={situation.onFirst} />
            <Base active={situation.onSecond} />
            <Base active={situation.onThird} />
          </div>
        </div>
      </div>
    );
  }
  
  return null;
}

function Base({ active }) {
  return (
    <div 
      className={`w-2 h-2 rotate-45 border ${
        active 
          ? 'bg-gov-amber border-gov-amber' 
          : 'bg-transparent border-gray-600'
      }`}
    />
  );
}

function getOrdinal(n) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return s[(v - 20) % 10] || s[v] || s[0];
}
