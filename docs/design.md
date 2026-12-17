Smart Student Profile Management System: Design

Date: 2026-12-17 Status: Draft for approval

1. Intent and why

A single school wants one place where teachers, judges and students handle daily academic records: attendance, exam marks and extracurricular results. From those records each student gets ratings (A+, A, B+, B and so on), and the system drafts recommendations to help students who are falling behind. A teacher or coordinator always reviews a draft before it reaches a student or a guardian.

"Smart" here means clear, explainable rules, not prediction. Every flag shows why it was raised.

2. Goals
Store attendance, exam marks and extracurricular ratings per student in one place.
Calculate ratings and attendance percentages automatically.
Draft recommendations when a rating is low, as soon as the data is entered.
Give teachers and coordinators a review queue to approve, edit or reject drafts.
Send monthly attendance SMS messages to guardians after coordinator review.
Let each kind of user see only what they should.

3. Non-goals
No machine learning or prediction. Rules only.
No mobile app and no parent or guardian login. Guardians only receive SMS.
No multiple schools. Single school, a few hundred students.
The system does not create notes, resources, clubs or mentors. The school maintains those lists in the app, and the system matches students to them.
No overall single grade per student (see section 5).

4. Anti-goals (a failure even if it technically works)
Any recommendation reaching a student, or any SMS reaching a guardian, without a person approving it.
A flag with no visible reason.
A student who has never competed being treated as having a "low" extracurricular rating.
Duplicate drafts flooding the review queue.

5. Users and permissions
Role	Can do	Can see
Student	View own records and confirmed recommendations	Own data only
Teacher	Record attendance and exam marks; review drafted recommendations	Their own students and the review queue for them
Judge	Rate participants when a competition ends	Only competitions they are assigned to, and those participants
Coordinator	Confirm mentor assignments; review and approve the monthly attendance SMS list; manage school lists	Everything needed for those jobs

Admin screens (students, guardians' phone numbers, grade ranges, clubs, mentors, resources, competitions, school calendar) are built by hand, since Next.js provides none. Who holds the admin permission is for the builder to settle, defaulting to the coordinator (my call).

6. How ratings work
Record	Entered by	Rating
Exams	Teacher enters marks	Marks converted to a letter rating using mark ranges the school sets (settings, not hard-coded)
Extracurricular	Judge, per participant, when the competition ends	The judge enters a letter rating directly (A+, A, B+, B ...)
Attendance	Teacher records daily	A percentage per calendar month, not a letter. Minimum is 75%

Ratings are kept separate for academics, extracurriculars and attendance. One overall grade would hide the differences your examples depend on (my call).

A student with no competition results has "not participated" for extracurriculars. This is distinct from a low rating.

7. Recommendations

Drafted as soon as the data comes in (when marks are saved or a judge submits a rating).

Low exam rating: the system drafts suggested notes and practice resources for the subject, plus a suggested mentor.
Low extracurricular rating, or never participated: the system drafts suggested clubs from the school's list (sports, music, karate and so on).

Rules (all calls of mine, correct me):

A draft is created only when a new rating falls below a school-set cut-off. Starting value: below B.
If a student already has an unreviewed draft for the same subject or area, a new low result updates that draft instead of creating another.
A student who has never competed gets one club suggestion at the start of each term, not a repeat every month.
Each draft shows its reason, for example "Maths: C+ on the last exam and C on the one before".

Review:

A teacher approves, edits or rejects each draft. A rejection needs a short reason, which is kept.
A mentor assignment also needs a coordinator's confirmation.
Only after approval does the student see it.

Mentors: who they are (teachers, senior students) and how one is chosen was not discussed. Proposed default: mentors are teachers on a school-maintained list, the system suggests one by subject and current number of mentees, and the coordinator makes the final choice.

8. Attendance SMS
Percentage is calculated per calendar month. Days the school is closed, per the stored school calendar, do not count.
In the first week of the next month, the system builds a review list for the coordinator: every student under 75% for the month just ended, with percentage, days present and days absent, and a drafted SMS.
The coordinator edits or removes entries and approves the list. Only approved messages are sent to the guardian phone number on the student's profile.
Every sent message is logged with who approved it, when, and the delivery result.
Example: January's SMS is reviewed and sent in the first week of February.

9. Constraints
Stack chosen by the user: Next.js and PostgreSQL.
Single school, a few hundred students, used from school computers in a browser.
Bikram Sambat calendar for all dates and months. Guardian SMS in English.
SMS needs a provider that can text guardians' numbers. Not yet chosen.
Hosting not yet chosen.

10. Approaches considered
Approach	Trade-off	Outcome
A. One web app on a framework, in a browser	Needs hosting; not tuned for phones	Chosen
B. Spreadsheets plus scripts	Fast, but per-role access, review queue and approval log are awkward, and student data sits in a third-party tool	Rejected
C. Separate front end and API	More flexible but roughly double the work for a few hundred users	Rejected

The user picked A and asked for Next.js and PostgreSQL. This is a full-stack Next.js app. The stack choices below are my calls:

Login and roles: Auth.js or similar, with role checks on the server for every page and action.
Database access: an ORM such as Prisma or Drizzle, with migrations.
Monthly attendance job: a scheduled task (cron or the host's scheduler) that builds the review list.
10a. Calls made after the builder review (all mine, correct me)
Letter scale: a school-set ordered list in a settings table. Seeded guess: A+, A, B+, B, C+, C, D, E. The cut-off is a position on that list.
Rating unit: one rating per exam per subject. A draft is triggered when a new exam rating falls below the cut-off. A rating on a single exam is what counts, not an average.
Judges: each participant gets one rating per competition. A low extracurricular draft is triggered by a result below the cut-off. No aggregation.
"Not participated": a student with no competition results in the current academic year.
Rejected drafts: a rejection stays in the log. The next new low result can create a fresh draft, but a rejected draft is never reopened.
Edit conflicts: a draft being edited is locked against automatic updates. A new result then creates a note on that draft instead of overwriting it.
Unreviewed drafts: drafts waiting more than 7 days are highlighted at the top of the queue (the number is a setting).
Accounts: created by the admin, with CSV import for students. A forced password change at first login, lockout after repeated failures, and a session timeout because school computers are shared.
Admin: a permission flag, given to the coordinator by default.
Guardians: one required phone number per student, with an optional second. The SMS goes to all numbers on file.
Attendance month: a day with no record is "not recorded", never "absent". The monthly list warns the coordinator when a month has unrecorded school days and doesn't flag those students until the gap is filled or the coordinator overrides. A student who joined or left mid-month is judged only on days enrolled.
Unactioned SMS list: it stays open and is reminded daily until the coordinator acts. It is not rebuilt.
SMS safety: the send path reads only approved rows. Sends are idempotent with a "sent" state to prevent double-sending on retry. There is a test mode that sends to no real numbers, so development never texts a guardian.
Audit log: edits to marks, attendance and ratings, and every approval, rejection and SMS, record who did it and when.
Backups: daily, encrypted, with a restore test before launch.
Teachers who leave: the admin can reassign their students and pending reviews.
Student view: students see their own attendance percentage and confirmed recommendations, never drafts or rejected items.
10b. Answers from the user after the builder review
Grouping: the coordinator assigns each teacher a class and enrolls students into classes. A teacher sees the students in the classes they are assigned. (My call: access is by class only, not narrowed by subject. A teacher who teaches a class sees all of its students.) Enrollment is a coordinator job, which fits the coordinator holding the admin flag by default.
Calendar: Bikram Sambat. "Month" means a BS month (Baisakh to Chaitra). BS months vary in length between years, so month lengths come from a published BS calendar table, not a formula. The school calendar (holidays, term dates) is entered in BS. My call: store dates internally in a standard format and show and enter them in BS everywhere a person sees one. The first-week-of-the-next-month rule means the first week of the next BS month.
SMS language: English. My call: keep messages in plain characters so each fits one standard segment (about 160 characters) and avoids Unicode costs.

11. Left to the builder
Exact grade scale and mark ranges, and the cut-off value.
Data model, screens and layout.
SMS provider and its failure handling (retries, bad numbers).
Hosting and backups.
Password and account setup for students and staff.
Handling of data protection for minors' records (retention, who can export).