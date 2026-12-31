# BoundFor

A college decision hub for students and parents. Plain HTML, CSS and JavaScript on Firebase (JavaScript SDK 13.5.1). There is no build step.

The website runs on GitHub Pages. Firebase provides Google sign-in and the database only.

## Set up Firebase (once)

1. **Create a new project** at https://console.firebase.google.com, used only by BoundFor. Its rules must not replace another app's rules. The free Spark plan is enough.
2. **Turn on Google sign-in.** Authentication > Sign-in method > Google > Enable.
3. **Allow the website's address.** Authentication > Settings > Authorized domains > Add domain: `YOUR-USERNAME.github.io`, with no `https://` and no folder name. Sign-in fails without this.
4. **Create the database.** Firestore Database > Create database > Production mode. Pick a location near you. It cannot be changed later.
5. **Publish the privacy rules.** Firestore Database > Rules. Replace everything there with the contents of `firestore.rules`, then Publish. **Do this again whenever that file changes. Pushing to GitHub does not update the rules, and they are what keeps each family's data private.**
6. **Make yourself the first administrator.** Firestore Database > Data > Start collection. Collection ID: `admins`. Document ID: your Google email in lowercase. Save it with no fields. You can add other administrators inside the app later.
7. **Register the web app.** Project settings > Your apps > Web. Leave Firebase Hosting unticked. The `firebaseConfig` object goes in `js/config.js`. It is already filled in for the project `boundfor-5b8f6`.

The config values are meant to be public. GitHub may still email a warning about a Google API key. To limit the key to this site, open Google Cloud console > APIs & Services > Credentials > the browser key > Websites, and add `https://YOUR-USERNAME.github.io/*` and `https://boundfor-5b8f6.firebaseapp.com/*`. Never commit a service account key.

## Publish on GitHub Pages (once)

1. In the GitHub repo, open Settings > Pages and set Source to **GitHub Actions**.
2. Push to `main`. The workflow in `.github/workflows/pages.yml` runs the tests and publishes the app files. The tests, rules and this file stay in the repo and are left out of the site. Later pushes publish by themselves.
3. The site appears at `https://YOUR-USERNAME.github.io/REPO-NAME/`. The Actions tab shows progress.

GitHub Pages needs a public repo on GitHub's free plan. The website is public either way, and family data is never in the repo.

Then get a free College Scorecard key at https://api.data.gov/signup/ and paste it on the Admin page. Without it, lookups use a shared key that allows only a few requests an hour.

## Installing it on a phone

BoundFor installs from the browser. It is not in the App Store or Google Play.

- **iPhone and iPad:** open the site in Safari, tap Share, then "Add to Home Screen".
- **Android:** open the site in Chrome and choose "Install app" from the account menu, or accept Chrome's own prompt.
- **Computer:** open the site in Chrome or Edge and use the install icon in the address bar.

Google sign-in opens in a pop-up window. If it does not work inside the installed iPhone app, use the site in Safari.

Installed copies update themselves the next time they open with a connection. An app that is already open checks when someone returns to it, and every 15 minutes, and offers a reload when there is a new version. The publishing workflow stamps the version, so there is no number to change. Without a connection, people can look at what was last loaded but cannot save changes. Logging out removes the saved copy from the device.

If you add or rename a file in the app, update the list at the top of `sw.js` and raise the number in `CACHE`.

## Where school details come from

| Detail | Source | Updates |
|---|---|---|
| Costs, graduation, retention, SAT, admission rate | College Scorecard, US Department of Education | Looked up when a college is added |
| Typical price by family income, and the link to the college's net price calculator | College Scorecard. Average yearly price after grants and scholarships, for students with federal aid. Public colleges report in-state students only | Looked up when a college is added, or by a refresh |
| Academic rating, 0 to 100 | Graduation 45%, retention 25%, average SAT 20%, selectivity 10% | Same |
| U.S. News rank | 41 published 2027 ranks are built in. For other schools, the figure in the school's Wikipedia article, if there is one, which may be from an earlier edition | Same, or the Admin page |
| The student's major: whether it is offered, degrees a year, typical pay, typical federal debt | College Scorecard field-of-study data, by federal CIP code. Pay and debt cover students who had federal aid. Small programs are often not reported | Looked up when a college is added, or with "Look up this major" |
| Rank for the major | U.S. News 2027, for business, computer science, economics, engineering, nursing and psychology only. Nursing has the published top 35. The other areas have a few schools each | Admin page, each fall |
| Soccer rating | NCAA RPI place through December 2026 (75%) and win record (25%), men and women | Admin page, each January |
| Track rating | Final FloTrack 2026 outdoor team rankings (about 30 teams for men and for women) and 2026 NCAA outdoor finish (top 10 men's teams, all 33 women's teams) | Admin page, each July |
| Application deadlines | Common App's 2026–27 requirements list, for 444 colleges and students starting in fall 2027. The reply date is the usual May 1 | Edited on the college page. The built-in list needs replacing each fall |
| Financial aid form dates | A December 2026 list compiled from the aid pages of about 120 colleges, for students starting in fall 2027. Towson, Maryland and Boston University were checked against more than one source. Which colleges use the CSS Profile is from College Board's 2027–28 list | Edited on the college page. `ad` and `css` in `data/directory.json` need replacing each fall |
| State aid dates | Federal Student Aid's 2027–28 state list, for states with a firm date. Shown when the student has a college in their own state | `STATE_AID` in `js/calc.js`, each fall |
| Next steps after accepting | A general list built into the app. The deposit starts at May 1, the usual date, except after early decision | "Edit steps" on the student or college page. The list itself is `STEPS` in `js/calc.js` |
| Which teams a school has, and its division | US Department of Education athletics data, 2019 | Edit `data/directory.json` |

**Refresh all colleges** on the Admin page repeats the lookups for every family's colleges. It updates location, published costs, typical prices, academic measures, majors and U.S. News rank. It does not touch costs, ratings or contacts a family entered, and it does not update the rankings file or deadlines.

Ratings read Elite at 85 and up, Strong at 70, Competitive at 45, and Rebuilding below that. A family can replace any rating with its own.

Most track teams, and all soccer teams outside NCAA Division I, show as Not ranked. The 2019 athletics data misses teams that were added or cut since, so check with the school.

## How the money adds up

- Left to pay = cost of attendance minus school scholarships, grants and external scholarships, never below zero.
- Public colleges use in-state tuition when the student's state matches the college's, and out-of-state otherwise. Change the rate with Edit college, for example for a regional exchange or a residency change.
- External scholarships count at every college with an open or accepted offer.
- The four-year view raises costs by 3% a year. Change this on the Admin page.
- Grants from the award letter also lower what is left to pay. Loans and work-study are shown separately and never lower it.
- Scholarships being tracked never count toward costs. Choosing “Won” opens the form to add the amount, and that counts.
- Typical prices by income are averages and are kept out of every total. The app does not ask for or save a family's income.

## Finding scholarships

- The Scholarships page compares a student's details with the list in `js/scholarships.js`. It runs in the browser, and no student details are sent to an outside service.
- Details are optional: GPA, test scores, activities, ethnicity and citizenship. Someone agrees to a short notice first. Family income is never asked for. Scholarships with an income or need rule are labeled.
- Details are saved in `match` on the student's record and tracked scholarships in `tracked`, so the student's own privacy rules cover both.
- The list needs checking by hand. Compare each entry with its provider's page, update it, then change `CHECKED`, the “last refreshed” date and time on the Scholarships and Admin pages. Write it in UTC, like `2026-12-31T02:16Z`. Each person sees it in their own time zone. A date is for the class in `cls`. Later classes see it as an expected date until the entry is updated. Never reuse an `id`.
- On the Admin page, an administrator can hide every scholarship that requires financial need, for all families. The choice is `needAwards` in `config/app`. Entries that require it use `must()` in the list.

## Who can see what

- A student and the parents linked to them can see and edit that student's records.
- A code works only for someone who has signed in. Replace it at any time. Students do that on their Profile page, parents on the student's dashboard.
- Only the student, or the parent who created the record, can delete it or remove another parent. Any parent can leave.
- Administrators can see and change every record.

## Files

- People can export their own data as an Excel file, and delete their account, on the Profile page. Parents delete a single student there too. A student's record goes with them. A parent's students stay if anyone else is linked. Backup files made earlier still hold the deleted records, and importing one brings them back, so delete old backups.
- The What’s new page is the list in `js/changes.js`. Only people signed in to their own account see it. Add an entry with every change families would notice, dated the day it goes live.
- The Privacy page is `PRIVACY` in `js/app.js`. Update it, and its date, whenever the app stores or sends something new.
- Backups are locked with a password chosen at export (AES-256, `lock.js`). A lost password cannot be recovered. Backups from before this change are plain files and still import.
- Nothing is backed up automatically. The Admin link shows a dot when no backup has been exported for 30 days.
- Administrators can open, change and delete any record from Records. An account can be administrator only, with no parent or student pages. Deleting an account there removes its data. The Google sign-in itself is deleted in the Firebase console, under Authentication.
- Records shows when each account was last active and last logged in. Each person's Profile page shows their own last login. Times are saved in UTC and shown in the viewer's timezone. Last active is saved at most every 15 minutes. Staying signed in does not count as a new login. Both need the current `firestore.rules`.
- Dark mode follows the device unless someone picks Light or Dark in the account menu. The choice is kept on that device. Colors are the variables at the top of `css/app.css`. Printing always uses the light colors.
- New families need an invitation, made on the Admin page. A family's student code also works, so parents and students can join each other. Administrators and people who already have a profile need neither. The database rules enforce this, so publish `firestore.rules` whenever it changes.
- Visitors can look around without an account from the sign-in page. You can also share `YOUR-SITE/?preview=parent`, or `?preview=maya`, `jordan` or `jackson` for one of the sample students
- `js/app.js` pages, `calc.js` money and ratings, `lookup.js` school details, `store-firebase.js` database, `store-demo.js` sample data
- `firestore.rules` privacy rules
- `tests/` run `node --test tests/calc.test.mjs`. `rules.test.mjs` has its own instructions at the top.
- `js/majors.js` the list of majors
