/* heavy Qurʾān corpus — loaded only by the Qurʾān wing */
export const READER_PARAGRAPHS = [
  "Every science the Muslims carried across centuries began as a question addressed to a text. Morphology began this way too: someone reading aloud noticed that meaning did not change where the letters changed — and did change where the pattern changed.",
  "The scholar's first instrument was therefore not the dictionary but the ear. Patterns were weighed before they were written. A scale such as كَتَبَ · كِتَاب · كَاتِب was not invented; it was observed, the way a tide is observed, and only later given rules.",
  "This is why the tradition insists on listening before abstracting. The student who memorises the ten forms without hearing a hundred verbs has built a shelf for books that do not exist. The forms are containers; the language fills them.",
  "When we say meaning is invariant, we do not mean it is frozen. The pattern carries a direction of meaning — an intensity, an attempt, a becoming — the way a river bed gives the water a direction without containing a single drop.",
];

/* ---- qurʾān -------------------------------------------------- */

export type Ayah = { n: number; ar: string; en: string };

export const FATIHAH: Ayah[] = [
  { n: 1, ar: "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ", en: "In the name of Allah, the Most Gracious, the Most Merciful." },
  { n: 2, ar: "ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ", en: "All praise is due to Allah, Lord of the worlds." },
  { n: 3, ar: "ٱلْرَّحْمَٰنِ ٱلرَّحِيمِ", en: "The Most Gracious, the Most Merciful." },
  { n: 4, ar: "مَٰلِكِ يَوْمِ ٱلدِّينِ", en: "Master of the Day of Judgement." },
  { n: 5, ar: "إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ", en: "You alone we worship, and You alone we ask for help." },
  { n: 6, ar: "ٱهْدِنَا ٱلصِّرَٰطَ ٱلْمُسْتَقِيمَ", en: "Guide us along the straight path." },
  { n: 7, ar: "صِرَٰطَ ٱلَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ ٱلْمَغْضُوبِ عَلَيْهِمْ وَلَا ٱلضَّآلِّينَ", en: "The path of those You have blessed — not of those who earned anger, nor of those who went astray." },
];

export const MULK_AYAHS: Ayah[] = [
  { n: 1, ar: "تَبَٰرَكَ ٱلَّذِى بِيَدِهِ ٱلْمُلْكُ وَهُوَ عَلَىٰ كُلِّ شَىْءٍ قَدِيرٌ", en: "Blessed is He in whose hand is the sovereignty, and He is capable of all things." },
  { n: 2, ar: "ٱلَّذِى خَلَقَ ٱلْمَوْتَ وَٱلْحَيَوٰةَ لِيَبْلُوَكُمْ أَيُّكُمْ أَحْسَنُ عَمَلًا ۚ وَهُوَ ٱلْعَزِيزُ ٱلْغَفُورُ", en: "He who created death and life to test which of you is best in deed — and He is the Mighty, the Forgiving." },
  { n: 3, ar: "ٱلَّذِى خَلَقَ سَبْعَ سَمَٰوَٰتٍ طِبَاقًا ۚ مَّا تَرَىٰ فِى خَلْقِ ٱلرَّحْمَٰنِ مِن تَفَٰوُتٍ", en: "He who created seven heavens in layers — you see no inconsistency in the creation of the Most Gracious." },
  { n: 4, ar: "ثُمَّ ٱرْجِعِ ٱلْبَصَرَ كَرْتَيْنِ يَنقَلِبْ إِلَيْكَ ٱلْبَصَرُ خَاسِئًا وَهُوَ حَسِيرٌ", en: "Then return your gaze twice — it will come back to you humbled and weary." },
  { n: 5, ar: "وَلَقَدْ زَيَّنَّا ٱلسَّمَاءَ ٱلدُّنْيَا بِمَصَٰبِيحَ وَجَعَلْنَٰهَا رُجُومًا لِّلشَّيَٰطِينِ", en: "And We adorned the nearest heaven with lamps, and made them a means against the devils." },
];

export const KURSI: Ayah[] = [
  { n: 255, ar: "ٱللَّهُ لَا إِلَٰهَ إِلَّا هُوَ ٱلْحَىُّ ٱلْقَيُّومُ ۚ لَا تَأْخُذُهُۥ سِنَةٌ وَلَا نَوْمٌ ۚ لَهُۥ مَا فِى ٱلسَّمَٰوَٰتِ وَمَا فِى ٱلْأَرْضِ", en: "Allah — there is no deity except Him, the Ever-Living, the Sustainer. Neither drowsiness overtakes Him nor sleep. To Him belongs whatever is in the heavens and the earth." },
];

/* the fabricated ḥifẓ plan is retired — the memorization plan is the
   account's own rows (memorization_items), pulled by QuranScreen */


/* ---- noor ---------------------------------------------------- */

