# عملية مراجعة النحو العربي وجودة النطق والوقف الصوتي (أقل تكلفة توكنز وأعلى دقة)

هذا الدليل يوثّق خطّ الجودة المعتمد لكل نصّ عربي أو لعبة أو قصة جديدة في الموقع قبل وبعد توليد الأصوات عبر ElevenLabs.

---

## لماذا هذه البنية هي الأبسط والأوفر توكنز؟

- **إرسال كل النصوص لـ LLM في كل مرة** يُهدر التوكنز على جمل سبق تدقيقها ولم تتغير.
- **Whisper / ASR التقليدي** يحذف الحركات العربية (التشكيل) في المخرجات، ولا يكتشف أخطاء التشكيل مثل `عَجَّة` مقابل `عُجَّة`، كما يتعرّض للتكرار في المقاطع القصيرة.
- **الحل الأمثل (طبقتان هجينتان):**
  1. **الطبقة 1 (صفر توكنز — فوري في GitHub Actions):** فحص حتمي بالبايثون لقواعد النحو/التشكيل/الفصحى + فحص توقيتات ElevenLabs (`words`) ومدة MP3 الحقيقية لاكتشاف الكلمات الساقطة أو المقصوصة أو الوقفات الخاطئة أو نطق وسوم مثل `[warmly]`.
  2. **الطبقة 2 (تفاضلي Diff-only — أقل من ربع سنت لكل لعبة جديدة):**
     - يُخزَّن بصمة (`SHA-1`) كل جملة مُراجَعة في `audio/grammar_approved.json`، وكل مقطع صوتي مُراجَع في `audio/audio_qa_approved.json`.
     - عند إضافة قصة أو لعبة جديدة، يُرسل **الفارق الجديد فقط** (مُجمّعًا 40 جملة في الطلب) إلى `gemini-2.5-flash-lite` (تكلفة النص: `\$0.10 / 1M` توكن إدخال، وتكلفة الصوت الأصلي: `\$0.30 / 1M` توكن ≈ `\$0.0005` لكل دقيقة صوت!).

---

## قاعدة ثابتة: لا تسجيل قبل اجتياز كل فحوص النحو

كلّ نصّ منطوق يُضاف أو يُعدَّل لا يُسجَّل، بأيّ طريقة كانت (GitHub Actions أو اتصال ElevenLabs المباشر أو Gemini أو Edge)، إلا بعد اجتياز هذه الخطوات بالترتيب:

1. الفحص الحتمي بلا أخطاء: `python3 scripts/audit_arabic_grammar.py`
2. مراجعة Gemini للنحو والسياق ثم للإعراب: مسار **Proofread New Lines (Gemini)** (`review-new-lines.yml`).
3. قراءة ملاحظات المراجعة واحدةً واحدةً، وتصحيح الصحيح منها، وإعادة الفحص لما تغيّر.
4. تثبيت بصمة الجمل التي اجتازت الخطوات السابقة فقط في `audio/grammar_approved.json`. ولا يُشغَّل `--approve-clean` على جمل لم تمرّ بمراجعة Gemini.

الأدعية والنصوص الدينية يُستحسن أن يقرأها أيضًا قارئ متمكّن.

---

## خطوات العمل لكل ميزة / قصة / لعبة جديدة

### 1) قبل توليد الأصوات — مراجعة النحو والتشكيل والوقف
```bash
# فحص حتمي فوري (0 توكنز — يعمل تلقائيًا في GitHub Actions)
python3 scripts/audit_arabic_grammar.py

# استخراج الجمل الجديدة غير المراجعة فقط (Diff-only)
python3 scripts/audit_arabic_grammar.py --export-unreviewed

# مراجعة سياقية بالذكاء الاصطناعي للفارق فقط (عند توفر GEMINI_API_KEY)
python3 scripts/audit_arabic_grammar.py --llm

# اعتماد الجمل السليمة في سجل البصمات بعد التصحيح
python3 scripts/audit_arabic_grammar.py --approve-clean
```

### 2) توليد الأصوات عبر ElevenLabs
شغّل مسار GitHub Actions: `Generate Arabic Studio Audio (ElevenLabs)` (`generate-elevenlabs-audio.yml`)، الذي يولّد تلقائيًا المقاطع الجديدة فقط للولد والبنت مع توقيتات الكلمات الدقيقة (`with-timestamps`).

### 3) بعد التوليد — التحقق من التغطية والنطق والوقف الصوتي
```bash
# التحقق من تغطية 100% بأصوات ElevenLabs
python3 scripts/verify_elevenlabs_audio.py

# فحص حتمي فوري لمطابقة الكلمات، عدم القصّ، عدم نطق الوسوم، ومواضع الوقف (0 توكنز)
python3 scripts/audit_audio_quality.py

# فحص سمعي دقيق للحركات والنطق عبر Gemini Audio للمقاطع المُنبَّه عليها أو الجديدة فقط (~$0.0005/دقيقة)
python3 scripts/audit_audio_quality.py --llm-audio --limit 25
```

---

## بوابة GitHub Actions التلقائية
المسار `.github/workflows/check-elevenlabs-audio.yml` يعمل تلقائيًا عند كل `push` أو `pull_request` على `main` ويشغّل الثلاث بوابات (0 توكنز، <10 ثوانٍ):
1. `python3 scripts/audit_arabic_grammar.py`
2. `python3 scripts/verify_elevenlabs_audio.py`
3. `python3 scripts/audit_audio_quality.py`
