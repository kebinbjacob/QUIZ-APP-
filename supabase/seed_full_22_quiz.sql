-- ============================================================================
-- Harder Scripture Challenge (Q13-Q22, EN + ML) SQL Seed Script
-- Appends Q13-Q22 into any event by code (default: BIBLE or QUIZ22)
-- ============================================================================

do $$
declare
  v_event_id uuid;
begin
  -- Change 'QUIZ22' to 'HOPE' or 'BIBLE' if targeting another event
  select id into v_event_id
  from public.events
  where code in ('QUIZ22', 'BIBLE')
  order by created_at desc
  limit 1;

  if v_event_id is null then
    raise exception 'Target event not found';
  end if;

  insert into public.questions (
    event_id, type, prompt, prompt_ml, image_url, options, options_ml,
    correct_index, timer_sec, points, sort_order, reveal_note, reveal_note_ml
  )
  values
    (
      v_event_id, 'quiz',
      'During Belshazzar''s feast, which word written on the wall meant "You have been weighed on the scales and found wanting"?',
      'ബേൽശസ്സറിന്റെ വിരുന്നിൽ ചുമരിൽ എഴുതപ്പെട്ട ഏത് വാക്കിനാണ് "നിന്നെ ത്രാസിൽ തൂക്കി കുറവുള്ളവനായി കണ്ടിരിക്കുന്നു" എന്നർത്ഥം?',
      null,
      '["MENE", "TEKEL", "PARSIN", "UPHARSIN"]'::jsonb,
      '["മേനേ", "തെക്കേൽ", "പർസീൻ", "ഉഫർസീൻ"]'::jsonb,
      1, 25, 1500, 13,
      'TEKEL (Daniel 5:25–27) — Weighed on the scales and found wanting.',
      'തെക്കേൽ (ദാനിയേൽ 5:25–27) — ത്രാസിൽ തൂക്കി കുറവുള്ളവനായി കണ്ടിരിക്കുന്നു.'
    ),
    (
      v_event_id, 'quiz',
      'According to Hebrews 9:4, whose budding almond staff was kept inside the Ark of the Covenant?',
      'എബ്രായർ 9:4 പ്രകാരം നിയമപെട്ടകത്തിനുള്ളിൽ സൂക്ഷിച്ചിരുന്ന തളിർത്ത ബദാം വടി ആരുടേതായിരുന്നു?',
      null,
      '["Moses", "Joshua", "Aaron", "Eleazar"]'::jsonb,
      '["മോശയുടെ", "യോശുവയുടെ", "അഹരോന്റെ", "എലെയാസാറിന്റെ"]'::jsonb,
      2, 25, 1500, 14,
      'Aaron (Hebrews 9:4) — Aaron''s budding almond staff.',
      'അഹരോന്റെ (എബ്രായർ 9:4) — തളിർത്ത ബദാം വടി.'
    ),
    (
      v_event_id, 'quiz',
      'Which king of Judah broke into pieces the bronze serpent Moses had made, calling it Nehushtan?',
      'ജനങ്ങൾ ആരാധിച്ചതിനാൽ മോശ ഉണ്ടാക്കിയ താമ്രസർപ്പത്തെ തകർത്ത് "നെഹുഷ്ഥാൻ" എന്ന് വിളിച്ച യെഹൂദാ രാജാവ് ആരാണ്?',
      null,
      '["Josiah", "Hezekiah", "Jehoshaphat", "Asa"]'::jsonb,
      '["യോശീയാവ്", "ഹിസ്കീയാവ്", "യെഹോശാഫാത്ത്", "ആസാ"]'::jsonb,
      1, 25, 1500, 15,
      'Hezekiah (2 Kings 18:4) — He destroyed the bronze serpent and named it Nehushtan.',
      'ഹിസ്കീയാവ് (2 രാജാക്കന്മാർ 18:4) — താമ്രസർപ്പത്തെ തകർത്ത് നെഹുഷ്ഥാൻ എന്ന് വിളിച്ചു.'
    ),
    (
      v_event_id, 'quiz',
      'What coin did Peter find inside the fish''s mouth to pay the temple tax for both Jesus and himself?',
      'യേശുവിനും തനിക്കും വേണ്ടി ദേവാലയനികുതി കൊടുക്കാൻ പത്രോസ് മീനിന്റെ വായിൽ നിന്ന് കണ്ടെത്തിയ നാണയം ഏതാണ്?',
      null,
      '["Denarius", "Four-drachma coin (Stater)", "Two copper lepta", "Gold talent"]'::jsonb,
      '["ദെനാരിയോസ്", "ഒരു സ്താതേർ (നാല് ദ്രഹ്മ നാണയം)", "രണ്ട് ചെമ്പ് കാശ്", "സ്വർണ്ണ താലന്ത്"]'::jsonb,
      1, 25, 1500, 16,
      'Four-drachma coin / Stater (Matthew 17:27) — Paid the temple tax for both Jesus and Peter.',
      'ഒരു സ്താതേർ / നാല് ദ്രഹ്മ നാണയം (മത്തായി 17:27) — യേശുവിനും പത്രോസിനും വേണ്ടിയുള്ള നികുതി.'
    ),
    (
      v_event_id, 'quiz',
      'Which prophet saw the vision of the Valley of Dry Bones coming back to life?',
      'ഉണങ്ങിയ അസ്ഥികളുടെ താഴ്വര ജീവൻ പ്രാപിക്കുന്ന ദർശനം കണ്ട പ്രവാചകൻ ആരാണ്?',
      null,
      '["Isaiah", "Jeremiah", "Ezekiel", "Daniel"]'::jsonb,
      '["യെശയ്യാവ്", "യിരെമ്യാവ്", "യെഹെസ്കേൽ", "ദാനിയേൽ"]'::jsonb,
      2, 20, 1500, 17,
      'Ezekiel (Ezekiel 37:1–10) — Prophesied to the dry bones in the valley.',
      'യെഹെസ്കേൽ (യെഹെസ്കേൽ 37:1–10) — ഉണങ്ങിയ അസ്ഥികളുടെ താഴ്വര.'
    ),
    (
      v_event_id, 'quiz',
      'In which city did a midnight earthquake open prison doors while Paul and Silas prayed and sang hymns?',
      'പൗലോസും ശീലാസും പ്രാർത്ഥിക്കുകയും പാടുകയും ചെയ്തപ്പോൾ അർദ്ധരാത്രിയിലെ ഭൂകമ്പത്തിൽ കാരാഗൃഹവാതിലുകൾ തുറന്നുപോയ നഗരം ഏതാണ്?',
      null,
      '["Thessalonica", "Ephesus", "Philippi", "Corinth"]'::jsonb,
      '["തെസ്സലൊനീക്യ", "എഫെസൊസ്", "ഫിലിപ്പി", "കൊരിന്ത്"]'::jsonb,
      2, 20, 1500, 18,
      'Philippi (Acts 16:25–26) — Paul & Silas sang hymns at midnight before the earthquake.',
      'ഫിലിപ്പി (അപ്പോസ്തലപ്രവൃത്തികൾ 16:25–26) — പൗലോസും ശീലാസും കാരാഗൃഹത്തിൽ സ്തുതിഗീതങ്ങൾ പാടി.'
    ),
    (
      v_event_id, 'quiz',
      'Which prophet miraculously multiplied a widow''s jar of oil until every borrowed vessel was full?',
      'ഒരു വിധവയുടെ കൈവശമുണ്ടായിരുന്ന എണ്ണ കടം വാങ്ങിയ എല്ലാ പാത്രങ്ങളും നിറയുന്നതുവരെ അത്ഭുതകരമായി വർദ്ധിപ്പിച്ച പ്രവാചകൻ ആരാണ്?',
      null,
      '["Elijah", "Elisha", "Samuel", "Nathan"]'::jsonb,
      '["ഏലിയാവ്", "എലീശ", "ശമൂവേൽ", "നാഥാൻ"]'::jsonb,
      1, 20, 1500, 19,
      'Elisha (2 Kings 4:1–7) — Multiplied the widow''s olive oil to pay her debts.',
      'എലീശ (2 രാജാക്കന്മാർ 4:1–7) — വിധവയുടെ എണ്ണ വർദ്ധിപ്പിച്ചു.'
    ),
    (
      v_event_id, 'quiz',
      'How many total branches (center shaft plus side branches) did the Tabernacle''s golden lampstand have?',
      'സമാഗമനകൂടാരത്തിലെ പൊൻനിലവിളക്കിന് (നടുവിലെ തണ്ടും ശാഖകളും ചേർത്ത്) ആകെ എത്ര ശാഖകൾ ഉണ്ടായിരുന്നു?',
      null,
      '["3", "5", "7", "12"]'::jsonb,
      '["3", "5", "7", "12"]'::jsonb,
      2, 20, 1500, 20,
      '7 (Exodus 25:31–37) — 1 center shaft + 6 side branches.',
      '7 (പുറപ്പാട് 25:31–37) — നടുവിലെ തണ്ട് + 6 ശാഖകൾ.'
    ),
    (
      v_event_id, 'quiz',
      'Who fell asleep during Paul''s long sermon in Troas and fell from a third-story window?',
      'ത്രോവാസിൽ പൗലോസിന്റെ പ്രസംഗത്തിനിടെ ഉറങ്ങി മൂന്നാം നിലയിലെ ജനാലയിൽ നിന്ന് താഴെ വീണ യുവാവ് ആരാണ്?',
      null,
      '["Tychicus", "Aristarchus", "Eutychus", "Onesimus"]'::jsonb,
      '["തിഹിക്കൊസ്", "അരിസ്തർക്കൊസ്", "യൂത്തിക്കൊസ്", "ഒനേസിമൊസ്"]'::jsonb,
      2, 20, 1500, 21,
      'Eutychus (Acts 20:9) — Restored to life in Troas.',
      'യൂത്തിക്കൊസ് (അപ്പോസ്തലപ്രവൃത്തികൾ 20:9) — ത്രോവാസിൽ ജീവനോടെ എഴുന്നേറ്റു.'
    ),
    (
      v_event_id, 'quiz',
      'In Revelation 5, who alone was found worthy to open the scroll and its seven seals?',
      'വെളിപാട് 5-ാം അധ്യായത്തിൽ ചുരുളിന്റെ ഏഴ് മുദ്രകൾ പൊട്ടിക്കുവാൻ യോഗ്യനായി കാണപ്പെട്ടത് ആരാണ്?',
      null,
      '["Archangel Michael", "The Lamb (Lion of Judah)", "The 24 Elders", "The 4 Living Creatures"]'::jsonb,
      '["പ്രധാനദൂതൻ മീഖായേൽ", "കുഞ്ഞാട് (യൂദാഗോത്രത്തിലെ സിംഹം)", "ഇരുപത്തിനാല് മൂപ്പന്മാർ", "നാല് ജീവികൾ"]'::jsonb,
      1, 20, 1500, 22,
      'The Lamb / Lion of Judah (Revelation 5:5–9) — Worthy to open the 7 seals.',
      'കുഞ്ഞാട് / യൂദാഗോത്രത്തിലെ സിംഹം (വെളിപാട് 5:5–9) — ഏഴ് മുദ്രകൾ പൊട്ടിക്കുവാൻ യോഗ്യൻ.'
    );
end $$;
