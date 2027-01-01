import type { NormalisedGoal } from '@goal-tracker/goal-format';
import { copy } from '../../../../src/copy';

/** Every value, with its default filled in, as plain text (GOAL-05, QLT-07). */
export function GoalPreview({ goal }: { goal: NormalisedGoal }) {
  const t = copy.goals;
  const fields: [string, string][] = [
    [t.title, goal.title],
    [t.why, goal.why || t.none],
    [t.identity, goal.identity || t.none],
    [t.obstaclePlan, goal.obstaclePlan || t.none],
    [t.startDate, goal.startDate],
    [t.endDate, goal.endDate],
    [t.activeDays, goal.activeDays.join(', ')],
    [
      t.target,
      goal.target ? t.targetValue(goal.target.unit, goal.target.start, goal.target.goal) : t.none,
    ],
  ];
  return (
    <section className="flex flex-col gap-2 break-words">
      <h2 className="font-semibold">{t.previewTitle}</h2>
      <dl>
        {fields.map(([name, value]) => (
          <div key={name} className="mb-1">
            <dt className="text-muted-text text-sm">{name}</dt>
            <dd className="whitespace-pre-wrap">{value}</dd>
          </div>
        ))}
      </dl>
      <h3 className="font-semibold">{t.questions}</h3>
      <ol className="list-decimal pl-5">
        {goal.questions.map((q, i) => (
          <li key={i}>
            <span className="whitespace-pre-wrap">{q.text}</span>
            <span className="text-muted-text block text-sm">
              {t.goodAnswer(q.goodAnswer)} · {q.weekdays?.join(', ') ?? t.everyActiveDay}
              {q.isMinimum && ` · ${t.minimum}`}
            </span>
          </li>
        ))}
      </ol>
      <h3 className="font-semibold">{t.actions}</h3>
      {goal.actions.length === 0 ? (
        <p>{t.none}</p>
      ) : (
        <ul className="list-disc pl-5">
          {goal.actions.map((a, i) => (
            <li key={i}>
              {a.text} <span className="text-muted-text text-sm">{t.minutes(a.minutes)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
