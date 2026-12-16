import { createPool, createNotesRepository, initializeSchema } from '../server/database.js';

const samples = [
  { title: 'Small steps, good mornings', content: 'A slower start makes a better day.\n\nA glass of water. A little sunlight. Ten minutes without a screen. Write down the one thing that matters today, and begin there.', color: 'sage', pinned: true },
  { title: 'A few ideas for the weekend', content: 'Find a new corner of the city.\nVisit the little bookshop on the way to the park.\nCook something that takes a little longer.\nMake a playlist for the walk home.\n\nLeave a little room for the unplanned.', color: 'peach', pinned: false },
  { title: 'Make something worth keeping', content: 'Good design should feel like a deep breath.\n\nLess clutter, a little warmth, and room for the things that matter. Start with what someone needs to do, then make that moment feel easy.', color: 'paper', pinned: true },
  { title: 'The learning list', content: 'Things I want to understand a little better:\n\nHow to write clearer JavaScript.\nWhy some interfaces feel effortless.\nThe way a good story holds your attention.\nHow to grow herbs on a windowsill.\n\nOne new thing at a time.', color: 'lavender', pinned: false },
  { title: 'A place I want to go', content: 'Somewhere with mountain air, a small table by the window, and no particular plans.\n\nPack a notebook. Find a quiet trail. Take photos of the little things. Come back with a new perspective.', color: 'sky', pinned: false },
];
const pool = createPool();
try {
  await initializeSchema(pool);
  const repository = createNotesRepository(pool);
  if ((await repository.list()).length) console.log('Your workspace already has notes. Nothing was changed.');
  else { for (const note of samples) await repository.create(note); console.log(`Added ${samples.length} sample notes. You can edit or delete them.`); }
} finally { await pool.end(); }