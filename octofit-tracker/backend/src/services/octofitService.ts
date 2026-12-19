import mongoose from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

function httpError(message: string, status: number) {
  return Object.assign(new Error(message), { status });
}

function object(input: unknown): Record<string, unknown> {
  return input && typeof input === 'object' ? input as Record<string, unknown> : {};
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  const value = object(input);
  const userId = typeof value.userId === 'string' ? value.userId.trim() : '';
  const teamId = typeof value.teamId === 'string' ? value.teamId.trim() : '';
  const type = typeof value.type === 'string' ? value.type.trim() : '';
  const minutes = typeof value.minutes === 'number' ? value.minutes : Number(value.minutes);

  if (!mongoose.isValidObjectId(userId) || !mongoose.isValidObjectId(teamId)) {
    throw httpError('A valid userId and teamId are required', 400);
  }
  if (!type || !Number.isFinite(minutes) || minutes < 1) {
    throw httpError('Activity type and positive minutes are required', 400);
  }

  const [user, team] = await Promise.all([User.findById(userId).lean(), Team.findById(teamId).lean()]);
  if (!user) throw httpError('User not found', 404);
  if (!team) throw httpError('Team not found', 404);

  const activity = await Activity.create({
    user: userId,
    team: teamId,
    type,
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
  return activity.toObject();
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  const value = object(input);
  const name = typeof value.name === 'string' ? value.name.trim() : '';
  const mascot = typeof value.mascot === 'string' ? value.mascot.trim() : '';
  const rawMembers = Array.isArray(value.members) ? value.members : [];

  if (!name) throw httpError('Team name is required', 400);
  if (!mascot) throw httpError('Team mascot is required', 400);

  const memberIds: string[] = [];
  for (const member of rawMembers) {
    if (typeof member !== 'string' || !mongoose.isValidObjectId(member)) {
      throw httpError('Team members must contain valid user IDs', 400);
    }
    if (!memberIds.includes(member)) memberIds.push(member);
  }

  const members = memberIds.length ? await User.find({ _id: { $in: memberIds } }).select('_id').lean() : [];
  if (members.length !== memberIds.length) throw httpError('One or more team members were not found', 404);

  const team = await Team.create({ name, mascot, members: memberIds });
  await User.updateMany({ _id: { $in: memberIds } }, { $set: { team: team._id } });
  return team.toObject();
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate<{ _id: mongoose.Types.ObjectId; totalPoints: number }>([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
  ]);
  const teams = await Team.find({ _id: { $in: totals.map((entry) => entry._id) } }).lean();
  const teamNames = new Map(teams.map((team) => [team._id.toString(), team.name]));

  return totals
    .map((entry) => ({
      teamName: teamNames.get(entry._id.toString()) ?? 'Unknown team',
      totalPoints: entry.totalPoints,
    }))
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const normalizedEmail = decodeURIComponent(userEmail).trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).lean();
  if (!user) throw httpError('User not found', 404);

  const recentActivity = await Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).lean();
  const preferredFocus = [user.fitnessGoal, recentActivity?.type].filter((value): value is string => typeof value === 'string' && value.length > 0);
  let workout = await Workout.findOne({ focus: { $in: preferredFocus } }).lean();

  if (!workout) workout = await Workout.findOne().lean();
  if (!workout) return [];

  const reason = preferredFocus.includes(user.fitnessGoal)
    ? `Matches your ${user.fitnessGoal} fitness goal.`
    : `Matches your recent ${recentActivity?.type ?? 'activity'} activity.`;
  return [{ ...workout, reason }];
}

export { User };
