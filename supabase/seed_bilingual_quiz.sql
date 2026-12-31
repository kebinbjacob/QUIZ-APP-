-- ============================================================================
-- Bilingual Bible Picture-Clue Quiz (12 Questions, EN + ML) Seed Script
-- Run in Supabase SQL Editor to add bilingual columns and seed into event HOPE
-- ============================================================================

alter table public.questions add column if not exists prompt_ml text null;
alter table public.questions add column if not exists options_ml jsonb null;
alter table public.questions add column if not exists reveal_note text null;
alter table public.questions add column if not exists reveal_note_ml text null;

do $$
declare
  v_event_id uuid;
begin
  select id into v_event_id
  from public.events
  where code = 'HOPE'
  limit 1;

  if v_event_id is null then
    raise exception 'Event with code HOPE not found';
  end if;

  insert into public.questions (
    event_id, type, prompt, prompt_ml, image_url, options, options_ml,
    correct_index, timer_sec, points, sort_order, reveal_note, reveal_note_ml
  )
  values
    (
      v_event_id, 'quiz',
      'Who is this Bible leader?',
      'ഈ ബൈബിൾ നേതാവ് ആരാണ്?',
      '/assets/quiz/q1.jpg',
      '["Joshua", "Moses", "Elijah", "Aaron"]'::jsonb,
      '["യോശുവ", "മോശ", "ഏലിയാവ്", "അഹരോൻ"]'::jsonb,
      1, 25, 1000, 1,
      'Moses (Exodus 3, 4 & 14) — God called him from the burning bush, gave him a miraculous staff, and parted the Red Sea!',
      'മോശ (പുറപ്പാട് 3, 4 & 14) — കത്തുന്ന മുൾപ്പടർപ്പിൽ നിന്ന് ദൈവം അവനെ വിളിക്കുകയും, അത്ഭുതവടി നൽകുകയും, ചെങ്കടൽ വിഭജിക്കുകയും ചെയ്തു!'
    ),
    (
      v_event_id, 'quiz',
      'Which miracle does this picture represent?',
      'ഈ ചിത്രം ഏത് അത്ഭുതത്തെയാണ് സൂചിപ്പിക്കുന്നത്?',
      '/assets/quiz/q2.jpg',
      '["The Last Supper", "Wedding at Cana", "Feeding of the 5,000", "Miraculous Catch of Fish"]'::jsonb,
      '["അന്ത്യഅത്താഴം", "കാനായിലെ കല്യാണം", "5,000 പേർക്ക് ഭക്ഷണം നൽകിയത്", "അത്ഭുതകരമായ മീൻപിടിത്തം"]'::jsonb,
      2, 20, 1000, 2,
      'Feeding of the 5,000 (Matthew 14:17-21) — Five loaves, two fish, and twelve full baskets of leftovers gathered afterward!',
      '5,000 പേർക്ക് ഭക്ഷണം നൽകിയത് (മത്തായി 14:17-21) — അഞ്ച് അപ്പവും രണ്ട് മീനും കൊണ്ട് 5,000 പേർ ഭക്ഷിച്ചു; ശേഷം 12 കൊട്ട കഷണങ്ങൾ ബാക്കിയെടുത്തു!'
    ),
    (
      v_event_id, 'quiz',
      'Which Old Testament book do these clues point to?',
      'ഈ സൂചനകൾ ഏത് പഴയനിയമ പുസ്തകത്തെയാണ് ചൂണ്ടിക്കാണിക്കുന്നത്?',
      '/assets/quiz/q3.jpg',
      '["Ezekiel", "Isaiah", "Daniel", "Jeremiah"]'::jsonb,
      '["യെഹെസ്കേൽ", "യെശയ്യാവ്", "ദാനിയേൽ", "യിരെമ്യാവ്"]'::jsonb,
      2, 25, 1000, 3,
      'Book of Daniel — Featuring Shadrach, Meshach, and Abednego in the fiery furnace (Ch. 3), and Daniel praying at his window and in the lions'' den (Ch. 6).',
      'ദാനിയേൽ പുസ്തകം — തീച്ചൂളയിലെ ശദ്രക്, മേശക്, അബേദ്നെഗോ (അധ്യായം 3), ജനാലയ്ക്കൽ പ്രാർത്ഥിച്ച ദാനിയേലും സിംഹക്കുഴിയും (അധ്യായം 6).'
    ),
    (
      v_event_id, 'quiz',
      'Which parable of Jesus is shown here?',
      'യേശുവിന്റെ ഏത് ഉപമയാണ് ഇവിടെ കാണിച്ചിരിക്കുന്നത്?',
      '/assets/quiz/q4.jpg',
      '["The Prodigal Son", "The Good Samaritan", "The Lost Coin", "The Ten Virgins"]'::jsonb,
      '["ധൂർത്തപുത്രൻ", "നല്ല ശമര്യൻ", "കാണാതെപോയ നാണയം", "പത്ത് കന്യകമാർ"]'::jsonb,
      0, 25, 1000, 4,
      'The Prodigal Son (Luke 15:11-32) — He spent his inheritance, worked among pigs, and was welcomed home with open arms by his father.',
      'ധൂർത്തപുത്രൻ (ലൂക്കോസ് 15:11-32) — തന്റെ സ്വത്ത് ധൂർത്തടിച്ച ശേഷം പന്നികളുടെ കൂടെ ജോലി ചെയ്യേണ്ടിവന്ന അവനെ പിതാവ് സ്നേഹത്തോടെ സ്വീകരിച്ചു.'
    ),
    (
      v_event_id, 'quiz',
      'How many stones did David pick up from the brook before facing Goliath?',
      'ഗോലിയാത്തിനെ നേരിടുന്നതിന് മുമ്പ് ദാവീദ് തോട്ടിൽ നിന്ന് എത്ര കല്ലുകളാണ് എടുത്തത്?',
      '/assets/quiz/q5.jpg',
      '["1 stone", "3 stones", "5 stones", "7 stones"]'::jsonb,
      '["1 കല്ല്", "3 കല്ലുകൾ", "5 കല്ലുകൾ", "7 കല്ലുകൾ"]'::jsonb,
      2, 20, 1000, 5,
      '5 Stones (1 Samuel 17:40) — David picked five smooth stones from the stream, though he only needed one to defeat Goliath!',
      '5 കല്ലുകൾ (1 ശമൂവേൽ 17:40) — തോട്ടിൽ നിന്ന് ദാവീദ് അഞ്ച് മിനുസമുള്ള കല്ലുകൾ എടുത്തു; എന്നാൽ ഗോലിയാത്തിനെ വീഴ്ത്താൻ ഒരൊറ്റ കല്ല് മാത്രമേ ആവശ്യമായി വന്നുള്ളൂ!'
    ),
    (
      v_event_id, 'quiz',
      'Who sent this dove out to check if the floodwaters had receded?',
      'പ്രളയജലം വറ്റിയോ എന്നറിയാൻ ഈ പ്രാവിനെ പുറത്തേക്ക് അയച്ചത് ആരാണ്?',
      '/assets/quiz/q6.jpg',
      '["Abraham", "Noah", "Lot", "Jonah"]'::jsonb,
      '["അബ്രഹാം", "നോഹ", "ലോത്ത്", "യോനാ"]'::jsonb,
      1, 20, 1000, 6,
      'Noah (Genesis 8:11) — Noah sent out the dove, and it returned in the evening with a freshly plucked olive leaf in its beak.',
      'നോഹ (ഉല്പത്തി 8:11) — നോഹ അയച്ച പ്രാവ് വൈകുന്നേരം തന്റെ കൊക്കിൽ ഒരു പച്ച ഒലീവിലയുമായി പെട്ടകത്തിലേക്ക് മടങ്ങിവന്നു.'
    ),
    (
      v_event_id, 'quiz',
      'Who gave this famous multicolored coat to Joseph?',
      'യോസേഫിന് ഈ പ്രസിദ്ധമായ പലനിറമുള്ള അങ്കി നൽകിയത് ആരാണ്?',
      '/assets/quiz/q7.jpg',
      '["Abraham", "Isaac", "Jacob", "Laban"]'::jsonb,
      '["അബ്രഹാം", "യിസ്ഹാക്ക്", "യാക്കോബ്", "ലാബാൻ"]'::jsonb,
      2, 15, 1000, 7,
      'Jacob (Genesis 37:3) — Israel (Jacob) loved Joseph more than any of his other sons and made him an ornate, colorful robe.',
      'യാക്കോബ് (ഉല്പത്തി 37:3) — മറ്റു പുത്രന്മാരേക്കാൾ അധികം യോസേഫിനെ സ്നേഹിച്ചതിനാൽ യാക്കോബ് അവന് പലനിറമുള്ള ഒരങ്കി ഉണ്ടാക്കിക്കൊടുത്തു.'
    ),
    (
      v_event_id, 'quiz',
      'Who climbed this tree just to catch a glimpse of Jesus?',
      'യേശുവിനെ ഒന്ന് കാണാൻ വേണ്ടി ഈ മരത്തിൽ കയറിയത് ആരാണ്?',
      '/assets/quiz/q8.jpg',
      '["Nicodemus", "Bartimaeus", "Zacchaeus", "Simon Peter"]'::jsonb,
      '["നിക്കൊദേമൊസ്", "ബർത്തിമായി", "സക്കായി", "ശിമോൻ പത്രോസ്"]'::jsonb,
      2, 15, 1000, 8,
      'Zacchaeus (Luke 19:1-4) — Short in stature, the tax collector climbed a sycamore tree to see Jesus passing by in Jericho.',
      'സക്കായി (ലൂക്കോസ് 19:1-4) — പൊക്കം കുറഞ്ഞ ചുങ്കക്കാരനായ സക്കായി യെരീഹോവിലൂടെ കടന്നുപോയ യേശുവിനെ കാണാൻ കാട്ടത്തിമരത്തിൽ കയറി.'
    ),
    (
      v_event_id, 'quiz',
      'At which event did Jesus perform His first recorded miracle using these six stone jars?',
      'ഈ ആറ് കൽഭരണികൾ ഉപയോഗിച്ച് യേശു തന്റെ ആദ്യ അത്ഭുതം പ്രവർത്തിച്ചത് ഏത് അവസരത്തിലാണ്?',
      '/assets/quiz/q9.jpg',
      '["Passover in Jerusalem", "Wedding at Cana", "Feast at Levi''s house", "Bethany dinner"]'::jsonb,
      '["യെരൂശലേമിലെ പെസഹ", "കാനായിലെ കല്യാണം", "ലേവിയുടെ വീട്ടിലെ വിരുന്ന്", "ബേഥാന്യയിലെ അത്താഴം"]'::jsonb,
      1, 20, 1000, 9,
      'Wedding at Cana (John 2:6) — Six stone water jars used for Jewish ceremonial washing, holding 20 to 30 gallons each!',
      'കാനായിലെ കല്യാണം (യോഹന്നാൻ 2:6) — യെഹൂദന്മാരുടെ ശുദ്ധീകരണച്ചടങ്ങിന് ഉപയോഗിച്ചിരുന്ന ആറ് കൽഭരണികളിൽ വെള്ളം വീഞ്ഞാക്കി മാറ്റി!'
    ),
    (
      v_event_id, 'quiz',
      'Which disciple did Jesus warn before the rooster crowed?',
      'കോഴി കൂവുന്നതിന് മുമ്പ് യേശു മുന്നറിയിപ്പ് നൽകിയത് ഏത് ശിഷ്യനോടാണ്?',
      '/assets/quiz/q10.jpg',
      '["Judas", "Thomas", "John", "Peter"]'::jsonb,
      '["യൂദാ", "തോമസ്", "യോഹന്നാൻ", "പത്രോസ്"]'::jsonb,
      3, 15, 1000, 10,
      'Peter (Matthew 26:34, 74-75) — Jesus told Peter, ''before the rooster crows, you will disown me three times.''',
      'പത്രോസ് (മത്തായി 26:34, 74-75) — ''കോഴി കൂവും മുമ്പേ നീ എന്നെ മൂന്ന് പ്രാവശ്യം തള്ളിപ്പറയും'' എന്ന് യേശു പത്രോസിനോട് പറഞ്ഞു.'
    ),
    (
      v_event_id, 'quiz',
      'Who was the first person to see the risen Jesus outside this tomb?',
      'ഈ ഒഴിഞ്ഞ കല്ലറയ്ക്ക് പുറത്ത് ഉയിർത്തെഴുന്നേറ്റ യേശുവിനെ ആദ്യം കണ്ടത് ആരാണ്?',
      '/assets/quiz/q11.jpg',
      '["Simon Peter", "Mary Magdalene", "John", "Salome"]'::jsonb,
      '["ശിമോൻ പത്രോസ്", "മഗ്ദലന മറിയം", "യോഹന്നാൻ", "ശലോമ"]'::jsonb,
      1, 20, 1000, 11,
      'Mary Magdalene (John 20:11-18) — She stayed weeping outside the tomb, where Jesus appeared and spoke her name.',
      'മഗ്ദലന മറിയം (യോഹന്നാൻ 20:11-18) — കല്ലറയ്ക്ക് പുറത്ത് കരഞ്ഞുകൊണ്ടുനിന്ന മറിയത്തിന് യേശു പ്രത്യക്ഷപ്പെട്ട് പേര് ചൊല്ലി വിളിച്ചു.'
    ),
    (
      v_event_id, 'quiz',
      'In Ephesians 6, what spiritual protection does the Shield represent?',
      'എഫെസ്യർ 6-ാം അധ്യായപ്രകാരം പരിച ഏത് ആത്മീയ സംരക്ഷണത്തെയാണ് സൂചിപ്പിക്കുന്നത്?',
      '/assets/quiz/q12.jpg',
      '["Truth", "Salvation", "Faith", "Righteousness"]'::jsonb,
      '["സത്യം", "രക്ഷ", "വിശ്വാസം", "നീതി"]'::jsonb,
      2, 20, 1000, 12,
      'The Shield of Faith (Ephesians 6:16) — ''Take up the shield of faith, with which you can extinguish all the flaming arrows of the evil one.''',
      'വിശ്വാസം എന്ന പരിച (എഫെസ്യർ 6:16) — ''ദുഷ്ടന്റെ തീയമ്പുകളെയെല്ലാം കെടുക്കുവാൻ കഴിയുന്ന വിശ്വാസം എന്ന പരിച എടുത്തുകൊൾവിൻ.'''
    );
end $$;
