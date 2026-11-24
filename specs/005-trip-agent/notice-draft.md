# Notice and terms: draft wording for the trip agent (T016)

Drafted 24 November 2026 by agent `notice`. **This is a draft for the owner to settle. It is not legal advice and has had no lawyer's read.**

## What the owner must decide (T018)

1. **Whether Malaysia's Personal Data Protection Act 2010 reaches Noren** (`TODO(PDPA_POSITION)` in the constitution). The draft is written for the cautious reading (it applies). Every sentence that depends on the answer is marked `[[OWNER: ...]]` and left open; none is decided here. See `research/12`, section 5.1 for the grey area (the Act covers "commercial transactions"; a free project is not clearly inside or outside it).
2. **Whether the Malay notice is needed.** Section 7(3) of the Act says a notice must be "in the national and English languages" and the means of choice offered in both (confirmed in the official text on 24 November 2026, see `research.md` "Verify at build time" item 5). If the owner's position is that the Act applies, a Malay version is needed. The Malay below is machine-drafted.
3. **The contact** for Malaysian questions. Noren's takedown page (`{contact}`) is the only contact the code fills today. If the owner wants an email address or a named person for the Act, say which; the `[[OWNER: contact]]` marks are open.
4. **Who may give details of a child.** The `trip` part says the organiser describes the party, children included. Confirm the reading in T037 and T077 of what a member is told first.
5. **The wording itself**, and a new `documentsVersion` in the release that turns any of the three switches on (R17).

## How these parts fit the existing document

`src/lib/i18n/messages/legal-documents.ts` has one `legalDocuments` object per language with a `terms` and a `privacy` document. A section or line with `when: <switch>` shows only while that switch is on. `NoticeSwitch` is `"photos" | "connector" | "planner" | "walk" | "aiReading"` today and `src/components/legal/documents.ts` fills each from the region file. The three switches below are new values: `malaysia`, `facts` and `trip`. Placeholders `{operator}`, `{region}`, `{contact}` and `{minimumAge}` are filled from the region file and are not typed. Each part below is a section with an `id`, as in the code. Where a part needs a line in the terms, that is given too.

Reading status of each language:

- **English**: written for the owner to settle.
- **Japanese (日本語)**: **awaiting a native speaker's review.** Written in the plain register of the existing notice.
- **Malay (Bahasa Melayu)**: **machine-drafted and not yet read by a Malay speaker.** It must ship labelled as unreviewed until one has read it, as the Japanese did. Do not publish it as final.

---

## Part 1. `malaysia`

Switch on when `malaysia-west` is enabled. Privacy notice, section id `malaysia`.

### English

**Heading: Noren in Malaysia**

- This part covers people in Malaysia who use Noren's pages for {region}'s Malaysian coverage, including the trip planner. It is in addition to the rest of this notice.
- The law that may apply here is Malaysia's Personal Data Protection Act 2010. `[[OWNER: position on whether the Act applies to Noren, which takes no money. Choose one and delete the other: (a) "Noren treats the Act as applying and follows it." or (b) "Noren takes no payment, so it does not think the Act applies, but follows its main rules anyway." Not decided here.]]`
- {operator} is the person responsible for your personal data. Noren keeps it in Sydney, Australia, on Convex's servers. When you ask Noren's AI to read your own words (see "Plans and trips"), it sends those words to Anthropic in the United States. Noren describes each of these in the rest of this notice.
- By continuing, you agree that your personal data is sent to Australia and the United States for these reasons. `[[OWNER: Section 129 of the Act allows a transfer abroad with the person's consent; this line relies on that. Confirm the consent is asked in a way that meets the Act, or change the line.]]`
- You can ask to see the personal data Noren holds about you, and to correct it, and you can ask us to limit how it is used. Write to {contact}. `[[OWNER: contact for Malaysian requests, if different.]]`
- This notice is in English and in Malay. If they differ, `[[OWNER: which text governs.]]`

### 日本語（ネイティブ確認待ち）

**見出し：マレーシアでの Noren**

- この項は、{region}のマレーシア側の地図と旅行プランナーを使うマレーシアの方に向けたものです。この通知の他の部分に加えて適用されます。
- 適用されうる法律は、マレーシアの個人データ保護法（2010年）です。`[[OWNER: Noren に同法が適用されるかについての立場。お金を受け取らない Noren について、(a)「適用されるものとして従います」か (b)「お金を受け取らないので適用されないと考えますが、主な規則には従います」のどちらかを選ぶ。ここでは決めません。]]`
- 個人データの責任者は{operator}です。データはオーストラリアのシドニーにある Convex のサーバーに保存されます。ご自身の言葉を AI に読ませるとき（「プランと旅行」を参照）は、その言葉がアメリカの Anthropic に送られます。それぞれの内容はこの通知の他の部分に書いてあります。
- 続けて使うことで、これらの目的で個人データがオーストラリアとアメリカに送られることに同意したものとします。`[[OWNER: 同法129条は本人の同意があれば国外移転を認めています。同意の取り方がこの条件を満たすか確認する。]]`
- Noren が持つご自身の個人データを見せてほしい、訂正してほしい、使い方を制限してほしいという依頼は、{contact}までどうぞ。`[[OWNER: マレーシアからの依頼の連絡先が別にあれば記入。]]`
- この通知は英語とマレー語で用意します。内容が違うときは、`[[OWNER: どちらを優先するか。]]`

### Bahasa Melayu (draf mesin; belum disemak oleh penutur Bahasa Melayu)

**Tajuk: Noren di Malaysia**

- Bahagian ini meliputi orang di Malaysia yang menggunakan halaman Noren untuk liputan Malaysia {region}, termasuk perancang perjalanan. Ia tambahan kepada notis ini yang lain.
- Undang-undang yang mungkin terpakai di sini ialah Akta Perlindungan Data Peribadi 2010 Malaysia. `[[OWNER: pendirian sama ada Akta ini terpakai kepada Noren yang tidak menerima wang. Pilih satu: (a) "Noren menganggap Akta ini terpakai dan mematuhinya." atau (b) "Noren tidak menerima bayaran, jadi ia tidak fikir Akta ini terpakai, tetapi tetap mematuhi peraturan utamanya." Tidak diputuskan di sini.]]`
- {operator} ialah orang yang bertanggungjawab atas data peribadi anda. Data itu disimpan di Sydney, Australia, pada pelayan Convex. Apabila anda meminta AI Noren membaca kata-kata anda sendiri (lihat "Rancangan dan perjalanan"), kata-kata itu dihantar kepada Anthropic di Amerika Syarikat. Noren menerangkan setiap satu di bahagian lain notis ini.
- Dengan meneruskan, anda bersetuju data peribadi anda dihantar ke Australia dan Amerika Syarikat atas sebab-sebab ini. `[[OWNER: Seksyen 129 Akta membenarkan pemindahan ke luar negara dengan persetujuan orang itu; baris ini bergantung padanya. Sahkan persetujuan diminta dengan cara yang memenuhi Akta.]]`
- Anda boleh meminta untuk melihat data peribadi yang Noren simpan tentang anda, membetulkannya, dan meminta kami mengehadkan penggunaannya. Hubungi {contact}. `[[OWNER: hubungan untuk permintaan dari Malaysia, jika berbeza.]]`
- Notis ini dalam bahasa Inggeris dan bahasa Melayu. Jika ada perbezaan, `[[OWNER: teks mana yang terpakai.]]`

### Terms line for `malaysia` (section `rules`, shown while on)

- **English**: Where Malaysian law applies to you, it applies to what you share here in addition to the rest of these terms.
- **日本語**：マレーシアの法律があなたに適用される場合、ここで共有するものには、この規約に加えてその法律も適用されます。
- **Bahasa Melayu (draf mesin)**: Jika undang-undang Malaysia terpakai kepada anda, ia terpakai kepada apa yang anda kongsi di sini sebagai tambahan kepada syarat-syarat ini.

---

## Part 2. `facts`

Switch on when `features.facts` is on. Privacy notice, section id `facts`.

### English

**Heading: Reports of a place's facts**

- A member can report a fact about a place, for example that it has a step-free entrance or a prayer room. A report shows the member's display name and the day it was made, next to the fact. It shows nothing else about the member.
- A report is what that member saw for themselves. It is a person's statement and shows as one. Noren does not check it and does not turn it into a rating or a count.
- Before your first report, Noren asks for a clear yes to this. If you do not say yes, you cannot report. Nothing else on Noren depends on it.
- You can remove your own report at any time from the place's page. It is then removed from the page. `[[OWNER: if reports are also kept in a log for an abuse check, say so here and for how long.]]`

### 日本語（ネイティブ確認待ち）

**見出し：場所についての事実の報告**

- 会員は、場所についての事実を報告できます。たとえば、段差のない入口や礼拝室があることです。報告には、事実の横に会員の表示名と報告した日が出ます。それ以外は何も出ません。
- 報告は、その会員が自分で見たことです。一人の人の言葉として表示します。Noren は確かめず、評価や数にもしません。
- 最初に報告する前に、これについてはっきりした「はい」をお願いします。「はい」と言わなければ報告できません。ほかの機能には関係ありません。
- 自分の報告は、その場所のページからいつでも取り消せます。取り消すとページから消えます。`[[OWNER: 悪用の確認のためログに残すなら、ここにそう書き、期間も書く。]]`

### Bahasa Melayu (draf mesin; belum disemak oleh penutur Bahasa Melayu)

**Tajuk: Laporan fakta tentang sesuatu tempat**

- Seorang ahli boleh melaporkan fakta tentang sesuatu tempat, contohnya pintu masuk tanpa tangga atau bilik solat. Laporan menunjukkan nama paparan ahli itu dan hari laporan dibuat, di sebelah fakta itu. Tiada maklumat lain tentang ahli itu dipaparkan.
- Laporan ialah apa yang ahli itu lihat sendiri. Ia kenyataan seseorang dan dipaparkan sedemikian. Noren tidak menyemaknya dan tidak menjadikannya penilaian atau bilangan.
- Sebelum laporan pertama anda, Noren meminta persetujuan yang jelas ("ya") untuk perkara ini. Jika anda tidak bersetuju, anda tidak boleh melapor. Tiada perkara lain di Noren bergantung padanya.
- Anda boleh menarik balik laporan anda sendiri pada bila-bila masa dari halaman tempat itu. Ia kemudian dibuang dari halaman. `[[OWNER: jika laporan juga disimpan dalam log untuk semakan salah guna, nyatakan di sini dan berapa lama.]]`

### Terms line for `facts` (section `accuracy`, shown while on)

- **English**: A report of a fact must be what you saw yourself. Do not report what you only heard, copied or guessed, and do not report for someone else.
- **日本語**：事実の報告は、ご自身で見たことにしてください。聞いただけのこと、写したこと、推測は報告せず、他の人の代わりに報告もしないでください。
- **Bahasa Melayu (draf mesin)**: Laporan fakta mestilah apa yang anda lihat sendiri. Jangan laporkan apa yang anda hanya dengar, salin atau agak, dan jangan melapor bagi pihak orang lain.

---

## Part 3. `trip`

Switch on when `features.trip` is not `off`. Privacy notice, section id `trip`.

### English

**Heading: Plans and trips**

- **Your party stays on your phone.** The description of your party (who is travelling, their ages, rules such as a diet or step-free access, and likes) and your trips are kept on your own phone, in the browser. Noren's servers do not keep them.
- **To make a plan,** your phone sends Noren's server the party with no names and no labels, and the route and days. The server uses it to choose places and does not store it. `[[OWNER/CODE CHECK: the brief did not say whether the server keeps the plan or the route and days; the words here assume it keeps none. Confirm against the code.]]`
- **The "own words" box.** If you type or speak in the "own words" box and ask Noren to read it, the words and an outline of the plan go to the AI service Noren uses, Anthropic in the United States, to turn them into choices. The AI is never sent the party. An allergy, a diet or anything else you write in that box does go to the AI with the words. Speech works as described under "AI and your words".
- **Health and belief.** A mobility need or an allergy is health information, and a diet such as halal can show a religious belief. Write them only if you are happy to; the party is not sent to anyone, but the "own words" box is. `[[OWNER: if the Act applies, section 40 needs explicit consent for sensitive data; say here how Noren asks for it.]]`
- **Children.** An adult describes the party, children included, and gives only what the plan needs. Children have no accounts.
- **A private link.** If you make a link to share a plan, Noren stores what you chose to share, with no rule or name tied to any traveller. Anyone with the link can see it until you switch it off from your trips, and then it stops working at once.
- **Limits.** Noren counts how many plans and links each account makes in a day, to keep within a limit.

### 日本語（ネイティブ確認待ち）

**見出し：プランと旅行**

- **パーティーの情報はあなたのスマートフォンに残ります。** パーティーの説明（誰が旅行するか、年齢、食事や段差なしなどのルール、好み）と旅行は、あなたのスマートフォンのブラウザに保存されます。Noren のサーバーには保存されません。
- **プランを作るとき**、あなたのスマートフォンは、名前もラベルもないパーティーと、道筋と日にちを Noren のサーバーに送ります。サーバーは場所を選ぶために使い、保存しません。`[[OWNER/CODE CHECK: サーバーがプランや道筋・日にちを保存するかは未確認。保存しない前提で書いています。コードで確認する。]]`
- **「自分の言葉」の欄。** この欄に入力または音声で書いて読ませると、その言葉とプランの概要が、Noren が使う AI（アメリカの Anthropic）に送られ、選択に変えられます。パーティーは AI に送られません。アレルギーや食事など、この欄に書いたことは言葉と一緒に AI に届きます。音声は「AI とあなたの言葉」に書いたとおりに扱います。
- **健康と信条。** 体の不自由やアレルギーは健康に関する情報で、ハラールのような食事は宗教上の信条を示すことがあります。書いてよいと思うときだけ書いてください。パーティーは誰にも送られませんが、「自分の言葉」の欄は送られます。`[[OWNER: 同法が適用されるなら、機微なデータには40条により明示的な同意が必要。その取り方をここに書く。]]`
- **子ども。** パーティーの説明は、子どもも含め、大人が、プランに必要なことだけを書きます。子どものアカウントはありません。
- **非公開リンク。** プランを共有するリンクを作ると、共有すると決めたものを Noren が保存します。特定の旅行者に結びつくルールや名前は保存しません。リンクを知っている人は、あなたが旅行画面でオフにするまで見られます。オフにするとすぐに使えなくなります。
- **上限。** 一日に作るプランとリンクの数を、上限を守るためにアカウントごとに数えます。

### Bahasa Melayu (draf mesin; belum disemak oleh penutur Bahasa Melayu)

**Tajuk: Rancangan dan perjalanan**

- **Kumpulan anda kekal pada telefon anda.** Penerangan kumpulan anda (siapa yang melancong, umur, peraturan seperti diet atau akses tanpa tangga, dan kegemaran) dan perjalanan anda disimpan pada telefon anda sendiri, dalam pelayar. Pelayan Noren tidak menyimpannya.
- **Untuk membuat rancangan,** telefon anda menghantar kumpulan tanpa nama dan tanpa label, serta laluan dan hari, kepada pelayan Noren. Pelayan menggunakannya untuk memilih tempat dan tidak menyimpannya. `[[OWNER/CODE CHECK: belum disahkan sama ada pelayan menyimpan rancangan atau laluan dan hari; teks ini menganggap ia tidak menyimpan. Sahkan dengan kod.]]`
- **Kotak "kata-kata sendiri".** Jika anda menaip atau bercakap dalam kotak "kata-kata sendiri" dan meminta Noren membacanya, kata-kata itu dan ringkasan rancangan dihantar kepada perkhidmatan AI yang digunakan Noren, Anthropic di Amerika Syarikat, untuk dijadikan pilihan. AI tidak pernah dihantar kumpulan itu. Alahan, diet atau apa-apa lain yang anda tulis dalam kotak itu dihantar kepada AI bersama kata-kata itu. Pertuturan berfungsi seperti yang diterangkan di bawah "AI dan kata-kata anda".
- **Kesihatan dan kepercayaan.** Keperluan mobiliti atau alahan ialah maklumat kesihatan, dan diet seperti halal boleh menunjukkan kepercayaan agama. Tulis hanya jika anda selesa; kumpulan tidak dihantar kepada sesiapa, tetapi kotak "kata-kata sendiri" dihantar. `[[OWNER: jika Akta terpakai, seksyen 40 memerlukan persetujuan nyata untuk data sensitif; nyatakan cara Noren memintanya.]]`
- **Kanak-kanak.** Seorang dewasa menerangkan kumpulan itu, termasuk kanak-kanak, dan memberi hanya apa yang diperlukan rancangan. Kanak-kanak tiada akaun.
- **Pautan persendirian.** Jika anda membuat pautan untuk berkongsi rancangan, Noren menyimpan apa yang anda pilih untuk dikongsi, tanpa peraturan atau nama yang terikat pada mana-mana pelancong. Sesiapa yang ada pautan itu boleh melihatnya sehingga anda mematikannya daripada perjalanan anda; selepas itu ia berhenti berfungsi serta-merta.
- **Had.** Noren mengira bilangan rancangan dan pautan yang dibuat oleh setiap akaun dalam sehari, untuk kekal dalam had.

### Terms line for `trip` (section `planner`, shown while on)

- **English**: A plan is a suggestion drawn from places members have written about. It is not a promise that a place is open, suitable or safe. Check before you go, and do not rely on it for a medical, dietary or safety need.
- **日本語**：プランは、会員が書いた場所から引いた提案です。その場所が開いている、合っている、安全だという約束ではありません。出かける前に確かめ、医療・食事・安全に関わる必要のためにこれだけに頼らないでください。
- **Bahasa Melayu (draf mesin)**: Rancangan ialah cadangan yang diambil daripada tempat yang ditulis oleh ahli. Ia bukan jaminan bahawa sesuatu tempat dibuka, sesuai atau selamat. Semak sebelum anda pergi, dan jangan bergantung padanya untuk keperluan perubatan, diet atau keselamatan.

---

## Check before shipping

- Held against the code at the commit that turns each switch on (FR-126): especially that the server does not store the party, the AI is never sent the party, and a private link stores no rule tied to a traveller. If the code differs, change the words, not the other way round.
- A new `documentsVersion` in the release that turns on `malaysia`, `facts` or `trip`.
- The Japanese read by a native speaker; the Malay read by a Malay speaker; both labelled unreviewed until then.
- A lawyer's read, if the owner wants one. This draft has none.
