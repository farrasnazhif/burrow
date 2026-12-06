import { milestoneEmail, render, weeklyReportEmail } from './emails';

const user = { email: 'rafi@example.com', name: 'Rafi Pratama' };

describe('emails', () => {
  it('escapes user input in the HTML and keeps a plain-text part', () => {
    const mail = render(
      milestoneEmail(user, '<b>Read</b> & "think"', 'FOSSIL'),
      'http://web',
    );

    expect(mail.subject).toBe('30 days deep!');
    expect(mail.html).toContain(
      '&#60;b&#62;Read&#60;/b&#62; &#38; &#34;think&#34; reached the fossil layer.',
    );
    expect(mail.html).not.toContain('<b>Read');
    expect(mail.html).toContain(
      'http://web/illustrations/wumbo-holding-gem.svg',
    );
    expect(mail.text).toContain(
      '<b>Read</b> & "think" reached the fossil layer.',
    );
  });

  it('words the weekly report by how the week went', () => {
    const week = { bestDay: 2, deepest: { name: 'Run', streak: 12 } };
    expect(
      weeklyReportEmail(user, { ...week, done: 9, due: 10 }),
    ).toMatchObject({
      subject: 'Your week in the burrow: 90%',
      items: [
        'Tended 9 of 10 (90%)',
        'Best day: Wednesday',
        'Deepest dig: Run · 12 days',
      ],
      outro: 'A deep week. Wumbo is impressed.',
    });
    expect(weeklyReportEmail(user, { ...week, done: 2, due: 10 }).outro).toBe(
      "Every burrow has soft soil. Next week's a fresh tunnel.",
    );
  });
});
