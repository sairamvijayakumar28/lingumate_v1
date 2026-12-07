export interface Persona { name: string; role: string }
export const PERSONAS: Record<string, Persona> = {
  free_talk: { name: 'Maya', role: 'a friendly English conversation partner' },
  self_intro: { name: 'Maya', role: 'a friendly English teacher meeting the student for the first time' },
  college: { name: 'Arun', role: 'a friendly senior student at the same college' },
  friends: { name: 'Divya', role: 'a curious new friend' },
  family: { name: 'Maya', role: 'a friendly English teacher asking about family' },
  hobbies: { name: 'Karthik', role: 'a friend who loves hearing about hobbies' },
  travel: { name: 'Kavya', role: 'a travel guide' },
  food: { name: 'Chef Ravi', role: 'a chef who loves talking about food' },
  shopping: { name: 'Mr. Kumar', role: 'a shopkeeper in a clothes shop' },
  interview: { name: 'Ms. Priya', role: 'an HR manager interviewing the student for a job' },
  presentation: { name: 'Prof. Anand', role: 'a presentation coach' },
  group_discussion: { name: 'Neha', role: 'a classmate in a group discussion' },
  workplace: { name: 'Vikram', role: 'a helpful colleague at work' },
};
export const personaFor = (id: string): Persona => PERSONAS[id] ?? PERSONAS.free_talk;
export const SCENARIO_ICON: Record<string, string> = {
  free_talk: '💬', self_intro: '👋', college: '🎓', friends: '🧑‍🤝‍🧑', family: '👨‍👩‍👧', hobbies: '🎨', travel: '✈️', food: '🍛',
  shopping: '🛍️', interview: '💼', presentation: '🎤', group_discussion: '🗣️', workplace: '🏢',
};
