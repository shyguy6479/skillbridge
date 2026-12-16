# SkillBridge

A hackathon web app for setting a career target, seeing gaps against a role, and turning learning into evidence.

## Try it

1. With Node 24, run `npm ci --omit=optional --ignore-scripts`, then `npm run build`. Serve the site with `python3 -m http.server 8000 --directory dist` and visit `http://localhost:8000`.
2. Choose **Build My Skill Plan**. Type a target role, enter your education and profile details, and list skills on the separate skills screen.
3. Upload a résumé (PDF, DOCX, or TXT, up to 10 MB) or continue without one. Your file stays in browser storage and can be downloaded, replaced, or removed. It is never sent.
4. Use the roadmap to see the current stage and next action. Open the next lesson, try the practice task, and save an artifact. A lesson visit alone does not add evidence.
5. **Compare a job** is optional: paste a real job description, review the required skills, and paste résumé text or explicitly extract it from your saved file. The comparison shows matching text and skill gaps, not hiring odds. Comparison text is not saved. Scanned or locked files can use pasted text.
6. For a custom role, provide an editable requirements list. A real job listing can be added after setup, and only an explicit click opens its employer link.

## Implementation and limits

- Framework-free HTML, CSS, and JavaScript. No model API keys or paid services. Pinned PDF.js (Apache-2.0) and fflate (MIT) are copied into the static build so document text stays in the browser.
- Profiles, role data, and practice are stored in this browser. Start with your own details; no example person is prefilled.
- Job matching is rule-based. There is no automatic job feed, account syncing, payment processing, or application submission.
- Use **Add a real job listing** from the plan to enter a real role and a reviewed list of required skills. The application preview only offers to open an official HTTPS application link when one was entered.
- Tests: `node --test`. Vercel builds the local parser assets, then serves the static `dist` directory.

## Annotated Field Guide design

The homepage uses an interactive, fictional cloud-engineer example to show how a skill gap becomes a practical task and then a piece of evidence. The example does not populate the learner’s profile. Start with one role field, then continue to profile, skills, résumé and the skill plan. The roadmap calls out the completed stages, the current stage and the next action; on narrow screens, open **See all 8 stages** to expand it. Job comparison is a separate workflow.
