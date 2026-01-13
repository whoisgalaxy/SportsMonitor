import { fetchGameSummary } from '../../../lib/sports';

export default async function handler(req, res) {
  const { id } = req.query;
  const { league } = req.query;
  
  if (!id || !league) {
    return res.status(400).json({ error: 'Missing game ID or league' });
  }
  
  try {
    const data = await fetchGameSummary(league, id);
    
    if (!data) {
      return res.status(404).json({ error: 'Game not found' });
    }
    
    res.status(200).json({
      timestamp: new Date().toISOString(),
      data
    });
  } catch (error) {
    console.error('API Error:', error);
    res.status(500).json({ error: 'Failed to fetch game data' });
  }
}
