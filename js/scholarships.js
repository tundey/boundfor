// The scholarship list, and how a student is matched to it. Everything here runs in the browser: no student details are sent anywhere.
//
// Each entry:
//   id      letters and numbers only. It is saved with a family's tracked scholarships, so never change or reuse one
//   due     the last date the provider gave, yyyy-mm-dd, for the high school class in cls. Later classes see it as an expected date
//   opens   when applications open, if that is still ahead
//   any     open to students before senior year too
//   gpa     lowest GPA. weighted: the provider counts a weighted one
//   sat/act lowest scores, either one is enough. test: any score will do
//   states, majors (CIP codes, or the start of one), eth, cit ('us' citizens only, 'pr' permanent residents too, citMore: some others too)
//   flags   things BoundFor does not ask about, shown for the family to check. need() covers income and need. must() means the
//           scholarship requires it, so an administrator can hide it from everyone
//   likes   activities the provider says it looks for
//   note    anything about the date or rules a family should know
import { entryYear } from './calc.js';

export const CHECKED = '2026-12-31T02:16Z';   // when every entry was last compared with its source, in UTC. Pages show it in the reader's own time zone
export const ETH = { black: 'Black or African American', aian: 'American Indian or Alaska Native', nhpi: 'Native Hawaiian or Pacific Islander', mena: 'Middle Eastern or North African', hisp: 'Hispanic or Latino', asian: 'Asian', white: 'White', more: 'Another background' };   // this order takes the fewest lines: two on a laptop, six on a phone
export const CIT = { us: 'U.S. citizen', pr: 'Permanent resident', other: 'Another status' };
export const ACTS = { service: 'Community service', lead: 'Leadership', sport: 'Sports', stem: 'STEM or robotics', arts: 'Arts or music', write: 'Writing or speech', job: 'Paid job' };
const need = text => ({ kind: 'money', text }), must = text => ({ kind: 'money', text, must: true }), also = text => ({ kind: 'other', text });
const TECH = ['11', '3070', '1409', '1410', '1419', '1435', '1441', '1442', '1447'], MAKE = ['1401', '1419', '1435', '1436', '1441', '1442', '1500', '1504', '1506', '1508', '1599', '4805'], CHEM = ['4005', '2602', '1407', '1405', '1414', '1418', '1425', '1443', '1444', '4010', '2610', '0301'];

export const LIST = [
  { id: 'amazon', name: 'Amazon Future Engineer Scholarship', by: 'Amazon', url: 'https://scholarshipamerica.org/scholarship/amazonfutureengineer/', amount: 'Up to $10,000 a year for four years', cls: 2027, due: '2027-01-05', gpa: 2.3, majors: TECH, majorText: 'Computer science, engineering and related majors', flags: [must('Financial need'), also('A dual-enrollment computer science or engineering course, or Amazon’s own assessment'), also('Must be authorized to work in the U.S.')], likes: ['stem'], note: 'Due at 3 PM Central.' },
  { id: 'livemas', name: 'Live Más Scholarship', by: 'Taco Bell Foundation', url: 'https://www.tacobellfoundation.org/live-mas-scholarship/', amount: 'Past awards of $25,000', cls: 2027, due: '2027-01-05', flags: [need('Financial need is one factor'), also('Ages 16 to 26'), also('Asks for a short video')], note: 'Due at 5 PM Pacific. No GPA or test scores needed.' },
  { id: 'gereagan', name: 'GE-Reagan Foundation Scholarship', by: 'Ronald Reagan Presidential Foundation', url: 'https://www.reaganfoundation.org/education/ge-reagan-foundation-scholarship', amount: '$10,000 a year, renewable for up to four years', cls: 2027, due: '2027-01-07', gpa: 3, cit: 'us', flags: [also('Full time at a four-year college')], likes: ['lead', 'service', 'job'], note: 'Due at 3 PM Eastern.' },
  { id: 'jfkessay', name: 'Profile in Courage Essay Contest', by: 'JFK Library', url: 'https://www.jfklibrary.org/learn/education/profile-in-courage-essay-contest/getting-started', amount: '$10,000 first prize, others from $1,000', cls: 2027, any: true, due: '2027-01-11', flags: [also('Essay on an elected official’s act of courage')], likes: ['write'] },
  { id: 'jrf', name: 'JRF Scholars Program', by: 'Jackie Robinson Foundation', url: 'https://jackierobinson.org/apply/', amount: 'Several years of support. Amount not listed', cls: 2027, due: '2027-01-14', cit: 'us', flags: [must('Financial need'), also('Four-year college')], likes: ['lead', 'service'], note: 'Due at 5 PM Eastern. It also needs the CSS Profile, now due January 29.' },
  { id: 'washcross', name: 'Washington Crossing Foundation Scholarship', by: 'Washington Crossing Foundation', url: 'https://www.gwcf.org/scholarship', amount: '$1,000 to $10,000', cls: 2027, due: '2027-01-15', cit: 'us', flags: [also('Must plan a career in government service')], likes: ['lead', 'write'], note: 'Sent by mail and postmarked by this date.' },
  { id: 'apia', name: 'APIA Scholarship', by: 'APIA Scholars', url: 'https://apiascholars.org/scholarship/', amount: '$2,500 to $20,000', cls: 2027, due: '2027-01-15', cit: 'pr', citMore: true, flags: [must('High financial need'), also('Serves Asian and Pacific Islander students. The page lists no ethnicity rule')] },
  { id: 'sme', name: 'SME Education Foundation Scholarships', by: 'SME Education Foundation', url: 'https://www.smeef.org/scholarships/', amount: '$2,500 to $20,000', cls: 2027, due: '2027-02-01', majors: MAKE, majorText: 'Manufacturing engineering and technology', likes: ['stem'] },
  { id: 'jimmyrane', name: 'Jimmy Rane Foundation Scholarship', by: 'Jimmy Rane Foundation', url: 'https://www.jimmyranefoundation.org/scholarship-faqs', amount: '$500 to $6,000 a year for up to four years', cls: 2027, due: '2027-02-05', gpa: 3, cit: 'pr', states: 'AL AR DE DC FL GA IL IN IA KS KY LA MD MS MO NE NJ NY NC OH OK PA SC TN TX VA WV'.split(' '), flags: [need('Financial need is an important factor'), also('No older than 20 on August 1, 2027')], note: 'Recommendations are due February 10.' },
  { id: 'hsf', name: 'HSF Scholar Program', by: 'Hispanic Scholarship Fund', url: 'https://www.hsf.net/scholarship', amount: '$500 to $5,000', cls: 2027, opens: '2027-01-05', due: '2027-02-15', gpa: 3, cit: 'pr', citMore: true, flags: [need('Amount depends on financial need'), also('Open to all backgrounds, with a commitment to the Hispanic community'), also('FAFSA required')], likes: ['lead', 'service'] },
  { id: 'davidson', name: 'Davidson Fellows Scholarship', by: 'Davidson Institute', url: 'https://www.davidsongifted.org/gifted-programs/fellows-scholarship/eligibility/how-to-apply/', amount: '$25,000, $50,000 or $100,000', cls: 2027, any: true, due: '2027-02-17', cit: 'pr', flags: [also('A major finished project in science, technology, math, music, literature or philosophy'), also('Age 18 or younger')], likes: ['stem', 'arts', 'write'] },
  { id: 'central', name: 'Central Scholarship', by: 'Central Scholarship, Maryland', url: 'https://central-scholarship.org/eligibility-faq', amount: '$1,000 to $11,000', cls: 2027, due: '2027-03-01', gpa: 2.8, cit: 'pr', states: ['MD'], note: '2.8 is the GPA the provider calls competitive.' },
  { id: 'mdsenate', name: 'Maryland Senatorial Scholarship', by: 'Your state senator', url: 'https://mhec.maryland.gov/Preparing/Pages/FinancialAid/ProgramDescriptions/prog_senatorial.aspx', amount: '$400 to $14,086 a year in 2026–27', cls: 2027, due: '2027-03-01', states: ['MD'], instate: 'MD', flags: [need('Need counts when the state picks the winners')], note: 'March 1 is the FAFSA date. Your senator sets the application date, so ask their office.' },
  { id: 'mddelegate', name: 'Maryland Delegate Scholarship', by: 'Your state delegate', url: 'https://mhec.maryland.gov/Preparing/Pages/FinancialAid/ProgramDescriptions/prog_delegate.aspx', amount: '$200 to $14,086 a year in 2026–27', cls: 2027, due: '2027-03-01', states: ['MD'], instate: 'MD', flags: [need('Need counts when the state picks the winners')], note: 'March 1 is the FAFSA date. Each delegate sets their own application date, so ask their office.' },
  { id: 'mdaccess', name: 'Guaranteed Access Grant', by: 'Maryland Higher Education Commission', url: 'https://mhec.maryland.gov/preparing/Pages/FinancialAid/ProgramDescriptions/prog_gagrant.aspx', amount: 'Up to $18,000 a year in 2026–27', cls: 2027, due: '2027-03-01', states: ['MD'], instate: 'MD', flags: [must('Low income limit. It was $40,560 for a family of four in 2026–27')], note: 'File the FAFSA by this date. The rules for 2027–28 are not posted yet.' },
  { id: 'acs', name: 'ACS Scholars Program', by: 'American Chemical Society', url: 'https://bigfuture.collegeboard.org/scholarships/american-chemical-society-scholars-program', amount: 'Amount not listed', cls: 2027, due: '2027-03-01', gpa: 3, cit: 'pr', majors: CHEM, majorText: 'Chemistry and related sciences', likes: ['service', 'lead', 'stem'], note: 'Details come from College Board’s listing. Confirm them with the society.' },
  { id: 'afateen', name: 'Teen Alzheimer’s Awareness Scholarship', by: 'Alzheimer’s Foundation of America', url: 'https://alzfdn.org/scholarship/', amount: 'Top prize was $5,000 in 2026', cls: 2027, due: '2027-03-01', cit: 'us', flags: [also('For students affected by Alzheimer’s or another dementia'), also('College right after high school')], likes: ['write'], note: 'Due at 5 PM Eastern.' },
  { id: 'armyrotc', name: 'Army ROTC Four-Year Scholarship', by: 'U.S. Army', url: 'https://goarmy.com/rotc/scholarship', amount: 'Tuition or housing, plus $420 a month and $1,200 a year for books', cls: 2027, due: '2027-03-08', gpa: 2.5, test: true, cit: 'us', flags: [also('Eight-year Army service commitment'), also('Medical and fitness tests')], likes: ['sport', 'lead'], note: 'This is the last round. An earlier one closes January 18. The dates are from an ROTC guide, so confirm them with the Army.' },
  { id: 'dominion', name: 'Educational Equity Scholarship', by: 'Dominion Energy', url: 'https://www.dominionenergy.com/about/our-company/charitable-foundation/educational-equity-scholarships', amount: '$10,000 for a four-year college, $5,000 for a two-year', cls: 2027, due: '2027-03-12', gpa: 3, states: ['CT', 'VA', 'MD', 'NC', 'SC', 'WV'], flags: [also('Open to all backgrounds')], unsure: true, note: 'The page says March 12 without a year, so confirm it before you plan around it.' },
  { id: 'swe', name: 'SWE Emerging First Year Scholars', by: 'Society of Women Engineers', url: 'https://swe.org/scholarships/', amount: 'Many awards. Amounts vary', cls: 2027, opens: '2027-02-08', due: '2027-03-31', majors: ['11', '14', '15'], majorText: 'Engineering and computer science', flags: [also('From a group that supports women in engineering. Check who may apply')], likes: ['stem'] },
  { id: 'aicf', name: 'American Indian College Fund Scholarships', by: 'American Indian College Fund', url: 'https://collegefund.org/students/scholarships/hs-students/', amount: '$2,000 to $3,000 on average', cls: 2027, opens: '2027-02-01', due: '2027-05-31', gpa: 2, eth: ['aian'], flags: [also('Enrolled in a tribe, or descended from an enrolled member')], unsure: true, note: 'The page gives May 31 each year as the first review date.' },
  { id: 'howard', name: 'Community Foundation of Howard County Scholarships', by: 'Community Foundation of Howard County', url: 'https://cfhoco.org/grants-and-scholarships/scholarships/', amount: 'Several funds. Amounts vary', cls: 2027, due: '', states: ['MD'], flags: [also('Howard County seniors only')], note: 'Opens in February 2027. The dates are not posted yet.' },
  { id: 'mdshortage', name: 'Workforce Shortage Student Assistance Grant', by: 'Maryland Higher Education Commission', url: 'https://mhec.maryland.gov/preparing/Pages/FinancialAid/ProgramDescriptions/prog_WSSAG.aspx', amount: '$4,000 a year at a four-year college, $2,000 at a community college', cls: 2027, due: '', states: ['MD'], instate: 'MD', majors: ['13', '5138', '5123', '4407'], majorText: 'Nursing, teaching and other shortage fields', flags: [need('Need counts, along with grades'), also('Must work in Maryland in that field afterward')], note: 'Last year it opened January 15. The 2027–28 dates are not posted yet.' },
  { id: 'mdteach', name: 'Teaching Fellows for Maryland', by: 'Maryland Higher Education Commission', url: 'https://mhec.maryland.gov/preparing/Pages/TeachingFellowsMDScholarship.aspx', amount: 'Full tuition, fees, room and board at a public college', cls: 2027, due: '', states: ['MD'], instate: 'MD', majors: ['13'], majorText: 'Teaching', flags: [also('Must teach in a Maryland public school afterward')], note: 'Last year it opened January 15. The 2027–28 dates are not posted yet.' },
  // Closed for the class of 2027. Younger students see when the next round is expected.
  { id: 'gates', name: 'The Gates Scholarship', by: 'Gates Foundation', url: 'https://www.thegatesscholarship.org/scholarship', amount: 'Full cost of attendance after other aid', cls: 2027, due: '2026-09-15', gpa: 3.3, weighted: true, cit: 'pr', flags: [must('Must qualify for a Pell Grant')], likes: ['lead', 'service'] },
  { id: 'cocacola', name: 'Coca-Cola Scholars Program', by: 'Coca-Cola Scholars Foundation', url: 'https://www.coca-colascholarsfoundation.org/apply/', amount: '$20,000', cls: 2027, due: '2026-09-30', gpa: 3, cit: 'pr', citMore: true, likes: ['lead', 'service'] },
  { id: 'cooke', name: 'Cooke College Scholarship', by: 'Jack Kent Cooke Foundation', url: 'https://www.jkcf.org/our-scholarships/college-scholarship-program/how-to-apply/', amount: 'Up to $55,000 a year', cls: 2027, due: '2026-11-11', gpa: 3.75, flags: [must('Family income up to $95,000')] },
  { id: 'elks', name: 'Most Valuable Student Scholarship', by: 'Elks National Foundation', url: 'https://www.elks.org/scholars/scholarships/MVS.cfm', amount: '$1,000 to $7,500 a year for four years', cls: 2027, due: '2026-11-12', cit: 'us', flags: [also('Four-year college')], likes: ['lead', 'service'] },
  { id: 'ronbrown', name: 'Ron Brown Scholarship', by: 'Ron Brown Scholar Program', url: 'https://ronbrown.org/apply/faq/', amount: '$40,000 over four years', cls: 2027, due: '2026-12-01', cit: 'pr', eth: ['black'], flags: [must('Financial need')], likes: ['lead', 'service'] },
  { id: 'afrotc', name: 'Air Force ROTC High School Scholarship', by: 'U.S. Air Force', url: 'https://www.afrotc.com/scholarships/high-school/', amount: 'Tuition, plus a monthly stipend and money for books', cls: 2027, due: '2026-12-11', gpa: 3.3, sat: 1310, act: 28, cit: 'us', flags: [also('Air Force service commitment'), also('Fitness test')], likes: ['sport', 'lead', 'stem'], note: 'Details are from ROTC guides, so confirm them with the Air Force.' },
  { id: 'horatio', name: 'Horatio Alger National Scholarship', by: 'Horatio Alger Association', url: 'https://horatioalger.org/scholarships-and-services/undergraduate-scholarships/', amount: '$25,000', cls: 2028, due: '2027-03-01', gpa: 2.5, cit: 'us', flags: [must('Family income of $100,000 or less'), also('For students who have overcome hardship')], likes: ['service'], note: 'Apply in junior year. The date is from a scholarship guide, so confirm it with the provider.' },
  { id: 'bigfuture', name: 'BigFuture Scholarships', by: 'College Board', url: 'https://bigfuture.collegeboard.org/pay-for-college/bigfuture-scholarships-2028', amount: 'Monthly drawings for $500 and $40,000', cls: 2028, due: '2027-06-30', flags: [need('Families earning under $60,000 can get better odds')], note: 'A drawing, with no essay or GPA. This date is for the first step, a list of three colleges.' }
];

export const needsNeed = x => (x.flags || []).some(f => f.must);

const shift = (d, n) => { const [y, m, day] = d.split('-'); return `${+y + n}-${m}-${m === '02' && day === '29' ? '28' : day}`; };
// When this student can apply. expected: worked out from an earlier class. closed: their chance has passed.
export function dateFor(x, year, today) {
  const max = year - x.cls; if (max < 0) return { due: '', closed: true, expected: false };
  if (!x.due) return { due: '', closed: false, expected: max > 0, opens: '' };
  for (let n = x.any ? 0 : max; n <= max; n++) { const due = shift(x.due, n); if (due >= today) { const opens = x.opens ? shift(x.opens, n) : ''; return { due, closed: false, expected: n > 0 || !!x.unsure, opens: opens > today ? opens : '' }; } }
  return { due: shift(x.due, max), closed: true, expected: false };
}

const num = v => v === '' || v == null || isNaN(v) ? null : Number(v);
// Compares one scholarship with one student. group is fit, ask (a detail is missing), no, or closed.
export function match(x, s, today, stateName = k => k) {
  const m = s.match || {}, year = entryYear(s, today), when = dateFor(x, year, today), why = [], ask = [], no = [];
  if (x.gpa) {
    const plain = num(m.gpa), g = x.weighted ? num(m.gpaW) ?? plain : plain, short = x.gpa.toFixed(2).replace(/0$/, '');
    if (g == null) ask.push(x.weighted ? 'weighted GPA' : 'GPA'); else if (g >= x.gpa) why.push(`GPA of ${short} or higher`);
    else if (x.weighted && num(m.gpaW) == null) ask.push('weighted GPA'); else no.push(`Needs a ${short} GPA`);
  }
  if (x.sat || x.test) {
    const sat = num(m.sat), act = num(m.act), has = sat != null || act != null;
    if (!has) ask.push('SAT or ACT score'); else if (x.test) why.push('Has an SAT or ACT score');
    else if (sat >= x.sat || act >= x.act) why.push(`SAT of ${x.sat} or ACT of ${x.act}`); else no.push(`Needs an SAT of ${x.sat} or ACT of ${x.act}`);
  }
  if (x.states) { const names = x.states.length > 6 ? `Open to ${stateName(s.state)} students` : `${stateName(s.state)} resident`;
    if (!s.state) ask.push('state'); else if (x.states.includes(s.state)) why.push(names); else no.push(x.states.length > 6 ? `Not open in ${stateName(s.state)}` : `For ${x.states.map(stateName).join(', ')} residents`); }
  if (x.majors) { const known = s.major && s.major !== 'undecided';
    if (!known) ask.push('intended major'); else if (x.majors.some(c => s.major.startsWith(c))) why.push('Fits the intended major'); else no.push(`For ${x.majorText[0].toLowerCase() + x.majorText.slice(1)}`); }
  if (x.eth) { const e = m.eth || [], names = x.eth.map(k => ETH[k]).join(' or ');
    if (e.some(k => x.eth.includes(k))) why.push(`For ${names} students`); else if (!e.length) ask.push('ethnicity'); else no.push(`For ${names} students`); }
  const flags = [...(x.flags || [])];
  if (x.cit) { if (!m.cit) ask.push('citizenship'); else if (m.cit === 'us' || m.cit === 'pr' && x.cit === 'pr') why.push(CIT[m.cit]);
    else if (x.citMore) flags.push({ kind: 'other', text: 'Some other immigration statuses qualify. Check the rules' }); else no.push(x.cit === 'us' ? 'U.S. citizens only' : 'U.S. citizens and permanent residents only'); }
  if (x.instate) { if ((s.colleges || []).some(c => c.state === x.instate && !['denied', 'declined'].includes(c.status))) why.push(`Has a ${stateName(x.instate)} college on the list`); else flags.push({ kind: 'other', text: `Must attend a ${stateName(x.instate)} college` }); }
  const likes = (x.likes || []).filter(k => (m.acts || []).includes(k)); if (likes.length) why.push(`Looks for ${likes.map(k => ACTS[k].replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase())).join(' and ')}`);
  if (x.any || !x.any && !why.length) why.push(x.any ? 'Open to any high school grade' : `Open to the class of ${year}`);
  return { x, ...when, why, ask, no, flags, group: when.closed ? 'closed' : no.length ? 'no' : ask.length ? 'ask' : 'fit' };
}
const later = '9999';
// showNeed false leaves out every scholarship that requires financial need.
export function matchAll(s, today, stateName, showNeed = true) {
  const all = LIST.filter(x => showNeed || !needsNeed(x)).map(x => match(x, s, today, stateName)).sort((a, b) => (a.due || later).localeCompare(b.due || later) || a.x.name.localeCompare(b.x.name));
  return Object.fromEntries(['fit', 'ask', 'no', 'closed'].map(k => [k, all.filter(r => r.group === k)]));
}

/* ---------- the family's own list ---------- */
// student.tracked is { id: { name, status, date } }. date is one the family entered, and wins over the list.
export const TRACK = { plan: 'Planning to apply', applied: 'Applied', won: 'Won', lost: 'Not awarded' };
export function tracked(s, today) {
  return Object.entries(s.tracked || {}).map(([id, t]) => { const x = LIST.find(x => x.id === id), w = x ? dateFor(x, entryYear(s, today), today) : { due: '' };
    return { id, x, name: x?.name || t.name, status: t.status in TRACK ? t.status : 'plan', due: t.date || w.due, expected: !t.date && !!w.expected && !!w.due, own: !!t.date }; }).sort((a, b) => (a.due || later).localeCompare(b.due || later) || a.name.localeCompare(b.name));
}
// The same shape as deadlines() in calc.js, for the dashboard line, the calendar file and the export.
export const awardDates = (s, today) => tracked(s, today).filter(t => t.due && t.status !== 'lost').map(t => ({ key: 'sch-' + t.id, name: `${t.name}${t.expected ? ' (expected)' : ''}`, date: t.due, done: t.status !== 'plan', source: 'award', college: { id: '', name: '' } }));
