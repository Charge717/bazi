<div align="center">

<picture><source media="(prefers-color-scheme: dark)" srcset="./docs/images/banner-dark.png"><img src="./docs/images/banner-light.png" width="100%" alt="Trace the heavens with precision; know where to stop before fate."></picture>

<p><a href="./README.md">繁體中文</a> ・ <b>English</b> ・ <a href="./README.ja.md">日本語</a> ・ <a href="./README.ko.md">한국어</a></p>

<h1>Ziping BaZi</h1>

<p><i>Trace the heavens with precision; know where to stop before fate.</i></p>

<p>A purely client-side web tool for casting Ziping BaZi (子平八字) charts from astronomical solar terms and true solar time, usable online or offline as a single file.</p>

<p><a href="https://charge717.github.io/bazi/"><b>Open Chart</b></a>　｜　<a href="https://charge717.github.io/bazi/bazi_chart.html" download>Download Offline Version</a></p>

</div>

## Origin: The Split Mountain and the Great Going Home

Shortly before falling ill, the Tang dynasty Palace Censor Li Xuzhong told his friends Wei Zhongxing and Han Yu of a dream: "I dreamed that a great mountain split open, and a reddish-yellow substance like gold flowed out. A figure at my left said, 'This is what is called the Great Return; it is now the third time.'" (吾夢大山裂，流出赤黃物如金。左人曰，是所謂大還者，今三矣。) The figure at his left was someone standing beside him; in Daoist alchemy, *da huan* (大還), the Great Return, refers to the reverted elixir, the sign that the alchemical pill is complete.

Li Xuzhong, whose courtesy name was Changrong, passed the imperial *jinshi* examination. What we know of his life comes from Han Yu's *Epitaph for Palace Censor Li*. Han Yu writes that his learning left nothing unmastered, and that he went deepest into the books of the Five Elements (五行). From the Heavenly Stems and Earthly Branches (干支) assigned to the year, month, and day of a person's birth, weighing their generation and overcoming, their waxing, flourishing, decline, and exhaustion, he deduced longevity or early death, eminence or obscurity, fortune or adversity, naming the year and season in advance and missing no more than one or two in a hundred.

Even those charged with watching the heavens and keeping the calendar could not measure themselves against him. As the epitaph records, "Neither the star officials nor the old masters of the calendar could match him, hit for hit and miss for miss." (星官曆翁，莫能與其校得失。)

He was deeply devoted to his family. Of six brothers, four died before him, and he provided food and clothing for their widowed wives and orphaned children. While his peers competed to remain at the imperial court, he requested a post in the Eastern Capital of Luoyang so that he might look after his household. In the epitaph, Han Yu praised his kindness.

Yet this scholar, who calculated the fortunes of others with such accuracy, put his faith in the teachings of Daoist adepts. In Shu he obtained a secret formula said to turn mercury into gold, which he ingested in pursuit of immortality. Having reckoned the lifespans of a hundred others, why did he still turn to elixirs in search of endless life?

In the eighth year of the Yuanhe reign, 813 CE, he was summoned by imperial decree to the capital. A month later, a carbuncle broke out on his back. He died on the *yiyou* day of the sixth month, at the age of fifty-two.

Afterward, Han Yu read the dream in hindsight: "A mountain is Gen, and Gen stands for the back; to split and flow with reddish yellow is the image of a carbuncle. The Great Return is the Great Going Home. It was telling him." (山者艮，艮為背，裂而流赤黃，疽象也。大還者，大歸也。其告之矣。) The mountain belongs to the trigram Gen (艮), which corresponds to the back; a mountain splitting to seep reddish gold was the image of the carbuncle on his back. What seemed in sleep to be *da huan* (大還), the Great Return of the elixir, was in truth *da gui* (大歸), the Great Going Home, a classical term for death.

The same dream, the same stream of reddish gold. Before his illness, it was read as the elixir nearing completion; only after his death was it known as a mortal sore. *Da huan* (大還) and *da gui* (大歸) share their first character and differ by only one, yet one names the completion of the elixir and the other names death. The sign never altered. What altered were the eyes that read it, and the time that had not yet come to rest.

Even more telling is what the epitaph leaves unwritten. Han Yu recorded the day of his death, the day of his burial, and his age, but neither the date nor the hour of his birth. This ancient master renowned for reading destinies left behind the day he died, and not the moment he was born. Reading his epitaph today, we have no way to cast his chart.

The reader of fates left no chart of his own; he calculated the turns of fortune for others, yet could not see through the mountain of Gen in his own dream. That is the stance of this project. Solar terms and birth hours belong to calendrical reckoning, and the casting of a chart must pursue exactness; the judgments drawn from that chart, standing before the subtle depths of human life, should always remain humble.

## Lineage

In Han Yu's epitaph, Li Xuzhong's method of fate calculation mentions only the year, month, and day, with no reference to the hour of birth. Tradition held that his system did not use the birth hour, and later generations largely followed that view. In the Qing dynasty, however, Ji Yun examined *The Fate Book of Li Xuzhong* (《李虛中命書》) preserved in the *Yongle Encyclopedia* (《永樂大典》) and questioned that received account in his *Notes of the Thatched Cottage of Close Scrutiny* (《閱微草堂筆記》). Whether Li Xuzhong worked with three pillars or four, from year, month, and day to year, month, day, and hour, remains a matter of debate that cannot be settled lightly. The Ziping method (子平法), which established the Four Pillars (四柱) and centered interpretation on the Day Stem (日干) to weigh generation, overcoming, and favorable or unfavorable influences, is traditionally attributed to Xu Ziping. Yet historical records preserve very little of his life, leaving parts of this lineage open to question.

## Six Methods

### Observing the Heavens

Cold and warmth return not by the printed calendar page, but by the fine degrees of the sun's course. Using a truncated VSOP87D series to compute apparent solar ecliptic longitude, including nutation and aberration, the program determines the twenty-four solar terms (二十四節氣) within 40 seconds of the Hong Kong Observatory throughout 2026.

### Fixing the Hour

Clock faces keep even measure, while the sun's shadow shifts with longitude. Historical IANA time zone rules are applied, including Taiwan's daylight saving time from 1945 to 1979 and timekeeping under Japanese rule. Optional true solar time (真太陽時) accounts for longitude and the equation of time; whenever clock time and true solar time yield different pillars, both charts are displayed side by side.

### Raising the Pillars

The Four Pillars stand like the main beams of a house, each bounded by its proper seasonal threshold. The year pillar turns at Start of Spring (立春), and the month pillar at the twelve nodal solar terms (十二節). Day rollover for the Zi hour (子時) can be set to 23:00 or 0:00, after which the Five Tigers Escape (五虎遁) fixes the month stem and the Five Rats Escape (五鼠遁) fixes the hour stem to complete the Eight Characters.

### Reading the Structure

The month command (月令) serves as the guiding thread of the chart, where stems rising into view and those hidden in the branches show clarity or turbidity. Following *Ziping Zhenquan* (《子平真詮》), the program identifies the chart structure (格局) from stems manifested out of the month command, then evaluates support and restraint (扶抑) by weighing whether the Day Master (日主) holds seasonal command, rooting (通根) in the branches, and surrounding support. When supportive strength falls between 45% and 55%, the chart is marked as borderline and an alternative reading is shown alongside.

### Tempering the Climate

Winter water freezes hard and summer fire scorches metal; before all else, a chart seeks balance across cold, heat, dryness, and dampness. Drawing on the 120 configurations of the ten stems across twelve months in *Qiongtong Baojian* (《窮通寶鑑》), the program selects the climatic adjustment (調候) Useful God (用神) and presents it alongside the support and restraint selection, noting each point where lineages diverge.

### Tracing the Cycles

The natal chart is the vessel; the passing cycles are the river's current and wind. The program lays out the ten-year Luck Pillars (大運), annual pillars (流年), monthly pillars (流月), and minor cycles (小運), together with the Ten Gods (十神), Hidden Stems (藏干), Nayin (納音), Twelve Life Stages (十二長生), Void branches (空亡), Symbolic Stars (神煞), and branch interactions of punishment, clash, combination, harm, and meeting (刑沖合害會).

## Casting a Chart

1. Enter a birth time and birthplace using the Gregorian calendar (1900 to 2100), the lunar calendar, or a Four Pillars reverse lookup, and choose whether to apply true solar time.
2. Begin with the four pillars of year, month, day, and hour alongside the Day Master stem and branch, cross-referencing the Ten Gods and Hidden Stems; when clock time and true solar time produce differing pillars, inspect both charts side by side.
3. Expand the reasoning behind structure, climatic adjustment, and support and restraint to review stems manifested from the month command, Day Master strength, borderline alternative readings, and marked divergences between schools.
4. Turn to the Luck Pillars, annual pillars, monthly pillars, and minor cycles, reading them together with the Twelve Life Stages, Void branches, Symbolic Stars, and branch interactions of punishment, clash, combination, harm, and meeting to trace the shifting seasons of each period.

<table>
<tr>
<td width="50%"><img src="./docs/images/desktop-light.png" alt="Light theme, styled after Xuan paper and cinnabar"></td>
<td width="50%"><img src="./docs/images/desktop-dark.png" alt="Dark theme, styled after a nocturnal star chart"></td>
</tr>
<tr>
<td align="center">Light theme, styled after Xuan paper and cinnabar</td>
<td align="center">Dark theme, styled after a nocturnal star chart</td>
</tr>
</table>

<p align="center"><img src="./docs/images/mobile-light.png" width="260" alt="Light theme, styled after Xuan paper and cinnabar">　<img src="./docs/images/mobile-dark.png" width="260" alt="Dark theme, styled after a nocturnal star chart"></p>

<p align="center"><sub>Shown with a built-in sample birth record, not a real person's chart</sub></p>

## Brief Glossary

| Term | Meaning |
|---|---|
| **Day Master 日主** | The Heavenly Stem of the day pillar, representing the native and serving as the center from which all cycles of generation and overcoming are weighed. |
| **Month Command 月令** | The seasonal qi governed by the month branch; it sets the baseline of vigor and decline and serves as the starting point for determining chart structure. |
| **Hidden Stems 藏干** | The Heavenly Stems concealed within each Earthly Branch, distinguished into primary, middle, and residual qi. |
| **Rooting 通根** | The presence of a matching element for a Heavenly Stem among the Hidden Stems of the branches; deeper roots confer steadier strength. |
| **Ten Gods 十神** | The ten relational roles derived from the interaction of yin, yang, generation, and overcoming between the Day Master and every other stem and branch in the chart. |
| **Useful God 用神** | The element on which the chart most relies for balance; methods of selecting it vary by school. |
| **Climatic Adjustment 調候** | The selection of balancing stems to temper the cold, heat, dryness, or dampness of the birth month across the chart as a whole. |
| **Luck Pillars 大運** | Ten-year cycles reckoned forward or backward from the month pillar, shifting the chart's landscape once every decade. |

## How It Was Verified

This project has undergone two forms of verification. First, 11 fictional birth records were checked against existing fate-charting websites: 9 were directly comparable and matched across all four pillars of year, month, day, and hour; the remaining 2 fell within skipped or repeated clock hours during daylight saving transitions, where conventions differ, and were excluded from comparison. Second, an independently written program verified chart structure determination across 3,000 random charts with zero discrepancies. These figures show only that pillar calculation and rule execution behave as specified. They do not prove that fate calculation can predict a human life, nor do they vouch for anyone's fortune or misfortune. What can be verified are astronomical reckoning and code; the turns of human destiny lie beyond what any program can prove.

## Limits

- Assessing strength and selecting a Useful God belong to interpretive schools; the numerical thresholds used here are this project's own conventions rather than fixed values from classical texts, and the textual rules are drawn largely from online compilations rather than collated against manuscript or woodblock facsimiles.
- This tool is offered solely for cultural appreciation and recreation, and should not serve as a basis for medical, legal, investment, or similar decisions.
- The site runs with no backend, no tracking, and no calls to external services; birth records stay strictly in the user's own browser, with the option not to save them at all.
- This repository contains the bundled web release (v2.0.0), ready to use online at https://charge717.github.io/bazi/ or locally through the single-file offline build bazi_chart.html.
- The application interface is currently available only in Traditional Chinese.

## Texts and Data Sources

- Full Text of the Epitaph: [韓愈〈殿中侍御史李君墓誌銘〉](https://zh.wikisource.org/zh-hant/殿中侍御史李君墓誌銘)
- 《子平真詮》・《窮通寶鑑》
- Times of the Twenty-Four Solar Terms: [Hong Kong Observatory](https://www.hko.gov.hk/)
- Historical Time Zone Data: [IANA Time Zone Database](https://www.iana.org/time-zones)
- Planetary Theory: VSOP87D (Bretagnon & Francou, 1988)

## Colophon

> The same mountain split open: hoped for in life as the Great Return, recognized after death as the Great Going Home. This chart asks only that the reckoning be sound, leaving silent whatever fortune or misfortune lies beyond the signs. May whoever opens it know the season, keep humility, and find steady footing as the cycles turn.

## License

Released under the [MIT License](./LICENSE).
