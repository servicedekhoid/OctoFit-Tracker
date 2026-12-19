import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Team = { name: string; mascot?: string; members: string[] };

export default function Teams() {
  const [teams, setTeams] = useState<Team[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getJson<{ teams: Team[] }>('/api/teams')
      .then((data) => setTeams(data.teams))
      .catch((failure: unknown) => setError(failure instanceof Error ? failure.message : 'Unable to load teams'));
  }, []);

  return <section>
    <h2 className="h4">Teams</h2>
    {error ? <p role="alert">Unable to load teams: {error}</p>
      : teams === null ? <p role="status">Loading teams...</p>
      : teams.length === 0 ? <p>No teams yet.</p>
      : <ul className="list-group">{teams.map((team, index) =>
        <li className="list-group-item" key={`${team.name}-${index}`}>
          <strong>{team.name}</strong>{team.mascot ? ` - ${team.mascot}` : ''}
          {team.members.length > 0 && <span> - {team.members.join(', ')}</span>}
        </li>)}</ul>}
  </section>;
}
