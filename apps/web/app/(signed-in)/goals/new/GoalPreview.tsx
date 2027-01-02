import type { DefaultedField, NormalisedGoal } from '@goal-tracker/goal-format';
import { dayMonth } from '../../../../src/checkin/resultLine';
import { copy } from '../../../../src/copy';

const WEEKDAY: Record<string, string> = {
  mon: 'Mon',
  tue: 'Tue',
  wed: 'Wed',
  thu: 'Thu',
  fri: 'Fri',
  sat: 'Sat',
  sun: 'Sun',
};
const days = (list: readonly string[]) => list.map((d) => WEEKDAY[d] ?? d).join(', ');

const heading = 'text-xs font-semibold tracking-[0.06em] text-muted-text uppercase';

function Tag() {
  return <span className="font-normal text-muted-text"> · {copy.addGoalScreen.isDefault}</span>;
}

function Card({ name, wide, children }: { name: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <div
      className={`flex flex-col gap-1 rounded-xl border border-card-border bg-card px-3.5 py-3 ${wide ? 'col-span-2' : ''}`}
    >
      <dt className="text-xs text-muted-text">{name}</dt>
      <dd className="text-[15px] font-semibold">{children}</dd>
    </div>
  );
}

/** Every value, with its default filled in and marked, as plain text (GOAL-05, QLT-07, FR-011). */
export function GoalPreview({
  goal,
  defaulted,
  today,
}: {
  goal: NormalisedGoal;
  defaulted: readonly DefaultedField[];
  today: string;
}) {
  const t = copy.goals;
  const words = copy.addGoalScreen;
  const isDefault = (field: DefaultedField) => defaulted.includes(field);
  const everyDay = goal.activeDays.length === 7;
  const texts: [string, string, DefaultedField][] = [
    [t.why, goal.why, 'why'],
    [t.identity, goal.identity, 'identity'],
    [t.obstaclePlan, goal.obstaclePlan, 'obstacle_plan'],
  ];
  return (
    <div className="flex flex-col gap-[18px] break-words">
      <dl className="grid grid-cols-2 gap-2.5">
        <Card name={words.starts}>
          {goal.startDate === today ? words.today(dayMonth(goal.startDate)) : dayMonth(goal.startDate)}
        </Card>
        <Card name={words.ends}>
          {dayMonth(goal.endDate)}
          {isDefault('end_date') && <Tag />}
        </Card>
        <Card name={words.askedOn} wide>
          {everyDay ? words.everyDay : days(goal.activeDays)}
          {isDefault('active_days') && <Tag />}
        </Card>
        {goal.target && (
          <Card name={t.target} wide>
            {t.targetValue(goal.target.unit, goal.target.start, goal.target.goal)}
          </Card>
        )}
      </dl>

      {texts.map(([name, value, field]) => (
        <section key={name} className="flex flex-col gap-1.5">
          <h2 className={heading}>{name}</h2>
          <p className="text-[15px] leading-[22px] whitespace-pre-wrap">
            {value || <span className="text-muted-text">{t.none}</span>}
            {isDefault(field) && <Tag />}
          </p>
        </section>
      ))}

      <section className="flex flex-col gap-2.5">
        <h2 className={heading}>{words.nightlyQuestions}</h2>
        <ol className="overflow-hidden rounded-[14px] border border-card-border bg-card">
          {goal.questions.map((q, i) => (
            <li
              key={i}
              className="flex flex-col items-start gap-1 border-b border-card-border px-4 py-[13px] last:border-b-0"
            >
              <span className="text-[15px] leading-[21px] whitespace-pre-wrap">{q.text}</span>
              {q.isMinimum && (
                <span className="rounded-full border border-control px-2 py-0.5 text-xs font-semibold text-chip-text">
                  {t.minimum}
                </span>
              )}
              {q.goodAnswer === 'no' && (
                <span className="text-xs text-muted-text">{t.goodAnswer(q.goodAnswer)}</span>
              )}
              {q.weekdays && <span className="text-xs text-muted-text">{days(q.weekdays)}</span>}
            </li>
          ))}
        </ol>
      </section>

      <section className="flex flex-col gap-2.5">
        <h2 className={heading}>{t.actions}</h2>
        {goal.actions.length === 0 ? (
          <p className="text-[15px] text-muted-text">{t.none}</p>
        ) : (
          <ul className="overflow-hidden rounded-[14px] border border-card-border bg-card">
            {goal.actions.map((a, i) => (
              <li
                key={i}
                className="flex items-baseline justify-between gap-3 border-b border-card-border px-4 py-[13px] last:border-b-0"
              >
                <span className="text-[15px] whitespace-pre-wrap">{a.text}</span>
                <span className="shrink-0 text-xs text-muted-text">{t.minutes(a.minutes)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
