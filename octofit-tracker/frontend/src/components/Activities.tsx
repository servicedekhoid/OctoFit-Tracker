import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Activity = { type: string; minutes: number; points: number };

export default function Activities() {
  const [activities, setActivities] = useState<Activity[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getJson<{ activities: Activity[] }>('/api/activities')
      .then((data) => setActivities(data.activities))
      .catch((failure: unknown) => setError(failure instanceof Error ? failure.message : 'Unable to load activities'));
  }, []);

  return <section>
    <h2 className="h4">Activities</h2>
    {error ? <p role="alert">Unable to load activities: {error}</p>
      : activities === null ? <p role="status">Loading activities...</p>
      : activities.length === 0 ? <p>No activities yet.</p>
      : <ul className="list-group">{activities.map((activity, index) =>
        <li className="list-group-item" key={`${activity.type}-${index}`}>
          {activity.type} - {activity.minutes} minutes - {activity.points} points
        </li>)}</ul>}
  </section>;
}
