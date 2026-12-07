import type { EnglishLevel } from '../types';
export interface Scenario {
  id: string; title: string; objective: string; difficulty: EnglishLevel; startingPrompt: string;
  questions: string[]; vocabulary: string[]; completionCriteria: string; minAnswers: number;
}
const sc = (id: string, title: string, objective: string, difficulty: EnglishLevel, startingPrompt: string, questions: string[], vocabulary: string[]): Scenario =>
  ({ id, title, objective, difficulty, startingPrompt, questions, vocabulary, completionCriteria: 'Answer all questions with at least a short sentence each.', minAnswers: questions.length });

export const SCENARIOS: Scenario[] = [
  sc('free_talk', 'Free conversation', 'Chat about anything you like.', 'beginner', 'Hi! Let us just have a relaxed chat.',
    ['How is your day going?', 'What did you do today?', 'What are you looking forward to this week?', 'Tell me something interesting about your city.'], ['chat', 'weekend', 'favourite']),
  sc('self_intro', 'Self introduction', 'Introduce yourself clearly.', 'beginner', 'Hello! I am your English teacher. Let us practise introductions.',
    ['What is your name?', 'Where are you from?', 'What do you study or do?', 'What do you like to do in your free time?'], ['hobby', 'from', 'student']),
  sc('college', 'College life', 'Talk about your studies.', 'elementary', 'Let us talk about your college life.',
    ['Which course are you studying?', 'What is your favourite subject and why?', 'How do you go to college every day?', 'What did you do in college yesterday?'], ['subject', 'lecture', 'exam']),
  sc('friends', 'Friends', 'Describe a friend.', 'elementary', 'Tell me about your friends.',
    ['Who is your best friend?', 'What does your friend look like?', 'What do you do together?', 'Why do you like your friend?'], ['friendly', 'funny', 'kind']),
  sc('family', 'Family', 'Describe your family.', 'beginner', 'Let us talk about your family.',
    ['How many people are there in your family?', 'What does your father or mother do?', 'Do you have brothers or sisters?', 'What do you do with your family on holidays?'], ['parents', 'sibling', 'relatives']),
  sc('hobbies', 'Hobbies', 'Talk about free-time activities.', 'beginner', 'Let us talk about hobbies.',
    ['What is your hobby?', 'How often do you do it?', 'Who taught you?', 'Why do you enjoy it?'], ['often', 'enjoy', 'practice']),
  sc('travel', 'Travel', 'Talk about places and trips.', 'intermediate', 'Let us talk about travelling.',
    ['Which place did you visit last?', 'How did you travel there?', 'What did you like most about the trip?', 'Where do you want to go next?'], ['journey', 'ticket', 'sightseeing']),
  sc('food', 'Food', 'Talk about food and cooking.', 'beginner', 'Let us talk about food.',
    ['What is your favourite food?', 'Can you cook? What can you make?', 'What did you eat today?', 'What food is famous in your city?'], ['delicious', 'spicy', 'recipe']),
  sc('shopping', 'Shopping', 'Practise buying things.', 'elementary', 'Imagine you are in a shop. I am the shopkeeper.',
    ['Hello! What would you like to buy?', 'What size or colour do you want?', 'The price is 500 rupees. Is that okay?', 'How will you pay?'], ['price', 'discount', 'receipt']),
  sc('interview', 'Interview', 'Answer common interview questions.', 'upper_intermediate', 'Welcome to this practice interview. Please relax.',
    ['Please tell me about yourself.', 'Why do you want this job?', 'What are your strengths?', 'Tell me about a challenge you solved.', 'Where do you see yourself in five years?'], ['experience', 'skill', 'responsible', 'opportunity']),
  sc('presentation', 'Presentation', 'Give a short talk.', 'upper_intermediate', 'Let us practise a short presentation.',
    ['What is the topic of your presentation?', 'What is your first main point?', 'Can you give an example?', 'How will you end your talk?'], ['firstly', 'for example', 'in conclusion']),
  sc('group_discussion', 'Group discussion', 'Share and defend opinions.', 'upper_intermediate', 'Let us have a discussion. Share your opinion.',
    ['Is social media good or bad for students?', 'Why do you think so?', 'What would you say to someone who disagrees?', 'What is your final conclusion?'], ['opinion', 'agree', 'however']),
  sc('workplace', 'Workplace communication', 'Communicate politely at work.', 'intermediate', 'Imagine we are colleagues at work.',
    ['How would you greet your manager in the morning?', 'How do you ask a colleague for help politely?', 'How do you say you will miss a deadline?', 'How do you thank your team?'], ['deadline', 'colleague', 'appreciate']),
];
