# SkillBridge

A hackathon web app for setting a career target, seeing gaps against a role, and turning learning into evidence.

## Try it

1. Run `python3 -m http.server 8000 --directory dist` and open `http://localhost:8000`.
2. Enter any target role. Recognized titles suggest an editable list; for a different role, add your own requirements or use a real job description.
3. Add completed skills. Match separates self-reported skills from evidence and does not estimate hiring odds or eligibility.
4. Use **Find learning resources** on a gap. Supported skills show a curated website, YouTube lesson or provider channel, and a practice task. Other skills get clearly labeled search links. Completing a lesson alone does not raise your score.
5. In **Profile**, choose your education and an ATS-friendly, skills-first, or project-focused résumé. Save to preview and download a plain-text résumé.

## Implementation and limits

- Framework-free HTML, CSS, and JavaScript. No model API keys or paid services.
- Profiles, role data, and practice are stored in this browser. Start with your own details; no example person is prefilled.
- Job matching is rule-based. There is no automatic job feed, account syncing, payment processing, or application submission.
- Use **Publish** to enter a real role and a reviewed list of required skills. The application preview only offers to open an official HTTPS application link when one was entered.
- Tests: `node --test`. Vercel serves the static `dist` directory without a build.
