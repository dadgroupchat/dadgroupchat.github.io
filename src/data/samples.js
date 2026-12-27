// For the layout previews only. None of this is real, and none of it ships.
// The two titles are the design system's own samples.
const ep = (number, title, hook, duration, date) => ({
  number, title, hook, duration, date, guest: '[guest name]', url: '#', audio: null, sample: true,
});
const post = (n, date) => ({
  title: `[newsletter title ${n}]`, hook: '[the first line of the newsletter goes here]', url: '#', date, sample: true,
});

export const samples = {
  episodes: [
    ep(12, 'the thing nobody warns you about', 'He thought the hard part would be the newborn stretch. It was the year after.', '58 min', '2027-03-18'),
    ep(11, 'my dad never said it back', 'On saying the thing out loud to his own kids, every night, on purpose.', '1 hr 4 min', '2027-03-04'),
    ep(10, '[episode title]', '[one sentence that is a reason to press play]', '52 min', '2027-02-18'),
    ep(9, '[episode title]', '[one sentence that is a reason to press play]', '1 hr 11 min', '2027-02-04'),
  ],
  posts: [post(3, '2027-03-11'), post(2, '2027-02-25'), post(1, '2027-02-11')],
};

// a fuller shelf, so the newsletter grid can be judged
export const morePosts = ['2027-03-11', '2027-02-25', '2027-02-11', '2027-01-28', '2027-01-14', '2026-12-31', '2026-12-17', '2026-12-03', '2026-11-19'].map((d, i) => post(9 - i, d));
