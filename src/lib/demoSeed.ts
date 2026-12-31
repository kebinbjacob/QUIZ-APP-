import { supabase } from './supabase';
import type { QuestionType, SubmissionType } from '../types/database';

interface SeedQuestion {
  type: QuestionType;
  prompt: string;
  options: string[];
  correct_index: number | null;
  timer_sec: number;
  points: number;
}

interface SeedSubmission {
  type: SubmissionType;
  author_name: string | null;
  content: string;
}

export const DEMO_QUESTIONS: SeedQuestion[] = [
  {
    type: 'quiz',
    prompt: 'Which prophet was fed by ravens beside the Kerith Ravine during a drought?',
    options: ['Elijah', 'Elisha', 'Jeremiah', 'Isaiah'],
    correct_index: 0,
    timer_sec: 20,
    points: 1000,
  },
  {
    type: 'quiz',
    prompt: 'In the Book of Acts, how many days after His resurrection did Jesus ascend into heaven?',
    options: ['7 days', '12 days', '40 days', '50 days'],
    correct_index: 2,
    timer_sec: 20,
    points: 1000,
  },
  {
    type: 'quiz',
    prompt: 'What was the name of the purple-cloth merchant in Philippi who became Europe’s first recorded Christian convert?',
    options: ['Priscilla', 'Phoebe', 'Lydia', 'Tabitha'],
    correct_index: 2,
    timer_sec: 20,
    points: 1000,
  },
  {
    type: 'quiz',
    prompt: 'Which Psalm begins with "The Lord is my shepherd, I lack nothing"?',
    options: ['Psalm 1', 'Psalm 23', 'Psalm 91', 'Psalm 121'],
    correct_index: 1,
    timer_sec: 15,
    points: 1000,
  },
  {
    type: 'quiz',
    prompt: 'Who climbed a sycamore-fig tree in Jericho just to catch a glimpse of Jesus?',
    options: ['Bartimaeus', 'Nicodemus', 'Zacchaeus', 'Barnabas'],
    correct_index: 2,
    timer_sec: 15,
    points: 1000,
  },
  {
    type: 'poll',
    prompt: 'This or That: Favorite post-service church fellowship treat?',
    options: ['Hot Coffee & Donuts', 'Tea & Samosas / Pastries', 'Ice Cream Sundaes', 'Full Potluck Feast'],
    correct_index: null,
    timer_sec: 25,
    points: 1000,
  },
  {
    type: 'poll',
    prompt: 'Which worship style moves your heart the most during Watchnight?',
    options: ['Classic Hymns Together', 'High-Energy Praise & Clapping', 'Acoustic Prayer & Reflection', 'Choir Special Anthem'],
    correct_index: null,
    timer_sec: 25,
    points: 1000,
  },
  {
    type: 'poll',
    prompt: 'Your #1 spiritual goal for the coming year:',
    options: ['Read the Bible Daily', 'Serve in a Ministry Team', 'Pray More Consistently', 'Invite Friends to Church'],
    correct_index: null,
    timer_sec: 25,
    points: 1000,
  },
];

export const DEMO_SUBMISSIONS: SeedSubmission[] = [
  {
    type: 'gratitude',
    author_name: 'The Mathew Family',
    content: 'Grateful for God’s faithfulness through every season and for this warm church family!',
  },
  {
    type: 'prayer',
    author_name: null,
    content: 'ദൈവത്തിന്റെ സമാധാനവും ആരോഗ്യവും എല്ലാ കുടുംബങ്ങളിലും നിറയട്ടെ — Praying for peace, healing, and renewed strength for everyone.',
  },
  {
    type: 'blessing',
    author_name: 'Pastor & Elders',
    content: 'Numbers 6:24–26 — May the Lord bless you and keep you; may His face shine upon you and give you peace in 2027!',
  },
  {
    type: 'blessing',
    author_name: 'Youth Choir',
    content: 'Jeremiah 29:11 — May 2027 open unexpected doors of hope, joy, and purpose for your household.',
  },
  {
    type: 'blessing',
    author_name: 'Sister Grace',
    content: 'Isaiah 40:31 — Those who hope in the Lord will renew their strength and soar on wings like eagles!',
  },
  {
    type: 'blessing',
    author_name: 'Deacon Thomas',
    content: 'Psalm 23:6 — Surely goodness and mercy shall follow you all the days of 2027!',
  },
];

export async function seedDemoEventData(
  eventId: string,
  pin: string,
  existingCount: number
): Promise<{ questionsAdded: number; submissionsAdded: number }> {
  let questionsAdded = 0;
  let submissionsAdded = 0;

  for (let i = 0; i < DEMO_QUESTIONS.length; i++) {
    const q = DEMO_QUESTIONS[i];
    const { error } = await supabase.rpc('host_upsert_question', {
      p_event_id: eventId,
      p_pin: pin,
      p_id: null,
      p_type: q.type,
      p_prompt: q.prompt,
      p_image_url: null,
      p_options: q.options,
      p_correct_index: q.correct_index,
      p_timer_sec: q.timer_sec,
      p_points: q.points,
      p_sort_order: existingCount + i,
    });
    if (error) throw error;
    questionsAdded++;
  }

  for (const sub of DEMO_SUBMISSIONS) {
    const { error } = await supabase.rpc('host_insert_submission', {
      p_event_id: eventId,
      p_pin: pin,
      p_type: sub.type,
      p_author_name: sub.author_name,
      p_content: sub.content,
      p_approved: true,
    });
    if (error) throw error;
    submissionsAdded++;
  }

  return { questionsAdded, submissionsAdded };
}
