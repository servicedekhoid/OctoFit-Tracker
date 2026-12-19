import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Ranking = { teamName: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  const [rankings, setRankings] = useState<Ranking[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getJson<{ leaderboard: Ranking[] }>('/api/leaderboard')
      .then((data) => setRankings(data.leaderboard))
      .catch((failure: unknown) => setError(failure instanceof Error ? failure.message : 'Unable to load leaderboard'));
  }, []);

  return <section>
    <h2 className="h4">Leaderboard</h2>
    {error ? <p role="alert">Unable to load leaderboard: {error}</p>
      : rankings === null ? <p role="status">Loading leaderboard...</p>
      : rankings.length === 0 ? <p>No leaderboard rankings or scores yet.</p>
      : <ol className="list-group list-group-numbered">{rankings.map((ranking) =>
        <li className="list-group-item d-flex justify-content-between" key={ranking.teamName}>
          <span>{ranking.teamName}</span><strong>{ranking.totalPoints} points</strong>
        </li>)}</ol>}
  </section>;
}
