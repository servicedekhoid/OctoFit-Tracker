import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Workout = { title: string; focus?: string; minutes?: number; reason?: string };

export default function Workouts() {
  const [suggestions, setSuggestions] = useState<Workout[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getJson<{ suggestions: Workout[] }>('/api/workouts/suggestions/mona%40example.com')
      .then((data) => setSuggestions(data.suggestions))
      .catch((failure: unknown) => setError(failure instanceof Error ? failure.message : 'Unable to load workout suggestions'));
  }, []);

  return <section>
    <h2 className="h4">Workout suggestions</h2>
    {error ? <p role="alert">Unable to load workout suggestions: {error}</p>
      : suggestions === null ? <p role="status">Loading workout suggestions...</p>
      : suggestions.length === 0 ? <p>No workout suggestions yet.</p>
      : <ul className="list-group">{suggestions.map((workout, index) =>
        <li className="list-group-item" key={`${workout.title}-${index}`}>
          <strong>{workout.title}</strong>
          {workout.reason && <span> - {workout.reason}</span>}
          {workout.minutes != null && <span> - {workout.minutes} minutes</span>}
        </li>)}</ul>}
  </section>;
}
