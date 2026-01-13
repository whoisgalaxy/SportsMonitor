import { fetchAllScoreboards, fetchScoreboard } from '../../lib/sports';

export default async function handler(req, res) {
  const { league } = req.query;
  
  try {
    let data;
    
    if (league && league !== 'ALL') {
      data = await fetchScoreboard(league);
      data = data ? [{ league, data }] : [];
    } else {
      data = await fetchAllScoreboards();
    }
    
    res.status(200).json({
      timestamp: new Date().toISOString(),
      data
    });
  } catch (error) {
    console.error('API Error:', error);
    res.status(500).json({ error: 'Failed to fetch sports data' });
  }
}
