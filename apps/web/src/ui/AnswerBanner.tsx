import Link from 'next/link';
import { copy } from '../copy';
import { bannerText, estimate } from '../format';

/** The light card that opens tonight's check-in. Shown only when something is waiting (DSH-05). */
export function AnswerBanner({ goals, questions }: { goals: number; questions: number }) {
  return (
    <Link
      href="/check-in"
      className="tap-target flex items-center justify-between gap-3 rounded-2xl bg-primary px-[18px] py-4 text-on-primary"
    >
      <span className="flex flex-col gap-0.5">
        <span className="text-base font-bold">{copy.home.banner}</span>
        <span className="text-[13px] text-[#3D4552]">{bannerText(goals, estimate(questions))}</span>
      </span>
      <svg
        aria-hidden="true"
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M5 12h14" />
        <path d="M13 6l6 6-6 6" />
      </svg>
    </Link>
  );
}
