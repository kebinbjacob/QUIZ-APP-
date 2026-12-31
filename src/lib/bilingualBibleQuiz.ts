import { supabase } from './supabase';

export interface BilingualQuizItem {
  type: 'quiz';
  prompt: string;
  prompt_ml: string;
  image_url: string;
  options: string[];
  options_ml: string[];
  correct_index: number;
  timer_sec: number;
  points: number;
  sort_order: number;
  reveal_note: string;
  reveal_note_ml: string;
}

export const BILINGUAL_BIBLE_QUIZ: BilingualQuizItem[] = [
  {
    type: 'quiz',
    prompt: 'Who is this Bible leader?',
    prompt_ml: 'ഈ ബൈബിൾ നേതാവ് ആരാണ്?',
    image_url: '/assets/quiz/q1.jpg',
    options: ['Joshua', 'Moses', 'Elijah', 'Aaron'],
    options_ml: ['യോശുവ', 'മോശ', 'ഏലിയാവ്', 'അഹരോൻ'],
    correct_index: 1,
    timer_sec: 25,
    points: 1000,
    sort_order: 1,
    reveal_note:
      'Moses (Exodus 3, 4 & 14) — God called him from the burning bush, gave him a miraculous staff, and parted the Red Sea!',
    reveal_note_ml:
      'മോശ (പുറപ്പാട് 3, 4 & 14) — കത്തുന്ന മുൾപ്പടർപ്പിൽ നിന്ന് ദൈവം അവനെ വിളിക്കുകയും, അത്ഭുതവടി നൽകുകയും, ചെങ്കടൽ വിഭജിക്കുകയും ചെയ്തു!',
  },
  {
    type: 'quiz',
    prompt: 'Which miracle does this picture represent?',
    prompt_ml: 'ഈ ചിത്രം ഏത് അത്ഭുതത്തെയാണ് സൂചിപ്പിക്കുന്നത്?',
    image_url: '/assets/quiz/q2.jpg',
    options: [
      'The Last Supper',
      'Wedding at Cana',
      'Feeding of the 5,000',
      'Miraculous Catch of Fish',
    ],
    options_ml: [
      'അന്ത്യഅത്താഴം',
      'കാനായിലെ കല്യാണം',
      '5,000 പേർക്ക് ഭക്ഷണം നൽകിയത്',
      'അത്ഭുതകരമായ മീൻപിടിത്തം',
    ],
    correct_index: 2,
    timer_sec: 20,
    points: 1000,
    sort_order: 2,
    reveal_note:
      'Feeding of the 5,000 (Matthew 14:17-21) — Five loaves, two fish, and twelve full baskets of leftovers gathered afterward!',
    reveal_note_ml:
      '5,000 പേർക്ക് ഭക്ഷണം നൽകിയത് (മത്തായി 14:17-21) — അഞ്ച് അപ്പവും രണ്ട് മീനും കൊണ്ട് 5,000 പേർ ഭക്ഷിച്ചു; ശേഷം 12 കൊട്ട കഷണങ്ങൾ ബാക്കിയെടുത്തു!',
  },
  {
    type: 'quiz',
    prompt: 'Which Old Testament book do these clues point to?',
    prompt_ml: 'ഈ സൂചനകൾ ഏത് പഴയനിയമ പുസ്തകത്തെയാണ് ചൂണ്ടിക്കാണിക്കുന്നത്?',
    image_url: '/assets/quiz/q3.jpg',
    options: ['Ezekiel', 'Isaiah', 'Daniel', 'Jeremiah'],
    options_ml: ['യെഹെസ്കേൽ', 'യെശയ്യാവ്', 'ദാനിയേൽ', 'യിരെമ്യാവ്'],
    correct_index: 2,
    timer_sec: 25,
    points: 1000,
    sort_order: 3,
    reveal_note:
      "Book of Daniel — Featuring Shadrach, Meshach, and Abednego in the fiery furnace (Ch. 3), and Daniel praying at his window and in the lions' den (Ch. 6).",
    reveal_note_ml:
      'ദാനിയേൽ പുസ്തകം — തീച്ചൂളയിലെ ശദ്രക്, മേശക്, അബേദ്നെഗോ (അധ്യായം 3), ജനാലയ്ക്കൽ പ്രാർത്ഥിച്ച ദാനിയേലും സിംഹക്കുഴിയും (അധ്യായം 6).',
  },
  {
    type: 'quiz',
    prompt: 'Which parable of Jesus is shown here?',
    prompt_ml: 'യേശുവിന്റെ ഏത് ഉപമയാണ് ഇവിടെ കാണിച്ചിരിക്കുന്നത്?',
    image_url: '/assets/quiz/q4.jpg',
    options: [
      'The Prodigal Son',
      'The Good Samaritan',
      'The Lost Coin',
      'The Ten Virgins',
    ],
    options_ml: ['ധൂർത്തപുത്രൻ', 'നല്ല ശമര്യൻ', 'കാണാതെപോയ നാണയം', 'പത്ത് കന്യകമാർ'],
    correct_index: 0,
    timer_sec: 25,
    points: 1000,
    sort_order: 4,
    reveal_note:
      'The Prodigal Son (Luke 15:11-32) — He spent his inheritance, worked among pigs, and was welcomed home with open arms by his father.',
    reveal_note_ml:
      'ധൂർത്തപുത്രൻ (ലൂക്കോസ് 15:11-32) — തന്റെ സ്വത്ത് ധൂർത്തടിച്ച ശേഷം പന്നികളുടെ കൂടെ ജോലി ചെയ്യേണ്ടിവന്ന അവനെ പിതാവ് സ്നേഹത്തോടെ സ്വീകരിച്ചു.',
  },
  {
    type: 'quiz',
    prompt: 'How many stones did David pick up from the brook before facing Goliath?',
    prompt_ml:
      'ഗോലിയാത്തിനെ നേരിടുന്നതിന് മുമ്പ് ദാവീദ് തോട്ടിൽ നിന്ന് എത്ര കല്ലുകളാണ് എടുത്തത്?',
    image_url: '/assets/quiz/q5.jpg',
    options: ['1 stone', '3 stones', '5 stones', '7 stones'],
    options_ml: ['1 കല്ല്', '3 കല്ലുകൾ', '5 കല്ലുകൾ', '7 കല്ലുകൾ'],
    correct_index: 2,
    timer_sec: 20,
    points: 1000,
    sort_order: 5,
    reveal_note:
      '5 Stones (1 Samuel 17:40) — David picked five smooth stones from the stream, though he only needed one to defeat Goliath!',
    reveal_note_ml:
      '5 കല്ലുകൾ (1 ശമൂവേൽ 17:40) — തോട്ടിൽ നിന്ന് ദാവീദ് അഞ്ച് മിനുസമുള്ള കല്ലുകൾ എടുത്തു; എന്നാൽ ഗോലിയാത്തിനെ വീഴ്ത്താൻ ഒരൊറ്റ കല്ല് മാത്രമേ ആവശ്യമായി വന്നുള്ളൂ!',
  },
  {
    type: 'quiz',
    prompt: 'Who sent this dove out to check if the floodwaters had receded?',
    prompt_ml:
      'പ്രളയജലം വറ്റിയോ എന്നറിയാൻ ഈ പ്രാവിനെ പുറത്തേക്ക് അയച്ചത് ആരാണ്?',
    image_url: '/assets/quiz/q6.jpg',
    options: ['Abraham', 'Noah', 'Lot', 'Jonah'],
    options_ml: ['അബ്രഹാം', 'നോഹ', 'ലോത്ത്', 'യോനാ'],
    correct_index: 1,
    timer_sec: 20,
    points: 1000,
    sort_order: 6,
    reveal_note:
      'Noah (Genesis 8:11) — Noah sent out the dove, and it returned in the evening with a freshly plucked olive leaf in its beak.',
    reveal_note_ml:
      'നോഹ (ഉല്പത്തി 8:11) — നോഹ അയച്ച പ്രാവ് വൈകുന്നേരം തന്റെ കൊക്കിൽ ഒരു പച്ച ഒലീവിലയുമായി പെട്ടകത്തിലേക്ക് മടങ്ങിവന്നു.',
  },
  {
    type: 'quiz',
    prompt: 'Who gave this famous multicolored coat to Joseph?',
    prompt_ml: 'യോസേഫിന് ഈ പ്രസിദ്ധമായ പലനിറമുള്ള അങ്കി നൽകിയത് ആരാണ്?',
    image_url: '/assets/quiz/q7.jpg',
    options: ['Abraham', 'Isaac', 'Jacob', 'Laban'],
    options_ml: ['അബ്രഹാം', 'യിസ്ഹാക്ക്', 'യാക്കോബ്', 'ലാബാൻ'],
    correct_index: 2,
    timer_sec: 15,
    points: 1000,
    sort_order: 7,
    reveal_note:
      'Jacob (Genesis 37:3) — Israel (Jacob) loved Joseph more than any of his other sons and made him an ornate, colorful robe.',
    reveal_note_ml:
      'യാക്കോബ് (ഉല്പത്തി 37:3) — മറ്റു പുത്രന്മാരേക്കാൾ അധികം യോസേഫിനെ സ്നേഹിച്ചതിനാൽ യാക്കോബ് അവന് പലനിറമുള്ള ഒരങ്കി ഉണ്ടാക്കിക്കൊടുത്തു.',
  },
  {
    type: 'quiz',
    prompt: 'Who climbed this tree just to catch a glimpse of Jesus?',
    prompt_ml: 'യേശുവിനെ ഒന്ന് കാണാൻ വേണ്ടി ഈ മരത്തിൽ കയറിയത് ആരാണ്?',
    image_url: '/assets/quiz/q8.jpg',
    options: ['Nicodemus', 'Bartimaeus', 'Zacchaeus', 'Simon Peter'],
    options_ml: ['നിക്കൊദേമൊസ്', 'ബർത്തിമായി', 'സക്കായി', 'ശിമോൻ പത്രോസ്'],
    correct_index: 2,
    timer_sec: 15,
    points: 1000,
    sort_order: 8,
    reveal_note:
      'Zacchaeus (Luke 19:1-4) — Short in stature, the tax collector climbed a sycamore tree to see Jesus passing by in Jericho.',
    reveal_note_ml:
      'സക്കായി (ലൂക്കോസ് 19:1-4) — പൊക്കം കുറഞ്ഞ ചുങ്കക്കാരനായ സക്കായി യെരീഹോവിലൂടെ കടന്നുപോയ യേശുവിനെ കാണാൻ കാട്ടത്തിമരത്തിൽ കയറി.',
  },
  {
    type: 'quiz',
    prompt:
      'At which event did Jesus perform His first recorded miracle using these six stone jars?',
    prompt_ml:
      'ഈ ആറ് കൽഭരണികൾ ഉപയോഗിച്ച് യേശു തന്റെ ആദ്യ അത്ഭുതം പ്രവർത്തിച്ചത് ഏത് അവസരത്തിലാണ്?',
    image_url: '/assets/quiz/q9.jpg',
    options: [
      'Passover in Jerusalem',
      'Wedding at Cana',
      "Feast at Levi's house",
      'Bethany dinner',
    ],
    options_ml: [
      'യെരൂശലേമിലെ പെസഹ',
      'കാനായിലെ കല്യാണം',
      'ലേവിയുടെ വീട്ടിലെ വിരുന്ന്',
      'ബേഥാന്യയിലെ അത്താഴം',
    ],
    correct_index: 1,
    timer_sec: 20,
    points: 1000,
    sort_order: 9,
    reveal_note:
      'Wedding at Cana (John 2:6) — Six stone water jars used for Jewish ceremonial washing, holding 20 to 30 gallons each!',
    reveal_note_ml:
      'കാനായിലെ കല്യാണം (യോഹന്നാൻ 2:6) — യെഹൂദന്മാരുടെ ശുദ്ധീകരണച്ചടങ്ങിന് ഉപയോഗിച്ചിരുന്ന ആറ് കൽഭരണികളിൽ വെള്ളം വീഞ്ഞാക്കി മാറ്റി!',
  },
  {
    type: 'quiz',
    prompt: 'Which disciple did Jesus warn before the rooster crowed?',
    prompt_ml: 'കോഴി കൂവുന്നതിന് മുമ്പ് യേശു മുന്നറിയിപ്പ് നൽകിയത് ഏത് ശിഷ്യനോടാണ്?',
    image_url: '/assets/quiz/q10.jpg',
    options: ['Judas', 'Thomas', 'John', 'Peter'],
    options_ml: ['യൂദാ', 'തോമസ്', 'യോഹന്നാൻ', 'പത്രോസ്'],
    correct_index: 3,
    timer_sec: 15,
    points: 1000,
    sort_order: 10,
    reveal_note:
      "Peter (Matthew 26:34, 74-75) — Jesus told Peter, 'before the rooster crows, you will disown me three times.'",
    reveal_note_ml:
      "പത്രോസ് (മത്തായി 26:34, 74-75) — 'കോഴി കൂവും മുമ്പേ നീ എന്നെ മൂന്ന് പ്രാവശ്യം തള്ളിപ്പറയും' എന്ന് യേശു പത്രോസിനോട് പറഞ്ഞു.",
  },
  {
    type: 'quiz',
    prompt: 'Who was the first person to see the risen Jesus outside this tomb?',
    prompt_ml: 'ഈ ഒഴിഞ്ഞ കല്ലറയ്ക്ക് പുറത്ത് ഉയിർത്തെഴുന്നേറ്റ യേശുവിനെ ആദ്യം കണ്ടത് ആരാണ്?',
    image_url: '/assets/quiz/q11.jpg',
    options: ['Simon Peter', 'Mary Magdalene', 'John', 'Salome'],
    options_ml: ['ശിമോൻ പത്രോസ്', 'മഗ്ദലന മറിയം', 'യോഹന്നാൻ', 'ശലോമ'],
    correct_index: 1,
    timer_sec: 20,
    points: 1000,
    sort_order: 11,
    reveal_note:
      'Mary Magdalene (John 20:11-18) — She stayed weeping outside the tomb, where Jesus appeared and spoke her name.',
    reveal_note_ml:
      'മഗ്ദലന മറിയം (യോഹന്നാൻ 20:11-18) — കല്ലറയ്ക്ക് പുറത്ത് കരഞ്ഞുകൊണ്ടുനിന്ന മറിയത്തിന് യേശു പ്രത്യക്ഷപ്പെട്ട് പേര് ചൊല്ലി വിളിച്ചു.',
  },
  {
    type: 'quiz',
    prompt: 'In Ephesians 6, what spiritual protection does the Shield represent?',
    prompt_ml:
      'എഫെസ്യർ 6-ാം അധ്യായപ്രകാരം പരിച ഏത് ആത്മീയ സംരക്ഷണത്തെയാണ് സൂചിപ്പിക്കുന്നത്?',
    image_url: '/assets/quiz/q12.jpg',
    options: ['Truth', 'Salvation', 'Faith', 'Righteousness'],
    options_ml: ['സത്യം', 'രക്ഷ', 'വിശ്വാസം', 'നീതി'],
    correct_index: 2,
    timer_sec: 20,
    points: 1000,
    sort_order: 12,
    reveal_note:
      "The Shield of Faith (Ephesians 6:16) — 'Take up the shield of faith, with which you can extinguish all the flaming arrows of the evil one.'",
    reveal_note_ml:
      "വിശ്വാസം എന്ന പരിച (എഫെസ്യർ 6:16) — 'ദുഷ്ടന്റെ തീയമ്പുകളെയെല്ലാം കെടുക്കുവാൻ കഴിയുന്ന വിശ്വാസം എന്ന പരിച എടുത്തുകൊൾവിൻ.'",
  },
];

export function formatBilingualPrompt(q: {
  prompt: string;
  prompt_ml?: string | null;
}): { en: string; ml: string | null } {
  if (q.prompt_ml) {
    return { en: q.prompt, ml: q.prompt_ml };
  }
  const parts = q.prompt.split('\n');
  if (parts.length >= 2) {
    return { en: parts[0], ml: parts.slice(1).join('\n') };
  }
  return { en: q.prompt, ml: null };
}

export function formatBilingualOption(
  optionEn: string,
  optionsMl?: string[] | null,
  idx?: number
): string {
  if (optionsMl && typeof idx === 'number' && optionsMl[idx]) {
    return `${optionEn} (${optionsMl[idx]})`;
  }
  return optionEn;
}

export async function importBilingualQuizToEvent(
  eventId: string,
  pin: string,
  startingOrder = 0
): Promise<number> {
  let count = 0;
  for (let i = 0; i < BILINGUAL_BIBLE_QUIZ.length; i++) {
    const q = BILINGUAL_BIBLE_QUIZ[i];
    const bilingualPrompt = `${q.prompt}\n${q.prompt_ml}`;
    const bilingualOptions = q.options.map(
      (opt, idx) => `${opt} (${q.options_ml[idx]})`
    );

    const { error } = await supabase.rpc('host_upsert_question', {
      p_event_id: eventId,
      p_pin: pin,
      p_id: null,
      p_type: 'quiz',
      p_prompt: bilingualPrompt,
      p_image_url: q.image_url,
      p_options: bilingualOptions,
      p_correct_index: q.correct_index,
      p_timer_sec: q.timer_sec,
      p_points: q.points,
      p_sort_order: startingOrder + i,
    });
    if (error) throw error;
    count++;
  }
  return count;
}
