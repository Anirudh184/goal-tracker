/**
 * Every message the owner can read about a goal's JSON (GOAL-03, GOAL-04). The kind-words
 * test scans this file (Constitution VII). Field errors read as "<field> <message>".
 */
export const messages = {
  tooLarge: 'This is over 100 KB, which is too big for a goal.',
  noObject: 'No JSON object was found.',
  severalObjects: 'There is more than one JSON object. Paste one goal at a time.',
  badJson: 'The JSON has a mistake, such as a missing or extra comma, quote or bracket.',
  notAnObject: 'must be a JSON object.',
  missing: 'is missing.',
  notText: 'must be text.',
  notNumber: 'must be a number.',
  notBoolean: 'must be true or false.',
  notList: 'must be a list.',
  notGroup: 'must be a group of fields in { }.',
  empty: 'is empty.',
  tooLong: (max: number) => `is longer than ${max} characters.`,
  tooFew: (min: number) => `needs at least ${min}.`,
  tooMany: (max: number) => `has more than ${max}.`,
  notDate: 'must be a real date written as YYYY-MM-DD.',
  oneOf: (values: string) => `must be one of ${values}.`,
  repeatedDay: 'lists a day twice.',
  invalid: 'is not valid.',
  endBeforeToday: 'is before today.',
  endNotAfterStart: 'must be after the start date.',
  sameTarget: 'must differ from the start value.',
  dayNotActive: (days: string) => `includes ${days}, which is not one of the goal's active days.`,
  twoMinimums: 'cannot be true here: only one question can be the minimum.',
  minimumWithWeekdays: 'cannot be true on a question with its own weekdays.',
  noMinimumPossible: 'must have at least one question without weekdays, to be the minimum.',
  unknownField: (field: string) => `${field} is not a field, so it is ignored.`,
} as const;
